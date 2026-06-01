/**
 * Zod schemas for tool input validation.
 *
 * All schemas use `.strict()` so unknown fields are rejected — this catches
 * typos and stale tool calls early. Enums for `kind` and `status` keep the
 * store's taxonomy honest so the backlog stays filterable and uncluttered.
 */

import { z } from "zod";

/** The five observation kinds. Keep in sync with ObservationKind in types.ts. */
export const KIND_VALUES = [
  "optimization",
  "expansion",
  "new_skill",
  "friction_bug",
  "other",
] as const;

/** The four lifecycle states. Keep in sync with ObservationStatus in types.ts. */
export const STATUS_VALUES = ["open", "planned", "done", "dismissed"] as const;

export const KindSchema = z
  .enum(KIND_VALUES)
  .describe(
    "optimization | expansion | new_skill | friction_bug | other — what kind of skill feedback this is"
  );

export const StatusSchema = z
  .enum(STATUS_VALUES)
  .describe("open | planned | done | dismissed — lifecycle state");

/**
 * Tag constraints kept loose intentionally — tags are free-form, but we
 * normalize to lowercase + trim whitespace at the store layer.
 */
const TagSchema = z
  .string()
  .min(1)
  .max(50)
  .describe("Free-form tag, e.g. 'planning' or 'token-cost'");

export const CaptureObservationSchema = z
  .object({
    skill_name: z
      .string()
      .min(1)
      .max(100)
      .describe(
        "The target skill, e.g. 'create-plan'. For a new_skill idea, the proposed name."
      ),
    kind: KindSchema,
    summary: z
      .string()
      .min(1)
      .max(200)
      .describe(
        "Short human label, e.g. 'create-plan re-reads files it already has in context'"
      ),
    detail: z
      .string()
      .min(1)
      .max(10_000)
      .describe(
        "The observation in markdown. Explain what could be better and why it matters."
      ),
    trigger: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "One-line context: what you were doing when this surfaced, e.g. 'used create-plan on a 12-file refactor'"
      ),
    tags: z
      .array(TagSchema)
      .max(20)
      .default([])
      .describe("Optional tags for filtering/grouping"),
  })
  .strict();

export const GetObservationSchema = z
  .object({
    id: z.string().min(1).describe("The observation id, e.g. 'obs_a1b2c3d4'"),
  })
  .strict();

export const ListObservationsSchema = z
  .object({
    skill_name: z
      .string()
      .min(1)
      .optional()
      .describe("Filter to observations about this skill"),
    kind: KindSchema.optional().describe("Filter to this kind"),
    status: StatusSchema.optional().describe("Filter to this lifecycle state"),
    tag: z
      .string()
      .min(1)
      .optional()
      .describe("Filter to observations containing this tag"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20)
      .describe("Maximum observations to return"),
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Number of observations to skip for pagination"),
  })
  .strict();

export const SearchObservationsSchema = z
  .object({
    query: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "Search terms. Matched against skill_name, summary, detail, trigger, and tags using SQLite FTS5."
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

export const RelevantObservationsSchema = z
  .object({
    skill_name: z
      .string()
      .min(1)
      .max(100)
      .describe("The skill you're about to use or improve, e.g. 'create-plan'"),
    include_resolved: z
      .boolean()
      .default(false)
      .describe("If true, also include done/dismissed observations"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .default(5)
      .describe("Maximum observations to return"),
  })
  .strict();

// Raw shape kept separate so it can be handed to the MCP SDK's `inputSchema`,
// which expects a ZodRawShape. The `.refine()` below produces a ZodEffects,
// which has no `.shape`, so the cross-field check is enforced in the handler.
export const UpdateObservationShape = {
  id: z.string().min(1).describe("The observation id to update"),
  skill_name: z.string().min(1).max(100).optional(),
  kind: KindSchema.optional(),
  summary: z.string().min(1).max(200).optional(),
  detail: z.string().min(1).max(10_000).optional(),
  trigger: z.string().min(1).max(500).optional(),
  tags: z
    .array(TagSchema)
    .max(20)
    .optional()
    .describe("If provided, REPLACES existing tags entirely"),
};

export const UpdateObservationSchema = z
  .object(UpdateObservationShape)
  .strict()
  .refine(
    (data) =>
      data.skill_name !== undefined ||
      data.kind !== undefined ||
      data.summary !== undefined ||
      data.detail !== undefined ||
      data.trigger !== undefined ||
      data.tags !== undefined,
    { message: "Provide at least one field to update besides 'id'" }
  );

export const SetStatusSchema = z
  .object({
    id: z.string().min(1).describe("The observation id whose status to change"),
    status: StatusSchema,
    note: z
      .string()
      .min(1)
      .max(500)
      .optional()
      .describe(
        "Optional one-line note appended to the observation as an audit trail, e.g. 'shipped in commit abc123'"
      ),
  })
  .strict();

export const DeleteObservationSchema = z
  .object({
    id: z.string().min(1).describe("The observation id to permanently delete"),
  })
  .strict();

export const RecordUsedSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .describe(
        "The observation id whose times_referenced counter should be incremented"
      ),
  })
  .strict();
