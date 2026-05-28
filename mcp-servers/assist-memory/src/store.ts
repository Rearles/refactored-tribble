/**
 * LessonStore — SQLite-backed persistence for lessons.
 *
 * Schema:
 *   - `lessons` table holds the canonical data.
 *   - `lessons_fts` is a FTS5 virtual table that mirrors the searchable
 *     columns (title, content, applies_when, tags).
 *   - Triggers keep the FTS index in sync with the main table.
 *
 * Why FTS5: it gives us proper relevance ranking via bm25 without
 * pulling in a vector DB or external search service.
 */

import Database from "better-sqlite3";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type {
  Lesson,
  LessonUpdate,
  NewLesson,
  ScoredLesson,
} from "./types.js";

/** Default DB location: ~/.claude-tools/assist-memory/lessons.db */
export function defaultDbPath(): string {
  return join(homedir(), ".claude-tools", "assist-memory", "lessons.db");
}

/** Generate an id like "lsn_a1b2c3d4e5f6". */
function generateId(): string {
  return "lsn_" + randomBytes(6).toString("hex");
}

/** Normalize tags: lowercase, trim, dedupe. */
function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const norm = t.trim().toLowerCase();
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}

/**
 * Shape returned by raw SQL queries before tags are JSON-parsed.
 * Kept private to this module.
 */
interface LessonRow {
  id: string;
  title: string;
  content: string;
  applies_when: string;
  tags: string; // JSON-encoded string[]
  created_at: string;
  updated_at: string;
  times_referenced: number;
}

interface ScoredLessonRow extends LessonRow {
  score: number;
}

function rowToLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    applies_when: row.applies_when,
    tags: JSON.parse(row.tags) as string[],
    created_at: row.created_at,
    updated_at: row.updated_at,
    times_referenced: row.times_referenced,
  };
}

function scoredRowToLesson(row: ScoredLessonRow): ScoredLesson {
  return { ...rowToLesson(row), score: row.score };
}

/**
 * Escape a user-supplied query for safe use inside an FTS5 MATCH expression.
 * FTS5 treats certain characters specially. We split on whitespace, quote
 * each token, and OR them together. This is permissive and forgiving —
 * agents (and humans) write natural language, not boolean queries.
 */
function buildFtsQuery(input: string): string {
  const tokens = input
    .split(/\s+/)
    .map((t) => t.replace(/["']/g, "")) // drop quotes
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return '""';
  return tokens.map((t) => `"${t}"`).join(" OR ");
}

export class LessonStore {
  private readonly db: Database.Database;

  constructor(dbPath: string = defaultDbPath()) {
    // Make sure the parent directory exists before SQLite tries to open the file.
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.initSchema();
  }

  /** Idempotent: safe to call on every startup. */
  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS lessons (
        id               TEXT PRIMARY KEY,
        title            TEXT NOT NULL,
        content          TEXT NOT NULL,
        applies_when     TEXT NOT NULL,
        tags             TEXT NOT NULL DEFAULT '[]',
        created_at       TEXT NOT NULL,
        updated_at       TEXT NOT NULL,
        times_referenced INTEGER NOT NULL DEFAULT 0
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS lessons_fts USING fts5(
        title,
        content,
        applies_when,
        tags,
        content='lessons',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS lessons_ai AFTER INSERT ON lessons BEGIN
        INSERT INTO lessons_fts(rowid, title, content, applies_when, tags)
        VALUES (new.rowid, new.title, new.content, new.applies_when, new.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS lessons_ad AFTER DELETE ON lessons BEGIN
        INSERT INTO lessons_fts(lessons_fts, rowid, title, content, applies_when, tags)
        VALUES('delete', old.rowid, old.title, old.content, old.applies_when, old.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS lessons_au AFTER UPDATE ON lessons BEGIN
        INSERT INTO lessons_fts(lessons_fts, rowid, title, content, applies_when, tags)
        VALUES('delete', old.rowid, old.title, old.content, old.applies_when, old.tags);
        INSERT INTO lessons_fts(rowid, title, content, applies_when, tags)
        VALUES (new.rowid, new.title, new.content, new.applies_when, new.tags);
      END;
    `);
  }

  /** Insert a new lesson and return it (with generated id + timestamps). */
  add(input: NewLesson): Lesson {
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    this.db
      .prepare(
        `INSERT INTO lessons (id, title, content, applies_when, tags, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.title,
        input.content,
        input.applies_when,
        JSON.stringify(tags),
        now,
        now
      );

    return {
      id,
      title: input.title,
      content: input.content,
      applies_when: input.applies_when,
      tags,
      created_at: now,
      updated_at: now,
      times_referenced: 0,
    };
  }

  /** Get a single lesson by id, or null if not found. */
  get(id: string): Lesson | null {
    const row = this.db
      .prepare<[string], LessonRow>(`SELECT * FROM lessons WHERE id = ?`)
      .get(id);
    return row ? rowToLesson(row) : null;
  }

  /**
   * List lessons, optionally filtered by tag. Newest first.
   * Tag filtering uses JSON containment via the tags column.
   */
  list(opts: { tag?: string; limit: number; offset: number }): Lesson[] {
    let rows: LessonRow[];

    if (opts.tag) {
      // Match the tag inside the JSON array. Tags are normalized to lowercase
      // on write, so we lowercase the query side too.
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      rows = this.db
        .prepare<[string, number, number], LessonRow>(
          `SELECT * FROM lessons
           WHERE tags LIKE '%' || ? || '%'
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`
        )
        .all(needle, opts.limit, opts.offset);
    } else {
      rows = this.db
        .prepare<[number, number], LessonRow>(
          `SELECT * FROM lessons
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`
        )
        .all(opts.limit, opts.offset);
    }

    return rows.map(rowToLesson);
  }

  /** Total count, optionally filtered by tag. Useful for pagination UX. */
  count(opts: { tag?: string } = {}): number {
    if (opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      const row = this.db
        .prepare<[string], { c: number }>(
          `SELECT COUNT(*) AS c FROM lessons WHERE tags LIKE '%' || ? || '%'`
        )
        .get(needle);
      return row?.c ?? 0;
    }
    const row = this.db
      .prepare<[], { c: number }>(`SELECT COUNT(*) AS c FROM lessons`)
      .get();
    return row?.c ?? 0;
  }

  /** Full-text search with bm25 ranking. Returns lessons ordered by relevance. */
  search(query: string, limit: number): ScoredLesson[] {
    const ftsQuery = buildFtsQuery(query);
    const rows = this.db
      .prepare<[string, number], ScoredLessonRow>(
        `SELECT lessons.*, bm25(lessons_fts) AS score
         FROM lessons_fts
         JOIN lessons ON lessons.rowid = lessons_fts.rowid
         WHERE lessons_fts MATCH ?
         ORDER BY score
         LIMIT ?`
      )
      .all(ftsQuery, limit);
    return rows.map(scoredRowToLesson);
  }

  /**
   * Find lessons relevant to a task description.
   *
   * Implementation detail: this is currently the same as `search` with a
   * higher weight implied by FTS5's bm25 across all columns. We give it
   * its own method so we can evolve it independently (e.g. add embedding
   * search later) without churning the tool API.
   */
  relevant(taskDescription: string, limit: number): ScoredLesson[] {
    return this.search(taskDescription, limit);
  }

  /** Update an existing lesson. Returns the updated lesson, or null if not found. */
  update(id: string, patch: LessonUpdate): Lesson | null {
    const existing = this.get(id);
    if (!existing) return null;

    const next: Lesson = {
      ...existing,
      title: patch.title ?? existing.title,
      content: patch.content ?? existing.content,
      applies_when: patch.applies_when ?? existing.applies_when,
      tags: patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updated_at: new Date().toISOString(),
    };

    this.db
      .prepare(
        `UPDATE lessons
         SET title = ?, content = ?, applies_when = ?, tags = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        next.title,
        next.content,
        next.applies_when,
        JSON.stringify(next.tags),
        next.updated_at,
        id
      );

    return next;
  }

  /** Permanently delete a lesson. Returns true if a row was deleted. */
  delete(id: string): boolean {
    const info = this.db.prepare(`DELETE FROM lessons WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  /** Increment the times_referenced counter. Returns the new count, or null if not found. */
  recordUsed(id: string): number | null {
    const result = this.db
      .prepare<[string], { times_referenced: number }>(
        `UPDATE lessons
         SET times_referenced = times_referenced + 1
         WHERE id = ?
         RETURNING times_referenced`
      )
      .get(id);
    return result?.times_referenced ?? null;
  }

  /** Close the underlying SQLite handle. */
  close(): void {
    this.db.close();
  }
}
