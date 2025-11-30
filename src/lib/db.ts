import Database from 'better-sqlite3';
import type { Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import { mkdirSync } from 'fs';
import crypto from 'crypto';

let db: DatabaseType | null = null;

function getDb(): DatabaseType {
  if (db) return db;

  const dbPath = path.join(process.cwd(), 'data', 'taste.db');

  // Ensure data directory exists
  try {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  } catch {
    // Directory might already exist
  }

  db = new Database(dbPath);

  // Enable foreign keys
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Initialize tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      title TEXT,
      notes TEXT NOT NULL,
      image_url TEXT,
      link_url TEXT,
      link_title TEXT,
      link_thumbnail TEXT,
      domain TEXT,
      tags TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS taste_terms (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL,
      definition TEXT,
      example_entry_ids TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      prompt TEXT NOT NULL,
      response TEXT NOT NULL,
      entry_ids TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_entries_domain ON entries(domain);
    CREATE INDEX IF NOT EXISTS idx_entries_created_at ON entries(created_at);
    CREATE INDEX IF NOT EXISTS idx_taste_terms_term ON taste_terms(term);
  `);

  return db;
}

// Types
export interface Entry {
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

export interface TasteTerm {
  id: string;
  term: string;
  definition: string | null;
  example_entry_ids: string[];
  created_at: string;
}

export interface Analysis {
  id: string;
  type: 'pattern_analysis' | 'recommendation' | 'entry_analysis';
  prompt: string;
  response: string;
  entry_ids: string[];
  created_at: string;
}

// Helper functions to serialize/deserialize arrays
export function serializeArray(arr: string[]): string {
  return JSON.stringify(arr);
}

export function deserializeArray(str: string | null): string[] {
  if (!str) return [];
  try {
    return JSON.parse(str);
  } catch {
    return [];
  }
}

// Entry CRUD operations
export function createEntry(entry: Omit<Entry, 'id' | 'created_at' | 'updated_at'>): Entry {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO entries (id, title, notes, image_url, link_url, link_title, link_thumbnail, domain, tags, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    entry.title || null,
    entry.notes,
    entry.image_url || null,
    entry.link_url || null,
    entry.link_title || null,
    entry.link_thumbnail || null,
    entry.domain || null,
    serializeArray(entry.tags || []),
    now,
    now
  );

  return getEntry(id)!;
}

export function getEntry(id: string): Entry | null {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM entries WHERE id = ?');
  const row = stmt.get(id) as Record<string, unknown> | undefined;

  if (!row) return null;

  return {
    ...row,
    tags: deserializeArray(row.tags as string),
  } as Entry;
}

export function getAllEntries(options?: {
  domain?: string;
  tags?: string[];
  search?: string;
  sortBy?: 'created_at' | 'updated_at';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}): Entry[] {
  const database = getDb();
  let query = 'SELECT * FROM entries WHERE 1=1';
  const params: unknown[] = [];

  if (options?.domain) {
    query += ' AND domain = ?';
    params.push(options.domain);
  }

  if (options?.search) {
    query += ' AND (title LIKE ? OR notes LIKE ?)';
    const searchTerm = `%${options.search}%`;
    params.push(searchTerm, searchTerm);
  }

  if (options?.tags && options.tags.length > 0) {
    // Search for any of the tags in the JSON array
    const tagConditions = options.tags.map(() => 'tags LIKE ?').join(' OR ');
    query += ` AND (${tagConditions})`;
    options.tags.forEach(tag => params.push(`%"${tag}"%`));
  }

  const sortBy = options?.sortBy || 'created_at';
  const sortOrder = options?.sortOrder || 'desc';
  query += ` ORDER BY ${sortBy} ${sortOrder}`;

  if (options?.limit) {
    query += ' LIMIT ?';
    params.push(options.limit);
  }

  if (options?.offset) {
    query += ' OFFSET ?';
    params.push(options.offset);
  }

  const stmt = database.prepare(query);
  const rows = stmt.all(...params) as Record<string, unknown>[];

  return rows.map(row => ({
    ...row,
    tags: deserializeArray(row.tags as string),
  })) as Entry[];
}

export function updateEntry(id: string, updates: Partial<Omit<Entry, 'id' | 'created_at'>>): Entry | null {
  const database = getDb();
  const existing = getEntry(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const stmt = database.prepare(`
    UPDATE entries
    SET title = ?, notes = ?, image_url = ?, link_url = ?, link_title = ?,
        link_thumbnail = ?, domain = ?, tags = ?, updated_at = ?
    WHERE id = ?
  `);

  stmt.run(
    updates.title !== undefined ? updates.title : existing.title,
    updates.notes !== undefined ? updates.notes : existing.notes,
    updates.image_url !== undefined ? updates.image_url : existing.image_url,
    updates.link_url !== undefined ? updates.link_url : existing.link_url,
    updates.link_title !== undefined ? updates.link_title : existing.link_title,
    updates.link_thumbnail !== undefined ? updates.link_thumbnail : existing.link_thumbnail,
    updates.domain !== undefined ? updates.domain : existing.domain,
    updates.tags !== undefined ? serializeArray(updates.tags) : serializeArray(existing.tags),
    now,
    id
  );

  return getEntry(id);
}

export function deleteEntry(id: string): boolean {
  const database = getDb();
  const stmt = database.prepare('DELETE FROM entries WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

// Get all unique domains
export function getAllDomains(): string[] {
  const database = getDb();
  const stmt = database.prepare('SELECT DISTINCT domain FROM entries WHERE domain IS NOT NULL ORDER BY domain');
  const rows = stmt.all() as { domain: string }[];
  return rows.map(r => r.domain);
}

// Get all unique tags
export function getAllTags(): string[] {
  const entries = getAllEntries();
  const tagSet = new Set<string>();
  entries.forEach(entry => {
    entry.tags.forEach(tag => tagSet.add(tag));
  });
  return Array.from(tagSet).sort();
}

// TasteTerm operations
export function createTasteTerm(term: Omit<TasteTerm, 'id' | 'created_at'>): TasteTerm {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO taste_terms (id, term, definition, example_entry_ids, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    term.term,
    term.definition || null,
    serializeArray(term.example_entry_ids || []),
    now
  );

  return getTasteTerm(id)!;
}

export function getTasteTerm(id: string): TasteTerm | null {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM taste_terms WHERE id = ?');
  const row = stmt.get(id) as Record<string, unknown> | undefined;

  if (!row) return null;

  return {
    ...row,
    example_entry_ids: deserializeArray(row.example_entry_ids as string),
  } as TasteTerm;
}

export function getAllTasteTerms(): TasteTerm[] {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM taste_terms ORDER BY term');
  const rows = stmt.all() as Record<string, unknown>[];

  return rows.map(row => ({
    ...row,
    example_entry_ids: deserializeArray(row.example_entry_ids as string),
  })) as TasteTerm[];
}

export function updateTasteTerm(id: string, updates: Partial<Omit<TasteTerm, 'id' | 'created_at'>>): TasteTerm | null {
  const database = getDb();
  const existing = getTasteTerm(id);
  if (!existing) return null;

  const stmt = database.prepare(`
    UPDATE taste_terms
    SET term = ?, definition = ?, example_entry_ids = ?
    WHERE id = ?
  `);

  stmt.run(
    updates.term !== undefined ? updates.term : existing.term,
    updates.definition !== undefined ? updates.definition : existing.definition,
    updates.example_entry_ids !== undefined ? serializeArray(updates.example_entry_ids) : serializeArray(existing.example_entry_ids),
    id
  );

  return getTasteTerm(id);
}

export function deleteTasteTerm(id: string): boolean {
  const database = getDb();
  const stmt = database.prepare('DELETE FROM taste_terms WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

// Analysis operations
export function createAnalysis(analysis: Omit<Analysis, 'id' | 'created_at'>): Analysis {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO analyses (id, type, prompt, response, entry_ids, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    analysis.type,
    analysis.prompt,
    analysis.response,
    serializeArray(analysis.entry_ids || []),
    now
  );

  return getAnalysis(id)!;
}

export function getAnalysis(id: string): Analysis | null {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM analyses WHERE id = ?');
  const row = stmt.get(id) as Record<string, unknown> | undefined;

  if (!row) return null;

  return {
    ...row,
    entry_ids: deserializeArray(row.entry_ids as string),
  } as Analysis;
}

export function getRecentAnalyses(limit: number = 10): Analysis[] {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM analyses ORDER BY created_at DESC LIMIT ?');
  const rows = stmt.all(limit) as Record<string, unknown>[];

  return rows.map(row => ({
    ...row,
    entry_ids: deserializeArray(row.entry_ids as string),
  })) as Analysis[];
}
