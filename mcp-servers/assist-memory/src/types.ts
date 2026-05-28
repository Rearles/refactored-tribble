/**
 * Core domain types for assist-memory.
 *
 * A `Lesson` is a reusable insight Claude has stored to help itself on
 * future tasks. The `applies_when` field is the trigger phrase used to
 * decide if a lesson is relevant — keep it crisp.
 */

export interface Lesson {
  id: string;
  title: string;
  content: string;
  applies_when: string;
  tags: string[];
  created_at: string; // ISO 8601 UTC
  updated_at: string; // ISO 8601 UTC
  times_referenced: number;
}

/** Shape used when creating a new lesson (id, timestamps, counters are generated). */
export interface NewLesson {
  title: string;
  content: string;
  applies_when: string;
  tags?: string[];
}

/** Partial update — any field present overwrites; tags fully replace if provided. */
export interface LessonUpdate {
  title?: string;
  content?: string;
  applies_when?: string;
  tags?: string[];
}

/** Result of a search/relevance query — includes the FTS rank score. */
export interface ScoredLesson extends Lesson {
  /** Lower is better (SQLite FTS5 bm25 score). Omitted for non-FTS queries. */
  score?: number;
}
