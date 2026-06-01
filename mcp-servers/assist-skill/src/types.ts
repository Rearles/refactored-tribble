/**
 * Core domain types for assist-skill.
 *
 * An `Observation` is a captured insight about a skill in this repo — a way
 * an existing skill could be optimized or expanded, an idea for a brand-new
 * skill, or a point of friction that surfaced while using one. Observations
 * are *actionable*: each carries a `status` so the open list stays a sharp,
 * uncluttered backlog of skill improvements rather than a dumping ground.
 *
 * The `skill_name` + `status` pair is the primary retrieval axis ("what open
 * observations do we have about create-plan?"); full-text search covers the
 * rest.
 */

/** What kind of skill feedback this observation represents. */
export type ObservationKind =
  | "optimization" // an existing skill could be faster / leaner / cheaper
  | "expansion" // broaden an existing skill's scope to cover more cases
  | "new_skill" // idea for a brand-new skill, sparked by current usage
  | "friction_bug" // something went wrong, was confusing, or felt clunky
  | "other"; // a catch-all so nothing gets mis-filed

/** Lifecycle of an observation, from raw idea to resolved. */
export type ObservationStatus =
  | "open" // captured, not yet acted on (the default backlog state)
  | "planned" // accepted; a change is intended
  | "done" // addressed — the skill was changed / created
  | "dismissed"; // considered and consciously set aside

export interface Observation {
  id: string;
  /** The target skill, e.g. 'create-plan'. For new_skill ideas, the proposed name. */
  skill_name: string;
  kind: ObservationKind;
  /** Short human label, e.g. 'create-plan re-reads files it already has'. */
  summary: string;
  /** The observation in markdown: what could be better and why. */
  detail: string;
  /** One-line context: what you were doing when this surfaced. */
  trigger: string;
  status: ObservationStatus;
  tags: string[];
  created_at: string; // ISO 8601 UTC
  updated_at: string; // ISO 8601 UTC
  /** How many times this observation has informed actual work. */
  times_referenced: number;
}

/** Shape used when capturing a new observation (id, status, timestamps, counters are generated). */
export interface NewObservation {
  skill_name: string;
  kind: ObservationKind;
  summary: string;
  detail: string;
  trigger: string;
  tags?: string[];
}

/** Partial edit — any field present overwrites; tags fully replace if provided. */
export interface ObservationUpdate {
  skill_name?: string;
  kind?: ObservationKind;
  summary?: string;
  detail?: string;
  trigger?: string;
  tags?: string[];
}

/** Result of a search query — includes the FTS rank score. */
export interface ScoredObservation extends Observation {
  /** Lower is better (SQLite FTS5 bm25 score). Omitted for non-FTS queries. */
  score?: number;
}
