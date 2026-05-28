/**
 * Zod schemas for tool input validation.
 *
 * All schemas use `.strict()` so unknown fields are rejected — this catches
 * typos and stale tool calls early.
 */

import { z } from "zod";

/**
 * Tag constraints kept loose intentionally — tags are free-form, but we
 * normalize to lowercase + trim whitespace at the store layer.
 */
const TagSchema = z
  .string()
  .min(1)
  .max(50)
  .describe("Free-form tag, e.g. 'task-segmentation' or 'debugging'");

export const AddLessonSchema = z
  .object({
    title: z
      .string()
      .min(1)
      .max(200)
      .describe("Short human label, e.g. 'Batch related file reads'"),
    content: z
      .string()
      .min(1)
      .max(10_000)
      .describe(
        "The lesson itself in markdown. Explain what to do and why it matters."
      ),
    applies_when: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "One-line trigger describing when this lesson applies, e.g. 'starting a task that touches 3+ files'"
      ),
    tags: z
      .array(TagSchema)
      .max(20)
      .default([])
      .describe("Optional tags for filtering/grouping"),
  })
  .strict();

export const GetLessonSchema = z
  .object({
    id: z.string().min(1).describe("The lesson id, e.g. 'lsn_a1b2c3d4'"),
  })
  .strict();

export const ListLessonsSchema = z
  .object({
    tag: z
      .string()
      .min(1)
      .optional()
      .describe("Filter to lessons containing this tag"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20)
      .describe("Maximum lessons to return"),
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Number of lessons to skip for pagination"),
  })
  .strict();

export const SearchLessonsSchema = z
  .object({
    query: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "Search terms. Matched against title, content, applies_when, and tags using SQLite FTS5."
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(50)
      .default(10)
      .describe("Maximum results to return, ranked by relevance"),
  })
  .strict();

export const RelevantLessonsSchema = z
  .object({
    task_description: z
      .string()
      .min(1)
      .max(1_000)
      .describe(
        "Description of the task you're about to start. The tool will find lessons whose 'applies_when' or content match."
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .default(5)
      .describe("Maximum lessons to return"),
  })
  .strict();

// Raw shape kept separate so it can be handed to the MCP SDK's `inputSchema`,
// which expects a ZodRawShape. The `.refine()` below produces a ZodEffects,
// which has no `.shape`, so the cross-field check is enforced in the handler.
export const UpdateLessonShape = {
  id: z.string().min(1).describe("The lesson id to update"),
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).max(10_000).optional(),
  applies_when: z.string().min(1).max(500).optional(),
  tags: z
    .array(TagSchema)
    .max(20)
    .optional()
    .describe("If provided, REPLACES existing tags entirely"),
};

export const UpdateLessonSchema = z
  .object(UpdateLessonShape)
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.content !== undefined ||
      data.applies_when !== undefined ||
      data.tags !== undefined,
    { message: "Provide at least one field to update besides 'id'" }
  );

export const DeleteLessonSchema = z
  .object({
    id: z.string().min(1).describe("The lesson id to permanently delete"),
  })
  .strict();

export const RecordUsedSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .describe("The lesson id whose times_referenced counter should be incremented"),
  })
  .strict();
