/**
 * LessonStore — libSQL-backed persistence for lessons.
 *
 * Storage backend is resolved at construction time:
 *   - If TURSO_DATABASE_URL is set (with TURSO_AUTH_TOKEN), lessons live in a
 *     remote Turso database — shared across every session on every machine.
 *   - Otherwise, lessons live in a local SQLite file (same layout as before),
 *     so the server still works offline with zero configuration.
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

import { createClient, type Client, type Row } from "@libsql/client";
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

/** Default local DB location: ~/.claude-tools/assist-memory/lessons.db */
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

/** Narrow a libSQL row value to string, failing loudly on schema drift. */
function getString(row: Row, col: string): string {
  const v = row[col];
  if (typeof v !== "string") {
    throw new Error(`Expected string in column '${col}', got ${typeof v}`);
  }
  return v;
}

/** Narrow a libSQL row value to number (integers may arrive as bigint). */
function getNumber(row: Row, col: string): number {
  const v = row[col];
  if (typeof v === "bigint") return Number(v);
  if (typeof v !== "number") {
    throw new Error(`Expected number in column '${col}', got ${typeof v}`);
  }
  return v;
}

function rowToLesson(row: Row): Lesson {
  return {
    id: getString(row, "id"),
    title: getString(row, "title"),
    content: getString(row, "content"),
    applies_when: getString(row, "applies_when"),
    tags: JSON.parse(getString(row, "tags")) as string[],
    created_at: getString(row, "created_at"),
    updated_at: getString(row, "updated_at"),
    times_referenced: getNumber(row, "times_referenced"),
  };
}

function rowToScoredLesson(row: Row): ScoredLesson {
  return { ...rowToLesson(row), score: getNumber(row, "score") };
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
  private readonly db: Client;
  /** Resolves once the schema is in place; every method awaits it. */
  private readonly ready: Promise<void>;

  /**
   * With no arguments, connects to Turso when TURSO_DATABASE_URL is set and
   * falls back to the default local file otherwise. Passing an explicit
   * `dbPath` always uses that local file (used by the smoke test).
   */
  constructor(dbPath?: string) {
    const remoteUrl = process.env.TURSO_DATABASE_URL;
    if (dbPath === undefined && remoteUrl) {
      this.db = createClient({
        url: remoteUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      });
      this.ready = this.initSchema();
    } else {
      const path = dbPath ?? defaultDbPath();
      // Make sure the parent directory exists before libSQL opens the file.
      mkdirSync(dirname(path), { recursive: true });
      this.db = createClient({ url: "file:" + path });
      this.ready = this.initLocalPragmas().then(() => this.initSchema());
    }
  }

  /** WAL only applies to local files; Turso manages journaling itself. */
  private async initLocalPragmas(): Promise<void> {
    await this.db.execute("PRAGMA journal_mode = WAL");
    await this.db.execute("PRAGMA foreign_keys = ON");
  }

  /** Idempotent: safe to call on every startup. */
  private async initSchema(): Promise<void> {
    await this.db.executeMultiple(`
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
  async add(input: NewLesson): Promise<Lesson> {
    await this.ready;
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    await this.db.execute({
      sql: `INSERT INTO lessons (id, title, content, applies_when, tags, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        input.title,
        input.content,
        input.applies_when,
        JSON.stringify(tags),
        now,
        now,
      ],
    });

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
  async get(id: string): Promise<Lesson | null> {
    await this.ready;
    const result = await this.db.execute({
      sql: `SELECT * FROM lessons WHERE id = ?`,
      args: [id],
    });
    const row = result.rows[0];
    return row ? rowToLesson(row) : null;
  }

  /**
   * List lessons, optionally filtered by tag. Newest first.
   * Tag filtering uses JSON containment via the tags column.
   */
  async list(opts: {
    tag?: string;
    limit: number;
    offset: number;
  }): Promise<Lesson[]> {
    await this.ready;
    let result;

    if (opts.tag) {
      // Match the tag inside the JSON array. Tags are normalized to lowercase
      // on write, so we lowercase the query side too.
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      result = await this.db.execute({
        sql: `SELECT * FROM lessons
              WHERE tags LIKE '%' || ? || '%'
              ORDER BY created_at DESC
              LIMIT ? OFFSET ?`,
        args: [needle, opts.limit, opts.offset],
      });
    } else {
      result = await this.db.execute({
        sql: `SELECT * FROM lessons
              ORDER BY created_at DESC
              LIMIT ? OFFSET ?`,
        args: [opts.limit, opts.offset],
      });
    }

    return result.rows.map(rowToLesson);
  }

  /** Total count, optionally filtered by tag. Useful for pagination UX. */
  async count(opts: { tag?: string } = {}): Promise<number> {
    await this.ready;
    let result;
    if (opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      result = await this.db.execute({
        sql: `SELECT COUNT(*) AS c FROM lessons WHERE tags LIKE '%' || ? || '%'`,
        args: [needle],
      });
    } else {
      result = await this.db.execute(`SELECT COUNT(*) AS c FROM lessons`);
    }
    const row = result.rows[0];
    return row ? getNumber(row, "c") : 0;
  }

  /** Full-text search with bm25 ranking. Returns lessons ordered by relevance. */
  async search(query: string, limit: number): Promise<ScoredLesson[]> {
    await this.ready;
    const ftsQuery = buildFtsQuery(query);
    const result = await this.db.execute({
      sql: `SELECT lessons.*, bm25(lessons_fts) AS score
            FROM lessons_fts
            JOIN lessons ON lessons.rowid = lessons_fts.rowid
            WHERE lessons_fts MATCH ?
            ORDER BY score
            LIMIT ?`,
      args: [ftsQuery, limit],
    });
    return result.rows.map(rowToScoredLesson);
  }

  /**
   * Find lessons relevant to a task description.
   *
   * Implementation detail: this is currently the same as `search` with a
   * higher weight implied by FTS5's bm25 across all columns. We give it
   * its own method so we can evolve it independently (e.g. add embedding
   * search later) without churning the tool API.
   */
  async relevant(
    taskDescription: string,
    limit: number
  ): Promise<ScoredLesson[]> {
    return this.search(taskDescription, limit);
  }

  /** Update an existing lesson. Returns the updated lesson, or null if not found. */
  async update(id: string, patch: LessonUpdate): Promise<Lesson | null> {
    const existing = await this.get(id);
    if (!existing) return null;

    const next: Lesson = {
      ...existing,
      title: patch.title ?? existing.title,
      content: patch.content ?? existing.content,
      applies_when: patch.applies_when ?? existing.applies_when,
      tags: patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updated_at: new Date().toISOString(),
    };

    await this.db.execute({
      sql: `UPDATE lessons
            SET title = ?, content = ?, applies_when = ?, tags = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        next.title,
        next.content,
        next.applies_when,
        JSON.stringify(next.tags),
        next.updated_at,
        id,
      ],
    });

    return next;
  }

  /** Permanently delete a lesson. Returns true if a row was deleted. */
  async delete(id: string): Promise<boolean> {
    await this.ready;
    const result = await this.db.execute({
      sql: `DELETE FROM lessons WHERE id = ?`,
      args: [id],
    });
    return result.rowsAffected > 0;
  }

  /** Increment the times_referenced counter. Returns the new count, or null if not found. */
  async recordUsed(id: string): Promise<number | null> {
    await this.ready;
    const result = await this.db.execute({
      sql: `UPDATE lessons
            SET times_referenced = times_referenced + 1
            WHERE id = ?
            RETURNING times_referenced`,
      args: [id],
    });
    const row = result.rows[0];
    return row ? getNumber(row, "times_referenced") : null;
  }

  /** Close the underlying libSQL client. */
  close(): void {
    this.db.close();
  }
}
