/**
 * ObservationStore — libSQL-backed persistence for skill observations.
 *
 * Storage backend is resolved at construction time (same pattern as
 * assist-memory's LessonStore):
 *   - If TURSO_DATABASE_URL is set (with TURSO_AUTH_TOKEN), observations live
 *     in a remote Turso database — shared across every session on every
 *     machine.
 *   - Otherwise, observations live in a local SQLite file (same layout as
 *     before), so the server still works offline with zero configuration.
 * The three assist-* servers share one Turso database; each owns its own
 * tables (`observations` + `observations_fts` here), so they coexist without
 * collision.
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

import { createClient, type Client, type Row } from "@libsql/client";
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

/** Default local DB location: ~/.claude-tools/assist-skill/observations.db */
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

function rowToObservation(row: Row): Observation {
  return {
    id: getString(row, "id"),
    skill_name: getString(row, "skill_name"),
    kind: getString(row, "kind") as ObservationKind,
    summary: getString(row, "summary"),
    detail: getString(row, "detail"),
    trigger: getString(row, "trigger"),
    status: getString(row, "status") as ObservationStatus,
    tags: JSON.parse(getString(row, "tags")) as string[],
    created_at: getString(row, "created_at"),
    updated_at: getString(row, "updated_at"),
    times_referenced: getNumber(row, "times_referenced"),
  };
}

function rowToScoredObservation(row: Row): ScoredObservation {
  return { ...rowToObservation(row), score: getNumber(row, "score") };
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
  async add(input: NewObservation): Promise<Observation> {
    await this.ready;
    const id = generateId();
    const now = new Date().toISOString();
    const tags = normalizeTags(input.tags ?? []);

    await this.db.execute({
      sql: `INSERT INTO observations (id, skill_name, kind, summary, detail, trigger, status, tags, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
      args: [
        id,
        input.skill_name,
        input.kind,
        input.summary,
        input.detail,
        input.trigger,
        JSON.stringify(tags),
        now,
        now,
      ],
    });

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
  async get(id: string): Promise<Observation | null> {
    await this.ready;
    const result = await this.db.execute({
      sql: `SELECT * FROM observations WHERE id = ?`,
      args: [id],
    });
    const row = result.rows[0];
    return row ? rowToObservation(row) : null;
  }

  /**
   * List observations, optionally filtered by skill_name / kind / status / tag.
   * Newest first. Filters compose (AND).
   */
  async list(opts: {
    skill_name?: string;
    kind?: ObservationKind;
    status?: ObservationStatus;
    tag?: string;
    limit: number;
    offset: number;
  }): Promise<Observation[]> {
    await this.ready;
    const { where, params } = this.buildFilter(opts);
    const result = await this.db.execute({
      sql: `SELECT * FROM observations
            ${where}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?`,
      args: [...params, opts.limit, opts.offset],
    });
    return result.rows.map(rowToObservation);
  }

  /** Total count matching the same filters. Useful for pagination UX. */
  async count(
    opts: {
      skill_name?: string;
      kind?: ObservationKind;
      status?: ObservationStatus;
      tag?: string;
    } = {}
  ): Promise<number> {
    await this.ready;
    const { where, params } = this.buildFilter(opts);
    const result = await this.db.execute({
      sql: `SELECT COUNT(*) AS c FROM observations ${where}`,
      args: params,
    });
    const row = result.rows[0];
    return row ? getNumber(row, "c") : 0;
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
  }): { where: string; params: string[] } {
    const clauses: string[] = [];
    const params: string[] = [];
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
  async search(query: string, limit: number): Promise<ScoredObservation[]> {
    await this.ready;
    const ftsQuery = buildFtsQuery(query);
    const result = await this.db.execute({
      sql: `SELECT observations.*, bm25(observations_fts) AS score
            FROM observations_fts
            JOIN observations ON observations.rowid = observations_fts.rowid
            WHERE observations_fts MATCH ?
            ORDER BY score
            LIMIT ?`,
      args: [ftsQuery, limit],
    });
    return result.rows.map(rowToScoredObservation);
  }

  /**
   * Find observations relevant to a skill you're about to use or improve.
   * Filters by skill_name; by default returns only the live backlog
   * (open + planned) so the result is an actionable shortlist, not history.
   * Open items sort ahead of planned ones, then newest first.
   */
  async relevant(
    skillName: string,
    opts: { includeResolved: boolean; limit: number }
  ): Promise<Observation[]> {
    await this.ready;
    const statusFilter = opts.includeResolved
      ? ""
      : "AND status IN ('open', 'planned')";
    const result = await this.db.execute({
      sql: `SELECT * FROM observations
            WHERE skill_name = ? ${statusFilter}
            ORDER BY
              CASE status
                WHEN 'open' THEN 0
                WHEN 'planned' THEN 1
                WHEN 'done' THEN 2
                ELSE 3
              END,
              created_at DESC
            LIMIT ?`,
      args: [skillName, opts.limit],
    });
    return result.rows.map(rowToObservation);
  }

  /** Update an existing observation. Returns the updated observation, or null if not found. */
  async update(
    id: string,
    patch: ObservationUpdate
  ): Promise<Observation | null> {
    const existing = await this.get(id);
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

    await this.db.execute({
      sql: `UPDATE observations
            SET skill_name = ?, kind = ?, summary = ?, detail = ?, trigger = ?, tags = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        next.skill_name,
        next.kind,
        next.summary,
        next.detail,
        next.trigger,
        JSON.stringify(next.tags),
        next.updated_at,
        id,
      ],
    });

    return next;
  }

  /**
   * Move an observation through its lifecycle. An optional note is appended to
   * the detail as a lightweight, in-place audit trail. Returns the updated
   * observation, or null if not found.
   */
  async setStatus(
    id: string,
    status: ObservationStatus,
    note?: string
  ): Promise<Observation | null> {
    const existing = await this.get(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const detail = note
      ? `${existing.detail}\n\n_[${now} → ${status}] ${note}_`
      : existing.detail;

    await this.db.execute({
      sql: `UPDATE observations
            SET status = ?, detail = ?, updated_at = ?
            WHERE id = ?`,
      args: [status, detail, now, id],
    });

    return { ...existing, status, detail, updated_at: now };
  }

  /** Permanently delete an observation. Returns true if a row was deleted. */
  async delete(id: string): Promise<boolean> {
    await this.ready;
    const result = await this.db.execute({
      sql: `DELETE FROM observations WHERE id = ?`,
      args: [id],
    });
    return result.rowsAffected > 0;
  }

  /** Increment the times_referenced counter. Returns the new count, or null if not found. */
  async recordUsed(id: string): Promise<number | null> {
    await this.ready;
    const result = await this.db.execute({
      sql: `UPDATE observations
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
