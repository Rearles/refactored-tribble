/**
 * Zod schemas for tool input validation.
 *
 * All schemas use `.strict()` so unknown fields are rejected — catches
 * typos and stale tool calls early. Mirrors the assist-memory schema style.
 */

import { z } from "zod";

const TagSchema = z
  .string()
  .min(1)
  .max(50)
  .describe("Free-form tag, e.g. 'auth' or 'schema'");

export const AddFactSchema = z
  .object({
    scope: z
      .string()
      .min(1)
      .max(100)
      .describe(
        "Broad area this fact belongs to, e.g. 'database', 'api', 'conventions'"
      ),
    key: z
      .string()
      .min(1)
      .max(200)
      .describe(
        "Short label identifying the fact, e.g. 'user_table_pk', 'forbidden_import'"
      ),
    value: z
      .string()
      .min(1)
      .max(10_000)
      .describe("The fact itself — be specific and actionable"),
    context: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "When does this fact matter? This field drives retrieval — make it a specific trigger phrase."
      ),
    tags: z
      .array(TagSchema)
      .max(20)
      .default([])
      .describe("Optional free-form tags"),
  })
  .strict();

export const GetFactSchema = z
  .object({
    id: z.string().min(1).describe("The fact id, e.g. 'fct_a1b2c3d4e5f6'"),
  })
  .strict();

export const ListFactsSchema = z
  .object({
    scope: z
      .string()
      .min(1)
      .optional()
      .describe("Filter to facts in this scope"),
    tag: z
      .string()
      .min(1)
      .optional()
      .describe("Filter to facts containing this tag"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20)
      .describe("Maximum facts to return"),
    offset: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Number of facts to skip for pagination"),
  })
  .strict();

export const SearchFactsSchema = z
  .object({
    query: z
      .string()
      .min(1)
      .max(500)
      .describe(
        "Search terms matched against scope, key, value, context, and tags using SQLite FTS5"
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

export const RelevantFactsSchema = z
  .object({
    context: z
      .string()
      .min(1)
      .max(1_000)
      .describe(
        "Description of what you're about to do or the area you're working in. The tool will find facts whose context or value match."
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .default(5)
      .describe("Maximum facts to return"),
  })
  .strict();

export const UpdateFactShape = {
  id: z.string().min(1).describe("The fact id to update"),
  scope: z.string().min(1).max(100).optional(),
  key: z.string().min(1).max(200).optional(),
  value: z.string().min(1).max(10_000).optional(),
  context: z.string().min(1).max(500).optional(),
  tags: z
    .array(TagSchema)
    .max(20)
    .optional()
    .describe("If provided, REPLACES existing tags entirely"),
};

export const UpdateFactSchema = z
  .object(UpdateFactShape)
  .strict()
  .refine(
    (data) =>
      data.scope !== undefined ||
      data.key !== undefined ||
      data.value !== undefined ||
      data.context !== undefined ||
      data.tags !== undefined,
    { message: "Provide at least one field to update besides 'id'" }
  );

export const DeleteFactSchema = z
  .object({
    id: z.string().min(1).describe("The fact id to permanently delete"),
  })
  .strict();
