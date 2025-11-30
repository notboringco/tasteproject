'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import {
  ExternalLink,
  Sparkles,
  Link2,
  MoreHorizontal,
  Trash2,
  Edit2,
  X,
} from 'lucide-react';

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

interface EntryCardProps {
  entry: Entry;
  onAnalyze?: (entry: Entry) => void;
  onFindConnections?: (entry: Entry) => void;
  onEdit?: (entry: Entry) => void;
  onDelete?: (id: string) => void;
}

export default function EntryCard({
  entry,
  onAnalyze,
  onFindConnections,
  onEdit,
  onDelete,
}: EntryCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const hasImage = entry.image_url || entry.link_thumbnail;
  const displayImage = entry.image_url || entry.link_thumbnail;

  return (
    <div className="group bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden hover:border-zinc-700 transition-colors">
      {hasImage && (
        <div
          className="relative cursor-pointer"
          onClick={() => setExpanded(!expanded)}
        >
          <img
            src={displayImage!}
            alt={entry.title || 'Entry image'}
            className="w-full object-cover"
            style={{ maxHeight: expanded ? 'none' : '300px' }}
          />
          {entry.link_url && (
            <div className="absolute bottom-2 right-2">
              <a
                href={entry.link_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="bg-black/70 p-1.5 rounded-full hover:bg-black/90 transition-colors inline-block"
              >
                <ExternalLink size={14} className="text-white" />
              </a>
            </div>
          )}
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            {entry.title && (
              <h3 className="font-medium text-zinc-100 truncate mb-1">
                {entry.title}
              </h3>
            )}
            {entry.domain && (
              <span className="inline-block text-xs px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded mb-2">
                {entry.domain}
              </span>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1 text-zinc-500 hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreHorizontal size={18} />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-8 z-20 bg-zinc-800 border border-zinc-700 rounded-lg shadow-lg py-1 min-w-[160px]">
                  {onAnalyze && (
                    <button
                      onClick={() => {
                        onAnalyze(entry);
                        setShowMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-700 flex items-center gap-2"
                    >
                      <Sparkles size={14} />
                      Analyze this
                    </button>
                  )}
                  {onFindConnections && (
                    <button
                      onClick={() => {
                        onFindConnections(entry);
                        setShowMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-700 flex items-center gap-2"
                    >
                      <Link2 size={14} />
                      Find connections
                    </button>
                  )}
                  {onEdit && (
                    <button
                      onClick={() => {
                        onEdit(entry);
                        setShowMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-700 flex items-center gap-2"
                    >
                      <Edit2 size={14} />
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <>
                      <div className="border-t border-zinc-700 my-1" />
                      <button
                        onClick={() => {
                          onDelete(entry.id);
                          setShowMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-zinc-700 flex items-center gap-2"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <p className="text-zinc-300 text-sm whitespace-pre-wrap">{entry.notes}</p>

        {entry.link_url && !hasImage && (
          <a
            href={entry.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <ExternalLink size={12} />
            {entry.link_title || new URL(entry.link_url).hostname}
          </a>
        )}

        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {entry.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 bg-zinc-800 text-zinc-500 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 text-xs text-zinc-600">
          {format(new Date(entry.created_at), 'MMM d, yyyy')}
        </div>
      </div>
    </div>
  );
}
