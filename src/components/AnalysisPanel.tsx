'use client';

import { useState } from 'react';
import {
  Sparkles,
  Lightbulb,
  BookOpen,
  X,
  Loader2,
  Send,
  MessageSquare,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface AnalysisPanelProps {
  isOpen: boolean;
  onClose: () => void;
  domains: string[];
}

type AnalysisType = 'patterns' | 'recommendations' | 'vocabulary';

const PRESET_PROMPTS = {
  patterns: [
    'What patterns do you see in my taste?',
    "What's the through-line across these entries?",
    'What vocabulary might capture what I\'m responding to?',
    'What contradictions or tensions do you notice in my collection?',
  ],
  recommendations: [
    'What artists, architects, or designers might resonate with me?',
    'What specific works should I explore based on my collection?',
    'What adjacent domains might interest me?',
    'What concepts from criticism might help me articulate my taste?',
  ],
  vocabulary: [
    'Extract recurring descriptive language from my notes',
  ],
};

export default function AnalysisPanel({
  isOpen,
  onClose,
  domains,
}: AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<AnalysisType>('patterns');
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async (prompt: string) => {
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      let endpoint = '/api/analysis';
      let body: Record<string, unknown> = {
        type: 'collection',
        prompt,
        domain: selectedDomain || undefined,
      };

      if (activeTab === 'recommendations') {
        endpoint = '/api/recommendations';
        body = {
          prompt,
          domain: selectedDomain || undefined,
        };
      } else if (activeTab === 'vocabulary') {
        endpoint = '/api/lexicon';
        body = { action: 'extract' };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error('Analysis failed');
      }

      const data = await res.json();

      if (activeTab === 'vocabulary') {
        setResponse(
          `Extracted ${data.extracted} terms, added ${data.added} new ones to your lexicon.\n\nTerms found:\n${data.terms
            .map((t: { term: string; definition: string }) => `- **${t.term}**: ${t.definition}`)
            .join('\n')}`
        );
      } else {
        setResponse(data.response);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customPrompt.trim()) {
      runAnalysis(customPrompt.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-zinc-400" />
            <h2 className="text-lg font-medium text-zinc-100">
              Analyze Your Collection
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-500 hover:text-zinc-300"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-800">
          <button
            onClick={() => setActiveTab('patterns')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'patterns'
                ? 'text-zinc-100 border-b-2 border-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <MessageSquare size={16} />
            Pattern Analysis
          </button>
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'recommendations'
                ? 'text-zinc-100 border-b-2 border-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Lightbulb size={16} />
            Recommendations
          </button>
          <button
            onClick={() => setActiveTab('vocabulary')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'vocabulary'
                ? 'text-zinc-100 border-b-2 border-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <BookOpen size={16} />
            Extract Vocabulary
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Domain Filter */}
          {domains.length > 0 && activeTab !== 'vocabulary' && (
            <div className="mb-4">
              <label className="block text-xs text-zinc-500 mb-2">
                Focus on category (optional)
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedDomain('')}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    selectedDomain === ''
                      ? 'bg-zinc-100 text-zinc-900'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  All
                </button>
                {domains.map((domain) => (
                  <button
                    key={domain}
                    onClick={() => setSelectedDomain(domain)}
                    className={`px-3 py-1 text-sm rounded-full transition-colors ${
                      selectedDomain === domain
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    {domain}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Preset Prompts */}
          {activeTab !== 'vocabulary' && (
            <div className="mb-4">
              <label className="block text-xs text-zinc-500 mb-2">
                Quick questions
              </label>
              <div className="flex flex-col gap-2">
                {PRESET_PROMPTS[activeTab].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => runAnalysis(prompt)}
                    disabled={isLoading}
                    className="text-left px-4 py-2 bg-zinc-800 text-zinc-300 text-sm rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom Prompt */}
          {activeTab !== 'vocabulary' && (
            <form onSubmit={handleCustomSubmit} className="mb-4">
              <label className="block text-xs text-zinc-500 mb-2">
                Or ask your own question
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="What would you like to know about your taste?"
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 text-zinc-100 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500"
                />
                <button
                  type="submit"
                  disabled={isLoading || !customPrompt.trim()}
                  className="px-4 py-2 bg-zinc-100 text-zinc-900 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send size={18} />
                </button>
              </div>
            </form>
          )}

          {/* Vocabulary Extract Button */}
          {activeTab === 'vocabulary' && (
            <div className="mb-4">
              <p className="text-sm text-zinc-400 mb-4">
                Analyze your notes to identify recurring vocabulary and themes,
                then add them to your personal taste lexicon.
              </p>
              <button
                onClick={() => runAnalysis('')}
                disabled={isLoading}
                className="px-6 py-3 bg-zinc-100 text-zinc-900 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <BookOpen size={18} />
                )}
                Extract vocabulary from my collection
              </button>
            </div>
          )}

          {/* Response */}
          {(isLoading || response || error) && (
            <div className="mt-6 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
              {isLoading ? (
                <div className="flex items-center gap-3 text-zinc-400">
                  <Loader2 size={20} className="animate-spin" />
                  <span>Analyzing your collection...</span>
                </div>
              ) : error ? (
                <p className="text-red-400">{error}</p>
              ) : response ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{response}</ReactMarkdown>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
