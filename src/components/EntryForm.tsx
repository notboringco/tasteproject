'use client';

import { useState, useRef, useCallback } from 'react';
import {
  X,
  Upload,
  Link as LinkIcon,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

interface EntryFormData {
  title: string;
  notes: string;
  image_url: string | null;
  link_url: string;
  link_title: string | null;
  link_thumbnail: string | null;
  domain: string;
  tags: string[];
}

interface EntryFormProps {
  initialData?: Partial<EntryFormData>;
  onSubmit: (data: EntryFormData) => Promise<void>;
  onCancel?: () => void;
  domains: string[];
}

const COMMON_DOMAINS = [
  'architecture',
  'art',
  'design',
  'film',
  'fashion',
  'interiors',
  'music',
  'photography',
  'writing',
];

export default function EntryForm({
  initialData,
  onSubmit,
  onCancel,
  domains,
}: EntryFormProps) {
  const [formData, setFormData] = useState<EntryFormData>({
    title: initialData?.title || '',
    notes: initialData?.notes || '',
    image_url: initialData?.image_url || null,
    link_url: initialData?.link_url || '',
    link_title: initialData?.link_title || null,
    link_thumbnail: initialData?.link_thumbnail || null,
    domain: initialData?.domain || '',
    tags: initialData?.tags || [],
  });

  const [tagInput, setTagInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(!!initialData?.link_url);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allDomains = [...new Set([...COMMON_DOMAINS, ...domains])].sort();

  const handleImageUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        setError('Please upload an image file');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError('Image must be less than 10MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setFormData((prev) => ({
          ...prev,
          image_url: reader.result as string,
        }));
        setError(null);
      };
      reader.readAsDataURL(file);
    },
    []
  );

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const items = e.clipboardData.items;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;

          const reader = new FileReader();
          reader.onload = () => {
            setFormData((prev) => ({
              ...prev,
              image_url: reader.result as string,
            }));
          };
          reader.readAsDataURL(file);
          return;
        }
      }

      // Check for URL in text
      const text = e.clipboardData.getData('text');
      if (text && text.match(/^https?:\/\//)) {
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          setFormData((prev) => ({ ...prev, link_url: text }));
          setShowLinkInput(true);
          fetchLinkPreview(text);
        }
      }
    },
    []
  );

  const fetchLinkPreview = async (url: string) => {
    if (!url.match(/^https?:\/\//)) return;

    setIsFetchingPreview(true);
    try {
      const response = await fetch('/api/link-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (response.ok) {
        const preview = await response.json();
        setFormData((prev) => ({
          ...prev,
          link_title: preview.title,
          link_thumbnail: preview.image,
        }));
      }
    } catch (err) {
      console.error('Failed to fetch link preview:', err);
    } finally {
      setIsFetchingPreview(false);
    }
  };

  const handleLinkBlur = () => {
    if (formData.link_url && !formData.link_title) {
      fetchLinkPreview(formData.link_url);
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tag],
      }));
    }
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.notes.trim()) {
      setError('Please add some notes about what you\'re saving');
      return;
    }

    setIsLoading(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onPaste={handlePaste}
      className="bg-zinc-900 border border-zinc-800 rounded-lg p-6"
    >
      {error && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-800 text-red-300 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Image Upload Area */}
      <div className="mb-4">
        {formData.image_url ? (
          <div className="relative">
            <img
              src={formData.image_url}
              alt="Upload preview"
              className="w-full max-h-80 object-contain rounded-lg bg-zinc-800"
            />
            <button
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, image_url: null }))}
              className="absolute top-2 right-2 p-1.5 bg-black/70 rounded-full hover:bg-black/90 transition-colors"
            >
              <X size={16} className="text-white" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-zinc-700 rounded-lg p-8 text-center cursor-pointer hover:border-zinc-600 transition-colors"
          >
            <ImageIcon size={32} className="mx-auto text-zinc-600 mb-2" />
            <p className="text-zinc-500 text-sm">
              Click to upload or paste an image
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
        )}
      </div>

      {/* Link Input */}
      {showLinkInput ? (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <LinkIcon size={16} className="text-zinc-500" />
            <span className="text-sm text-zinc-400">Link</span>
            {isFetchingPreview && (
              <Loader2 size={14} className="animate-spin text-zinc-500" />
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={formData.link_url}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, link_url: e.target.value }))
              }
              onBlur={handleLinkBlur}
              placeholder="https://..."
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-zinc-600"
            />
            <button
              type="button"
              onClick={() => {
                setFormData((prev) => ({
                  ...prev,
                  link_url: '',
                  link_title: null,
                  link_thumbnail: null,
                }));
                setShowLinkInput(false);
              }}
              className="p-2 text-zinc-500 hover:text-zinc-300"
            >
              <X size={18} />
            </button>
          </div>
          {formData.link_title && (
            <p className="mt-1 text-xs text-zinc-500 truncate">
              {formData.link_title}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowLinkInput(true)}
          className="mb-4 flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300"
        >
          <LinkIcon size={16} />
          Add a link
        </button>
      )}

      {/* Title (Optional) */}
      <div className="mb-4">
        <input
          type="text"
          value={formData.title}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, title: e.target.value }))
          }
          placeholder="Title (optional)"
          className="w-full bg-transparent border-b border-zinc-800 pb-2 text-zinc-100 text-lg focus:outline-none focus:border-zinc-600 placeholder-zinc-600"
        />
      </div>

      {/* Notes (Required) */}
      <div className="mb-4">
        <textarea
          value={formData.notes}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, notes: e.target.value }))
          }
          placeholder="What draws you to this? What are you responding to?"
          rows={4}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500 resize-none"
        />
      </div>

      {/* Domain */}
      <div className="mb-4">
        <label className="block text-xs text-zinc-500 mb-2">Category</label>
        <div className="flex flex-wrap gap-2">
          {allDomains.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() =>
                setFormData((prev) => ({
                  ...prev,
                  domain: prev.domain === domain ? '' : domain,
                }))
              }
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                formData.domain === domain
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {domain}
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="mb-6">
        <label className="block text-xs text-zinc-500 mb-2">Tags</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {formData.tags.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-1 px-2 py-1 bg-zinc-800 text-zinc-300 text-sm rounded"
            >
              #{tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="Add a tag..."
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-4 py-2 bg-zinc-800 text-zinc-300 text-sm rounded-lg hover:bg-zinc-700"
          >
            Add
          </button>
        </div>
      </div>

      {/* Submit */}
      <div className="flex justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-zinc-400 hover:text-zinc-200 text-sm"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2 bg-zinc-100 text-zinc-900 text-sm font-medium rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            'Save'
          )}
        </button>
      </div>
    </form>
  );
}
