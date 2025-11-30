'use client';

import { useState, useEffect } from 'react';
import { BookOpen, Plus, X, Loader2, Edit2, Trash2 } from 'lucide-react';

interface TasteTerm {
  id: string;
  term: string;
  definition: string | null;
  example_entry_ids: string[];
  created_at: string;
}

interface LexiconPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LexiconPanel({ isOpen, onClose }: LexiconPanelProps) {
  const [terms, setTerms] = useState<TasteTerm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newTerm, setNewTerm] = useState('');
  const [newDefinition, setNewDefinition] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTerm, setEditTerm] = useState('');
  const [editDefinition, setEditDefinition] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchTerms();
    }
  }, [isOpen]);

  const fetchTerms = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/lexicon');
      if (res.ok) {
        const data = await res.json();
        setTerms(data);
      }
    } catch (err) {
      console.error('Failed to fetch lexicon:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim()) return;

    try {
      const res = await fetch('/api/lexicon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          term: newTerm.trim(),
          definition: newDefinition.trim() || null,
        }),
      });

      if (res.ok) {
        const term = await res.json();
        setTerms([...terms, term]);
        setNewTerm('');
        setNewDefinition('');
        setShowAddForm(false);
      }
    } catch (err) {
      console.error('Failed to add term:', err);
    }
  };

  const handleUpdateTerm = async (id: string) => {
    try {
      const res = await fetch('/api/lexicon', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          term: editTerm.trim(),
          definition: editDefinition.trim() || null,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setTerms(terms.map((t) => (t.id === id ? updated : t)));
        setEditingId(null);
      }
    } catch (err) {
      console.error('Failed to update term:', err);
    }
  };

  const handleDeleteTerm = async (id: string) => {
    try {
      const res = await fetch('/api/lexicon', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        setTerms(terms.filter((t) => t.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete term:', err);
    }
  };

  const startEditing = (term: TasteTerm) => {
    setEditingId(term.id);
    setEditTerm(term.term);
    setEditDefinition(term.definition || '');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <BookOpen size={20} className="text-zinc-400" />
            <h2 className="text-lg font-medium text-zinc-100">Taste Lexicon</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-500 hover:text-zinc-300"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <p className="text-sm text-zinc-500 mb-4">
            Your personal vocabulary for describing what draws you to things.
            These terms evolve as you articulate your taste.
          </p>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-zinc-500" />
            </div>
          ) : terms.length === 0 && !showAddForm ? (
            <div className="text-center py-12">
              <BookOpen size={40} className="mx-auto text-zinc-700 mb-3" />
              <p className="text-zinc-500 mb-4">
                No terms in your lexicon yet
              </p>
              <button
                onClick={() => setShowAddForm(true)}
                className="px-4 py-2 bg-zinc-800 text-zinc-300 rounded-lg hover:bg-zinc-700"
              >
                Add your first term
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {terms.map((term) => (
                <div
                  key={term.id}
                  className="p-4 bg-zinc-800/50 border border-zinc-700/50 rounded-lg"
                >
                  {editingId === term.id ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editTerm}
                        onChange={(e) => setEditTerm(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 focus:outline-none focus:border-zinc-600"
                        autoFocus
                      />
                      <textarea
                        value={editDefinition}
                        onChange={(e) => setEditDefinition(e.target.value)}
                        placeholder="What do you mean by this term?"
                        rows={2}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-300 text-sm focus:outline-none focus:border-zinc-600 resize-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateTerm(term.id)}
                          className="px-3 py-1 bg-zinc-100 text-zinc-900 text-sm rounded hover:bg-white"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 text-zinc-500 hover:text-zinc-300 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-medium text-zinc-100">
                          {term.term}
                        </h3>
                        {term.definition && (
                          <p className="mt-1 text-sm text-zinc-400">
                            {term.definition}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditing(term)}
                          className="p-1 text-zinc-600 hover:text-zinc-300"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTerm(term.id)}
                          className="p-1 text-zinc-600 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Add Form */}
              {showAddForm ? (
                <form
                  onSubmit={handleAddTerm}
                  className="p-4 bg-zinc-800/50 border border-zinc-700 rounded-lg space-y-3"
                >
                  <input
                    type="text"
                    value={newTerm}
                    onChange={(e) => setNewTerm(e.target.value)}
                    placeholder="New term"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 focus:outline-none focus:border-zinc-600"
                    autoFocus
                  />
                  <textarea
                    value={newDefinition}
                    onChange={(e) => setNewDefinition(e.target.value)}
                    placeholder="What do you mean by this term? (optional)"
                    rows={2}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-300 text-sm focus:outline-none focus:border-zinc-600 resize-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={!newTerm.trim()}
                      className="px-3 py-1 bg-zinc-100 text-zinc-900 text-sm rounded hover:bg-white disabled:opacity-50"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setNewTerm('');
                        setNewDefinition('');
                      }}
                      className="px-3 py-1 text-zinc-500 hover:text-zinc-300 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full p-3 border border-dashed border-zinc-700 rounded-lg text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 flex items-center justify-center gap-2"
                >
                  <Plus size={16} />
                  Add a term
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
