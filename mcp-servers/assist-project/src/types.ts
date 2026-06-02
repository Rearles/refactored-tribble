/**
 * Core domain types for assist-project.
 *
 * A `ProjectFact` is a project-specific piece of knowledge Claude stores to
 * help itself work more accurately in a codebase — naming conventions, schema
 * decisions, API constraints, "don't do X here because…" notes, etc.
 *
 * Facts are partitioned by `project` (derived from the repo root basename at
 * server startup) so one global DB serves multiple projects without collision.
 *
 * Retrieval axis: `scope` + `key` for direct lookup; FTS5 over all text
 * fields for semantic retrieval via `project_relevant_facts`.
 */

export interface ProjectFact {
  id: string;
  /** Repo root basename, e.g. "refactored-tribble". Set automatically at write time. */
  project: string;
  /** Broad area: "database", "api", "conventions", "architecture", etc. */
  scope: string;
  /** Short label: "user_table_pk", "primary_auth_method", "forbidden_pattern". */
  key: string;
  /** The fact itself. */
  value: string;
  /** When does this matter? Drives FTS retrieval. */
  context: string;
  tags: string[];
  created_at: string; // ISO 8601 UTC
  updated_at: string; // ISO 8601 UTC
}

/** Shape used when adding a new fact (id, project, timestamps generated). */
export interface NewProjectFact {
  scope: string;
  key: string;
  value: string;
  context: string;
  tags?: string[];
}

/** Partial update — any field present overwrites; tags fully replace if provided. */
export interface ProjectFactUpdate {
  scope?: string;
  key?: string;
  value?: string;
  context?: string;
  tags?: string[];
}

/** Result of a search/relevance query — includes the FTS rank score. */
export interface ScoredProjectFact extends ProjectFact {
  /** Lower is better (SQLite FTS5 bm25 score). */
  score?: number;
}
