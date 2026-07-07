/**
 * FactStore — libSQL-backed persistence for project facts.
 *
 * Storage backend is resolved at construction time (same pattern as
 * assist-memory's LessonStore):
 *   - If TURSO_DATABASE_URL is set (with TURSO_AUTH_TOKEN), facts live in a
 *     remote Turso database — shared across every session on every machine.
 *   - Otherwise, facts live in a local SQLite file (same layout as before),
 *     so the server still works offline with zero configuration.
 * The three assist-* servers share one Turso database; each owns its own
 * tables (`facts` + `facts_fts` here), so they coexist without collision.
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

import { createClient, type Client, type Row } from "@libsql/client";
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

/** Default local DB location: ~/.claude-tools/assist-project/facts.db */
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

function rowToFact(row: Row): ProjectFact {
  return {
    id: getString(row, "id"),
    project: getString(row, "project"),
    scope: getString(row, "scope"),
    key: getString(row, "key"),
    value: getString(row, "value"),
    context: getString(row, "context"),
    tags: JSON.parse(getString(row, "tags")) as string[],
    created_at: getString(row, "created_at"),
    updated_at: getString(row, "updated_at"),
  };
}

function rowToScoredFact(row: Row): ScoredProjectFact {
  return { ...rowToFact(row), score: getNumber(row, "score") };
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
  private readonly db: Client;
  private readonly project: string;
  /** Resolves once the schema is in place; every method awaits it. */
  private readonly ready: Promise<void>;

  /**
   * With no `dbPath`, connects to Turso when TURSO_DATABASE_URL is set and
   * falls back to the default local file otherwise. Passing an explicit
   * `dbPath` always uses that local file (used by the smoke test).
   */
  constructor(dbPath?: string, project: string = defaultProject()) {
    this.project = project;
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

  /** Insert a new fact and return it (with generated id + timestamps). */
  async add(input: NewProjectFact): Promise<ProjectFact> {
    await this.ready;
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    await this.db.execute({
      sql: `INSERT INTO facts (id, project, scope, key, value, context, tags, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        this.project,
        input.scope,
        input.key,
        input.value,
        input.context,
        JSON.stringify(tags),
        now,
        now,
      ],
    });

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

  /** Get a single fact by id (scoped to this project), or null if not found. */
  async get(id: string): Promise<ProjectFact | null> {
    await this.ready;
    const result = await this.db.execute({
      sql: `SELECT * FROM facts WHERE id = ? AND project = ?`,
      args: [id, this.project],
    });
    const row = result.rows[0];
    return row ? rowToFact(row) : null;
  }

  /**
   * List facts, optionally filtered by scope and/or tag. Newest first.
   * Tag filtering uses JSON containment via the tags column.
   */
  async list(opts: {
    scope?: string;
    tag?: string;
    limit: number;
    offset: number;
  }): Promise<ProjectFact[]> {
    await this.ready;
    const { where, params } = this.buildFilter(opts);
    const result = await this.db.execute({
      sql: `SELECT * FROM facts
            ${where}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?`,
      args: [...params, opts.limit, opts.offset],
    });
    return result.rows.map(rowToFact);
  }

  /** Total count matching the same filters. Useful for pagination UX. */
  async count(opts: { scope?: string; tag?: string } = {}): Promise<number> {
    await this.ready;
    const { where, params } = this.buildFilter(opts);
    const result = await this.db.execute({
      sql: `SELECT COUNT(*) AS c FROM facts ${where}`,
      args: params,
    });
    const row = result.rows[0];
    return row ? getNumber(row, "c") : 0;
  }

  /**
   * Build a shared WHERE clause + bound params for list/count. Always scoped
   * to this store's project. Tags are normalized to lowercase on write, so
   * we lowercase the needle too.
   */
  private buildFilter(opts: { scope?: string; tag?: string }): {
    where: string;
    params: string[];
  } {
    const clauses: string[] = ["project = ?"];
    const params: string[] = [this.project];
    if (opts.scope) {
      clauses.push("scope = ?");
      params.push(opts.scope);
    }
    if (opts.tag) {
      clauses.push("tags LIKE '%' || ? || '%'");
      params.push(`"${opts.tag.trim().toLowerCase()}"`);
    }
    return { where: `WHERE ${clauses.join(" AND ")}`, params };
  }

  /** Full-text search with bm25 ranking. Returns facts ordered by relevance. */
  async search(query: string, limit: number): Promise<ScoredProjectFact[]> {
    await this.ready;
    const ftsQuery = buildFtsQuery(query);
    const result = await this.db.execute({
      sql: `SELECT facts.*, bm25(facts_fts) AS score
            FROM facts_fts
            JOIN facts ON facts.rowid = facts_fts.rowid
            WHERE facts_fts MATCH ?
            AND facts.project = ?
            ORDER BY score
            LIMIT ?`,
      args: [ftsQuery, this.project, limit],
    });
    return result.rows.map(rowToScoredFact);
  }

  /**
   * Find facts relevant to a task context. Currently the same as `search`;
   * kept as its own method so it can evolve independently without churning
   * the tool API.
   */
  async relevant(
    context: string,
    limit: number
  ): Promise<ScoredProjectFact[]> {
    return this.search(context, limit);
  }

  /** Update an existing fact. Returns the updated fact, or null if not found. */
  async update(
    id: string,
    patch: ProjectFactUpdate
  ): Promise<ProjectFact | null> {
    const existing = await this.get(id);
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

    await this.db.execute({
      sql: `UPDATE facts
            SET scope = ?, key = ?, value = ?, context = ?, tags = ?, updated_at = ?
            WHERE id = ? AND project = ?`,
      args: [
        next.scope,
        next.key,
        next.value,
        next.context,
        JSON.stringify(next.tags),
        next.updated_at,
        id,
        this.project,
      ],
    });

    return next;
  }

  /** Permanently delete a fact. Returns true if a row was deleted. */
  async delete(id: string): Promise<boolean> {
    await this.ready;
    const result = await this.db.execute({
      sql: `DELETE FROM facts WHERE id = ? AND project = ?`,
      args: [id, this.project],
    });
    return result.rowsAffected > 0;
  }

  /** Close the underlying libSQL client. */
  close(): void {
    this.db.close();
  }
}
