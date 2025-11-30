'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Sparkles,
  BookOpen,
  X,
  Loader2,
  Triangle,
} from 'lucide-react';
import EntryCard from '@/components/EntryCard';
import EntryForm from '@/components/EntryForm';
import MasonryGrid from '@/components/MasonryGrid';
import FilterBar from '@/components/FilterBar';
import AnalysisPanel from '@/components/AnalysisPanel';
import LexiconPanel from '@/components/LexiconPanel';
import ReactMarkdown from 'react-markdown';

interface Entry {
  id: string;
  title: string | null;
  notes: string;
  image_url: string | null;
  link_url: string | null;
  link_title: string | null;
  link_thumbnail: string | null;
  domain: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [selectedDomain, setSelectedDomain] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'updated_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal state
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [showAnalysisPanel, setShowAnalysisPanel] = useState(false);
  const [showLexiconPanel, setShowLexiconPanel] = useState(false);

  // Entry analysis modal
  const [analyzingEntry, setAnalyzingEntry] = useState<Entry | null>(null);
  const [entryAnalysis, setEntryAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDomain) params.set('domain', selectedDomain);
      if (selectedTags.length) params.set('tags', selectedTags.join(','));
      if (searchQuery) params.set('search', searchQuery);
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);

      const res = await fetch(`/api/entries?${params}`);
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries);
        setDomains(data.meta.domains);
        setTags(data.meta.tags);
      }
    } catch (err) {
      console.error('Failed to fetch entries:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDomain, selectedTags, searchQuery, sortBy, sortOrder]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handleCreateEntry = async (data: {
    title: string;
    notes: string;
    image_url: string | null;
    link_url: string;
    link_title: string | null;
    link_thumbnail: string | null;
    domain: string;
    tags: string[];
  }) => {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      throw new Error('Failed to create entry');
    }

    setShowEntryForm(false);
    fetchEntries();
  };

  const handleUpdateEntry = async (data: {
    title: string;
    notes: string;
    image_url: string | null;
    link_url: string;
    link_title: string | null;
    link_thumbnail: string | null;
    domain: string;
    tags: string[];
  }) => {
    if (!editingEntry) return;

    const res = await fetch(`/api/entries/${editingEntry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      throw new Error('Failed to update entry');
    }

    setEditingEntry(null);
    fetchEntries();
  };

  const handleDeleteEntry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;

    const res = await fetch(`/api/entries/${id}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      fetchEntries();
    }
  };

  const handleAnalyzeEntry = async (entry: Entry) => {
    setAnalyzingEntry(entry);
    setEntryAnalysis(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'entry',
          prompt: 'default',
          entryId: entry.id,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setEntryAnalysis(data.response);
      }
    } catch (err) {
      console.error('Failed to analyze entry:', err);
      setEntryAnalysis('Failed to analyze entry. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFindConnections = async (entry: Entry) => {
    setAnalyzingEntry(entry);
    setEntryAnalysis(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'connections',
          prompt: 'Find connections',
          entryId: entry.id,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setEntryAnalysis(data.response);
      }
    } catch (err) {
      console.error('Failed to find connections:', err);
      setEntryAnalysis('Failed to find connections. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Triangle size={24} className="text-zinc-400" />
              <h1 className="text-lg font-medium text-zinc-100">
                Aesthetic Triangulation
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowLexiconPanel(true)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <BookOpen size={18} />
                <span className="hidden sm:inline">Lexicon</span>
              </button>
              <button
                onClick={() => setShowAnalysisPanel(true)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Sparkles size={18} />
                <span className="hidden sm:inline">Analyze</span>
              </button>
              <button
                onClick={() => setShowEntryForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-medium rounded-lg hover:bg-white transition-colors"
              >
                <Plus size={18} />
                <span className="hidden sm:inline">Add Entry</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Bar */}
        <FilterBar
          domains={domains}
          tags={tags}
          selectedDomain={selectedDomain}
          selectedTags={selectedTags}
          searchQuery={searchQuery}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onDomainChange={setSelectedDomain}
          onTagsChange={setSelectedTags}
          onSearchChange={setSearchQuery}
          onSortChange={(by, order) => {
            setSortBy(by);
            setSortOrder(order);
          }}
        />

        {/* Entries Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={32} className="animate-spin text-zinc-500" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-24">
            <Triangle size={48} className="mx-auto text-zinc-700 mb-4" />
            <h2 className="text-xl font-medium text-zinc-300 mb-2">
              {searchQuery || selectedDomain || selectedTags.length
                ? 'No entries match your filters'
                : 'Start your collection'}
            </h2>
            <p className="text-zinc-500 mb-6 max-w-md mx-auto">
              {searchQuery || selectedDomain || selectedTags.length
                ? 'Try adjusting your filters or search query'
                : 'Add entries to discover patterns in your taste. Save images, links, or just thoughts about things that draw your attention.'}
            </p>
            {!searchQuery && !selectedDomain && selectedTags.length === 0 && (
              <button
                onClick={() => setShowEntryForm(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-100 text-zinc-900 font-medium rounded-lg hover:bg-white transition-colors"
              >
                <Plus size={20} />
                Add your first entry
              </button>
            )}
          </div>
        ) : (
          <MasonryGrid>
            {entries.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                onAnalyze={handleAnalyzeEntry}
                onFindConnections={handleFindConnections}
                onEdit={(e) => setEditingEntry(e)}
                onDelete={handleDeleteEntry}
              />
            ))}
          </MasonryGrid>
        )}
      </main>

      {/* Entry Form Modal */}
      {(showEntryForm || editingEntry) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto">
          <div className="w-full max-w-2xl my-8">
            <EntryForm
              initialData={
                editingEntry
                  ? {
                      title: editingEntry.title || '',
                      notes: editingEntry.notes,
                      image_url: editingEntry.image_url,
                      link_url: editingEntry.link_url || '',
                      link_title: editingEntry.link_title,
                      link_thumbnail: editingEntry.link_thumbnail,
                      domain: editingEntry.domain || '',
                      tags: editingEntry.tags,
                    }
                  : undefined
              }
              onSubmit={editingEntry ? handleUpdateEntry : handleCreateEntry}
              onCancel={() => {
                setShowEntryForm(false);
                setEditingEntry(null);
              }}
              domains={domains}
            />
          </div>
        </div>
      )}

      {/* Analysis Panel */}
      <AnalysisPanel
        isOpen={showAnalysisPanel}
        onClose={() => setShowAnalysisPanel(false)}
        domains={domains}
      />

      {/* Lexicon Panel */}
      <LexiconPanel
        isOpen={showLexiconPanel}
        onClose={() => setShowLexiconPanel(false)}
      />

      {/* Entry Analysis Modal */}
      {analyzingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div>
                <h2 className="font-medium text-zinc-100">
                  {analyzingEntry.title || 'Entry Analysis'}
                </h2>
                <p className="text-sm text-zinc-500">
                  What might you be responding to?
                </p>
              </div>
              <button
                onClick={() => {
                  setAnalyzingEntry(null);
                  setEntryAnalysis(null);
                }}
                className="p-1 text-zinc-500 hover:text-zinc-300"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {/* Entry Preview */}
              <div className="mb-4 p-3 bg-zinc-800/50 rounded-lg">
                {analyzingEntry.image_url && (
                  <img
                    src={analyzingEntry.image_url}
                    alt=""
                    className="w-full max-h-48 object-contain rounded mb-3"
                  />
                )}
                <p className="text-sm text-zinc-300">{analyzingEntry.notes}</p>
              </div>

              {/* Analysis */}
              {isAnalyzing ? (
                <div className="flex items-center gap-3 text-zinc-400">
                  <Loader2 size={20} className="animate-spin" />
                  <span>Analyzing...</span>
                </div>
              ) : entryAnalysis ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{entryAnalysis}</ReactMarkdown>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
