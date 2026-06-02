/**
 * FactStore — SQLite-backed persistence for project facts.
 *
 * Schema:
 *   - `facts` table holds the canonical data, partitioned by `project`.
 *   - `facts_fts` is a FTS5 virtual table that mirrors the searchable
 *     columns (scope, key, value, context, tags).
 *   - Triggers keep the FTS index in sync with the main table.
 *
 * Mirrors the design of assist-memory's LessonStore: same FTS5 + bm25
 * approach, same trigger-kept index, same id/tag conventions. The key
 * difference is the `project` partitioning column — all reads and writes
 * are automatically scoped to the project name supplied at construction.
 */

import Database from "better-sqlite3";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import type {
  NewProjectFact,
  ProjectFact,
  ProjectFactUpdate,
  ScoredProjectFact,
} from "./types.js";

/** Default DB location: ~/.claude-tools/assist-project/facts.db */
export function defaultDbPath(): string {
  return join(homedir(), ".claude-tools", "assist-project", "facts.db");
}

/** Default project name: basename of the current working directory. */
export function defaultProject(): string {
  return basename(process.cwd());
}

/** Generate an id like "fct_a1b2c3d4e5f6". */
function generateId(): string {
  return "fct_" + randomBytes(6).toString("hex");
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

interface FactRow {
  id: string;
  project: string;
  scope: string;
  key: string;
  value: string;
  context: string;
  tags: string; // JSON-encoded string[]
  created_at: string;
  updated_at: string;
}

interface ScoredFactRow extends FactRow {
  score: number;
}

function rowToFact(row: FactRow): ProjectFact {
  return {
    id: row.id,
    project: row.project,
    scope: row.scope,
    key: row.key,
    value: row.value,
    context: row.context,
    tags: JSON.parse(row.tags) as string[],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function scoredRowToFact(row: ScoredFactRow): ScoredProjectFact {
  return { ...rowToFact(row), score: row.score };
}

/**
 * Escape a user-supplied query for safe use inside an FTS5 MATCH expression.
 * Splits on whitespace, quotes each token, OR's them together.
 */
function buildFtsQuery(input: string): string {
  const tokens = input
    .split(/\s+/)
    .map((t) => t.replace(/["']/g, ""))
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return '""';
  return tokens.map((t) => `"${t}"`).join(" OR ");
}

export class FactStore {
  private readonly db: Database.Database;
  private readonly project: string;

  constructor(
    dbPath: string = defaultDbPath(),
    project: string = defaultProject()
  ) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.project = project;
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS facts (
        id         TEXT PRIMARY KEY,
        project    TEXT NOT NULL,
        scope      TEXT NOT NULL,
        key        TEXT NOT NULL,
        value      TEXT NOT NULL,
        context    TEXT NOT NULL,
        tags       TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS facts_project_idx ON facts(project);
      CREATE INDEX IF NOT EXISTS facts_project_scope_idx ON facts(project, scope);

      CREATE VIRTUAL TABLE IF NOT EXISTS facts_fts USING fts5(
        scope,
        key,
        value,
        context,
        tags,
        content='facts',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS facts_ai AFTER INSERT ON facts BEGIN
        INSERT INTO facts_fts(rowid, scope, key, value, context, tags)
        VALUES (new.rowid, new.scope, new.key, new.value, new.context, new.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS facts_ad AFTER DELETE ON facts BEGIN
        INSERT INTO facts_fts(facts_fts, rowid, scope, key, value, context, tags)
        VALUES('delete', old.rowid, old.scope, old.key, old.value, old.context, old.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS facts_au AFTER UPDATE ON facts BEGIN
        INSERT INTO facts_fts(facts_fts, rowid, scope, key, value, context, tags)
        VALUES('delete', old.rowid, old.scope, old.key, old.value, old.context, old.tags);
        INSERT INTO facts_fts(rowid, scope, key, value, context, tags)
        VALUES (new.rowid, new.scope, new.key, new.value, new.context, new.tags);
      END;
    `);
  }

  add(input: NewProjectFact): ProjectFact {
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    this.db
      .prepare(
        `INSERT INTO facts (id, project, scope, key, value, context, tags, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        this.project,
        input.scope,
        input.key,
        input.value,
        input.context,
        JSON.stringify(tags),
        now,
        now
      );

    return {
      id,
      project: this.project,
      scope: input.scope,
      key: input.key,
      value: input.value,
      context: input.context,
      tags,
      created_at: now,
      updated_at: now,
    };
  }

  get(id: string): ProjectFact | null {
    const row = this.db
      .prepare<[string, string], FactRow>(
        `SELECT * FROM facts WHERE id = ? AND project = ?`
      )
      .get(id, this.project);
    return row ? rowToFact(row) : null;
  }

  list(opts: {
    scope?: string;
    tag?: string;
    limit: number;
    offset: number;
  }): ProjectFact[] {
    let rows: FactRow[];

    if (opts.scope && opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      rows = this.db
        .prepare<[string, string, string, number, number], FactRow>(
          `SELECT * FROM facts
           WHERE project = ? AND scope = ? AND tags LIKE '%' || ? || '%'
           ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(this.project, opts.scope, needle, opts.limit, opts.offset);
    } else if (opts.scope) {
      rows = this.db
        .prepare<[string, string, number, number], FactRow>(
          `SELECT * FROM facts
           WHERE project = ? AND scope = ?
           ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(this.project, opts.scope, opts.limit, opts.offset);
    } else if (opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      rows = this.db
        .prepare<[string, string, number, number], FactRow>(
          `SELECT * FROM facts
           WHERE project = ? AND tags LIKE '%' || ? || '%'
           ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(this.project, needle, opts.limit, opts.offset);
    } else {
      rows = this.db
        .prepare<[string, number, number], FactRow>(
          `SELECT * FROM facts
           WHERE project = ?
           ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(this.project, opts.limit, opts.offset);
    }

    return rows.map(rowToFact);
  }

  count(opts: { scope?: string; tag?: string } = {}): number {
    if (opts.scope && opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      const row = this.db
        .prepare<[string, string, string], { c: number }>(
          `SELECT COUNT(*) AS c FROM facts
           WHERE project = ? AND scope = ? AND tags LIKE '%' || ? || '%'`
        )
        .get(this.project, opts.scope, needle);
      return row?.c ?? 0;
    }
    if (opts.scope) {
      const row = this.db
        .prepare<[string, string], { c: number }>(
          `SELECT COUNT(*) AS c FROM facts WHERE project = ? AND scope = ?`
        )
        .get(this.project, opts.scope);
      return row?.c ?? 0;
    }
    if (opts.tag) {
      const needle = `"${opts.tag.trim().toLowerCase()}"`;
      const row = this.db
        .prepare<[string, string], { c: number }>(
          `SELECT COUNT(*) AS c FROM facts WHERE project = ? AND tags LIKE '%' || ? || '%'`
        )
        .get(this.project, needle);
      return row?.c ?? 0;
    }
    const row = this.db
      .prepare<[string], { c: number }>(
        `SELECT COUNT(*) AS c FROM facts WHERE project = ?`
      )
      .get(this.project);
    return row?.c ?? 0;
  }

  search(query: string, limit: number): ScoredProjectFact[] {
    const ftsQuery = buildFtsQuery(query);
    const rows = this.db
      .prepare<[string, string, number], ScoredFactRow>(
        `SELECT facts.*, bm25(facts_fts) AS score
         FROM facts_fts
         JOIN facts ON facts.rowid = facts_fts.rowid
         WHERE facts_fts MATCH ?
         AND facts.project = ?
         ORDER BY score
         LIMIT ?`
      )
      .all(ftsQuery, this.project, limit);
    return rows.map(scoredRowToFact);
  }

  relevant(context: string, limit: number): ScoredProjectFact[] {
    return this.search(context, limit);
  }

  update(id: string, patch: ProjectFactUpdate): ProjectFact | null {
    const existing = this.get(id);
    if (!existing) return null;

    const next: ProjectFact = {
      ...existing,
      scope: patch.scope ?? existing.scope,
      key: patch.key ?? existing.key,
      value: patch.value ?? existing.value,
      context: patch.context ?? existing.context,
      tags:
        patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updated_at: new Date().toISOString(),
    };

    this.db
      .prepare(
        `UPDATE facts
         SET scope = ?, key = ?, value = ?, context = ?, tags = ?, updated_at = ?
         WHERE id = ? AND project = ?`
      )
      .run(
        next.scope,
        next.key,
        next.value,
        next.context,
        JSON.stringify(next.tags),
        next.updated_at,
        id,
        this.project
      );

    return next;
  }

  delete(id: string): boolean {
    const info = this.db
      .prepare(`DELETE FROM facts WHERE id = ? AND project = ?`)
      .run(id, this.project);
    return info.changes > 0;
  }

  close(): void {
    this.db.close();
  }
}
