'use client';

import { useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';

interface FilterBarProps {
  domains: string[];
  tags: string[];
  selectedDomain: string;
  selectedTags: string[];
  searchQuery: string;
  sortBy: 'created_at' | 'updated_at';
  sortOrder: 'asc' | 'desc';
  onDomainChange: (domain: string) => void;
  onTagsChange: (tags: string[]) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sortBy: 'created_at' | 'updated_at', order: 'asc' | 'desc') => void;
}

export default function FilterBar({
  domains,
  tags,
  selectedDomain,
  selectedTags,
  searchQuery,
  sortBy,
  sortOrder,
  onDomainChange,
  onTagsChange,
  onSearchChange,
  onSortChange,
}: FilterBarProps) {
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters = selectedDomain || selectedTags.length > 0;

  const clearFilters = () => {
    onDomainChange('');
    onTagsChange([]);
  };

  return (
    <div className="mb-6">
      {/* Search Bar */}
      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search your collection..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 focus:outline-none focus:border-zinc-700 placeholder-zinc-600"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
            hasActiveFilters
              ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
          }`}
        >
          Filters
          {hasActiveFilters && (
            <span className="bg-zinc-600 text-zinc-200 text-xs px-1.5 py-0.5 rounded">
              {(selectedDomain ? 1 : 0) + selectedTags.length}
            </span>
          )}
          <ChevronDown
            size={16}
            className={`transition-transform ${showFilters ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Sort Dropdown */}
        <select
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [by, order] = e.target.value.split('-') as [
              'created_at' | 'updated_at',
              'asc' | 'desc'
            ];
            onSortChange(by, order);
          }}
          className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-300 focus:outline-none focus:border-zinc-700 cursor-pointer"
        >
          <option value="created_at-desc">Newest first</option>
          <option value="created_at-asc">Oldest first</option>
          <option value="updated_at-desc">Recently updated</option>
        </select>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-zinc-400">Filter by</span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-zinc-500 hover:text-zinc-300"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Domains */}
          {domains.length > 0 && (
            <div className="mb-4">
              <label className="block text-xs text-zinc-500 mb-2">
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {domains.map((domain) => (
                  <button
                    key={domain}
                    onClick={() =>
                      onDomainChange(selectedDomain === domain ? '' : domain)
                    }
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

          {/* Tags */}
          {tags.length > 0 && (
            <div>
              <label className="block text-xs text-zinc-500 mb-2">Tags</label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() =>
                      onTagsChange(
                        selectedTags.includes(tag)
                          ? selectedTags.filter((t) => t !== tag)
                          : [...selectedTags, tag]
                      )
                    }
                    className={`px-3 py-1 text-sm rounded-full transition-colors ${
                      selectedTags.includes(tag)
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Filters */}
      {hasActiveFilters && !showFilters && (
        <div className="flex flex-wrap gap-2">
          {selectedDomain && (
            <span className="flex items-center gap-1 px-3 py-1 bg-zinc-800 text-zinc-300 text-sm rounded-full">
              {selectedDomain}
              <button
                onClick={() => onDomainChange('')}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X size={14} />
              </button>
            </span>
          )}
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-1 px-3 py-1 bg-zinc-800 text-zinc-300 text-sm rounded-full"
            >
              #{tag}
              <button
                onClick={() =>
                  onTagsChange(selectedTags.filter((t) => t !== tag))
                }
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
