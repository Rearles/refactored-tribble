/**
 * ObservationStore — SQLite-backed persistence for skill observations.
 *
 * Schema:
 *   - `observations` table holds the canonical data.
 *   - `observations_fts` is a FTS5 virtual table that mirrors the searchable
 *     columns (skill_name, summary, detail, trigger, tags).
 *   - Triggers keep the FTS index in sync with the main table.
 *
 * Mirrors the design of assist-memory's LessonStore on purpose: same FTS5 +
 * bm25 approach, same trigger-kept index, same id/tag conventions. The
 * differences are domain ones — a `kind` taxonomy and a `status` lifecycle so
 * observations behave like an actionable backlog.
 */

import Database from "better-sqlite3";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type {
  NewObservation,
  Observation,
  ObservationKind,
  ObservationStatus,
  ObservationUpdate,
  ScoredObservation,
} from "./types.js";

/** Default DB location: ~/.claude-tools/assist-skill/observations.db */
export function defaultDbPath(): string {
  return join(homedir(), ".claude-tools", "assist-skill", "observations.db");
}

/** Generate an id like "obs_a1b2c3d4e5f6". */
function generateId(): string {
  return "obs_" + randomBytes(6).toString("hex");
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
interface ObservationRow {
  id: string;
  skill_name: string;
  kind: ObservationKind;
  summary: string;
  detail: string;
  trigger: string;
  status: ObservationStatus;
  tags: string; // JSON-encoded string[]
  created_at: string;
  updated_at: string;
  times_referenced: number;
}

interface ScoredObservationRow extends ObservationRow {
  score: number;
}

function rowToObservation(row: ObservationRow): Observation {
  return {
    id: row.id,
    skill_name: row.skill_name,
    kind: row.kind,
    summary: row.summary,
    detail: row.detail,
    trigger: row.trigger,
    status: row.status,
    tags: JSON.parse(row.tags) as string[],
    created_at: row.created_at,
    updated_at: row.updated_at,
    times_referenced: row.times_referenced,
  };
}

function scoredRowToObservation(row: ScoredObservationRow): ScoredObservation {
  return { ...rowToObservation(row), score: row.score };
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

export class ObservationStore {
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
      CREATE TABLE IF NOT EXISTS observations (
        id               TEXT PRIMARY KEY,
        skill_name       TEXT NOT NULL,
        kind             TEXT NOT NULL,
        summary          TEXT NOT NULL,
        detail           TEXT NOT NULL,
        trigger          TEXT NOT NULL,
        status           TEXT NOT NULL DEFAULT 'open',
        tags             TEXT NOT NULL DEFAULT '[]',
        created_at       TEXT NOT NULL,
        updated_at       TEXT NOT NULL,
        times_referenced INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS observations_skill_idx ON observations(skill_name);
      CREATE INDEX IF NOT EXISTS observations_status_idx ON observations(status);

      CREATE VIRTUAL TABLE IF NOT EXISTS observations_fts USING fts5(
        skill_name,
        summary,
        detail,
        trigger,
        tags,
        content='observations',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS observations_ai AFTER INSERT ON observations BEGIN
        INSERT INTO observations_fts(rowid, skill_name, summary, detail, trigger, tags)
        VALUES (new.rowid, new.skill_name, new.summary, new.detail, new.trigger, new.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS observations_ad AFTER DELETE ON observations BEGIN
        INSERT INTO observations_fts(observations_fts, rowid, skill_name, summary, detail, trigger, tags)
        VALUES('delete', old.rowid, old.skill_name, old.summary, old.detail, old.trigger, old.tags);
      END;

      CREATE TRIGGER IF NOT EXISTS observations_au AFTER UPDATE ON observations BEGIN
        INSERT INTO observations_fts(observations_fts, rowid, skill_name, summary, detail, trigger, tags)
        VALUES('delete', old.rowid, old.skill_name, old.summary, old.detail, old.trigger, old.tags);
        INSERT INTO observations_fts(rowid, skill_name, summary, detail, trigger, tags)
        VALUES (new.rowid, new.skill_name, new.summary, new.detail, new.trigger, new.tags);
      END;
    `);
  }

  /** Capture a new observation and return it (with generated id + timestamps). */
  add(input: NewObservation): Observation {
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    this.db
      .prepare(
        `INSERT INTO observations (id, skill_name, kind, summary, detail, trigger, status, tags, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
      )
      .run(
        id,
        input.skill_name,
        input.kind,
        input.summary,
        input.detail,
        input.trigger,
        JSON.stringify(tags),
        now,
        now
      );

    return {
      id,
      skill_name: input.skill_name,
      kind: input.kind,
      summary: input.summary,
      detail: input.detail,
      trigger: input.trigger,
      status: "open",
      tags,
      created_at: now,
      updated_at: now,
      times_referenced: 0,
    };
  }

  /** Get a single observation by id, or null if not found. */
  get(id: string): Observation | null {
    const row = this.db
      .prepare<[string], ObservationRow>(
        `SELECT * FROM observations WHERE id = ?`
      )
      .get(id);
    return row ? rowToObservation(row) : null;
  }

  /**
   * List observations, optionally filtered by skill_name / kind / status / tag.
   * Newest first. Filters compose (AND).
   */
  list(opts: {
    skill_name?: string;
    kind?: ObservationKind;
    status?: ObservationStatus;
    tag?: string;
    limit: number;
    offset: number;
  }): Observation[] {
    const { where, params } = this.buildFilter(opts);
    const rows = this.db
      .prepare<unknown[], ObservationRow>(
        `SELECT * FROM observations
         ${where}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, opts.limit, opts.offset);
    return rows.map(rowToObservation);
  }

  /** Total count matching the same filters. Useful for pagination UX. */
  count(opts: {
    skill_name?: string;
    kind?: ObservationKind;
    status?: ObservationStatus;
    tag?: string;
  } = {}): number {
    const { where, params } = this.buildFilter(opts);
    const row = this.db
      .prepare<unknown[], { c: number }>(
        `SELECT COUNT(*) AS c FROM observations ${where}`
      )
      .get(...params);
    return row?.c ?? 0;
  }

  /**
   * Build a shared WHERE clause + bound params for list/count.
   * Tag matching uses JSON containment via the tags column; tags are
   * normalized to lowercase on write so we lowercase the needle too.
   */
  private buildFilter(opts: {
    skill_name?: string;
    kind?: ObservationKind;
    status?: ObservationStatus;
    tag?: string;
  }): { where: string; params: unknown[] } {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (opts.skill_name) {
      clauses.push("skill_name = ?");
      params.push(opts.skill_name);
    }
    if (opts.kind) {
      clauses.push("kind = ?");
      params.push(opts.kind);
    }
    if (opts.status) {
      clauses.push("status = ?");
      params.push(opts.status);
    }
    if (opts.tag) {
      clauses.push("tags LIKE '%' || ? || '%'");
      params.push(`"${opts.tag.trim().toLowerCase()}"`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    return { where, params };
  }

  /** Full-text search with bm25 ranking. Returns observations ordered by relevance. */
  search(query: string, limit: number): ScoredObservation[] {
    const ftsQuery = buildFtsQuery(query);
    const rows = this.db
      .prepare<[string, number], ScoredObservationRow>(
        `SELECT observations.*, bm25(observations_fts) AS score
         FROM observations_fts
         JOIN observations ON observations.rowid = observations_fts.rowid
         WHERE observations_fts MATCH ?
         ORDER BY score
         LIMIT ?`
      )
      .all(ftsQuery, limit);
    return rows.map(scoredRowToObservation);
  }

  /**
   * Find observations relevant to a skill you're about to use or improve.
   * Filters by skill_name; by default returns only the live backlog
   * (open + planned) so the result is an actionable shortlist, not history.
   * Open items sort ahead of planned ones, then newest first.
   */
  relevant(
    skillName: string,
    opts: { includeResolved: boolean; limit: number }
  ): Observation[] {
    const statusFilter = opts.includeResolved
      ? ""
      : "AND status IN ('open', 'planned')";
    const rows = this.db
      .prepare<[string, number], ObservationRow>(
        `SELECT * FROM observations
         WHERE skill_name = ? ${statusFilter}
         ORDER BY
           CASE status
             WHEN 'open' THEN 0
             WHEN 'planned' THEN 1
             WHEN 'done' THEN 2
             ELSE 3
           END,
           created_at DESC
         LIMIT ?`
      )
      .all(skillName, opts.limit);
    return rows.map(rowToObservation);
  }

  /** Update an existing observation. Returns the updated observation, or null if not found. */
  update(id: string, patch: ObservationUpdate): Observation | null {
    const existing = this.get(id);
    if (!existing) return null;

    const next: Observation = {
      ...existing,
      skill_name: patch.skill_name ?? existing.skill_name,
      kind: patch.kind ?? existing.kind,
      summary: patch.summary ?? existing.summary,
      detail: patch.detail ?? existing.detail,
      trigger: patch.trigger ?? existing.trigger,
      tags:
        patch.tags !== undefined ? normalizeTags(patch.tags) : existing.tags,
      updated_at: new Date().toISOString(),
    };

    this.db
      .prepare(
        `UPDATE observations
         SET skill_name = ?, kind = ?, summary = ?, detail = ?, trigger = ?, tags = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        next.skill_name,
        next.kind,
        next.summary,
        next.detail,
        next.trigger,
        JSON.stringify(next.tags),
        next.updated_at,
        id
      );

    return next;
  }

  /**
   * Move an observation through its lifecycle. An optional note is appended to
   * the detail as a lightweight, in-place audit trail. Returns the updated
   * observation, or null if not found.
   */
  setStatus(
    id: string,
    status: ObservationStatus,
    note?: string
  ): Observation | null {
    const existing = this.get(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const detail = note
      ? `${existing.detail}\n\n_[${now} → ${status}] ${note}_`
      : existing.detail;

    this.db
      .prepare(
        `UPDATE observations
         SET status = ?, detail = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(status, detail, now, id);

    return { ...existing, status, detail, updated_at: now };
  }

  /** Permanently delete an observation. Returns true if a row was deleted. */
  delete(id: string): boolean {
    const info = this.db
      .prepare(`DELETE FROM observations WHERE id = ?`)
      .run(id);
    return info.changes > 0;
  }

  /** Increment the times_referenced counter. Returns the new count, or null if not found. */
  recordUsed(id: string): number | null {
    const result = this.db
      .prepare<[string], { times_referenced: number }>(
        `UPDATE observations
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
