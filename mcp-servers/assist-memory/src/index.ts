#!/usr/bin/env node
/**
 * assist-memory MCP server.
 *
 * Exposes eight tools that let Claude store, retrieve, and curate
 * reusable lessons. Backed by SQLite via the LessonStore class.
 *
 * Transport: stdio (this is a local server).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  AddLessonSchema,
  DeleteLessonSchema,
  GetLessonSchema,
  ListLessonsSchema,
  RecordUsedSchema,
  RelevantLessonsSchema,
  SearchLessonsSchema,
  UpdateLessonSchema,
  UpdateLessonShape,
} from "./schemas.js";
import { LessonStore } from "./store.js";
import type { Lesson, ScoredLesson } from "./types.js";

const store = new LessonStore();

const server = new McpServer({
  name: "assist-memory-mcp-server",
  version: "0.1.0",
});

// --- Helpers ----------------------------------------------------------------

function textResult(text: string): {
  content: { type: "text"; text: string }[];
} {
  return { content: [{ type: "text", text }] };
}

function jsonResult<T>(
  data: T
): {
  content: { type: "text"; text: string }[];
  structuredContent: { data: T };
} {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: { data },
  };
}

function formatLessonMarkdown(lesson: Lesson | ScoredLesson): string {
  const tags = lesson.tags.length > 0 ? lesson.tags.join(", ") : "(none)";
  const score =
    "score" in lesson && typeof lesson.score === "number"
      ? `\n- score: ${lesson.score.toFixed(3)} (lower is more relevant)`
      : "";
  return [
    `### ${lesson.title}`,
    `- id: \`${lesson.id}\``,
    `- applies_when: ${lesson.applies_when}`,
    `- tags: ${tags}`,
    `- times_referenced: ${lesson.times_referenced}`,
    `- updated_at: ${lesson.updated_at}${score}`,
    "",
    lesson.content,
  ].join("\n");
}

// --- Tool: memory_add_lesson ------------------------------------------------

server.registerTool(
  "memory_add_lesson",
  {
    title: "Add Lesson",
    description: `Store a new reusable lesson in assist-memory.

Use this when you've learned something during a task that would help on future similar tasks — a pattern, a gotcha, a workflow that worked well, etc.

Args:
  - title (string): Short human label (1-200 chars)
  - content (string): The lesson itself in markdown (1-10000 chars). Explain what to do and why.
  - applies_when (string): One-line trigger describing when this lesson applies (1-500 chars). This is the most important field for retrieval — make it specific and searchable.
  - tags (string[]): Optional free-form tags (max 20, each 1-50 chars). Lowercased automatically.

Returns:
  The created lesson as JSON, including the generated id and timestamps.

Example trigger: "I just figured out that batching 3 related file reads into one tool call cuts task time in half. I should remember this."`,
    inputSchema: AddLessonSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    const lesson = await store.add(input);
    return jsonResult(lesson);
  }
);

// --- Tool: memory_get_lesson ------------------------------------------------

server.registerTool(
  "memory_get_lesson",
  {
    title: "Get Lesson",
    description: `Fetch a single lesson by id.

Args:
  - id (string): The lesson id, e.g. 'lsn_a1b2c3d4e5f6'

Returns:
  The lesson as JSON, or an error message if not found.`,
    inputSchema: GetLessonSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ id }) => {
    const lesson = await store.get(id);
    if (!lesson) {
      return textResult(`No lesson found with id '${id}'.`);
    }
    return jsonResult(lesson);
  }
);

// --- Tool: memory_list_lessons ----------------------------------------------

server.registerTool(
  "memory_list_lessons",
  {
    title: "List Lessons",
    description: `List lessons, newest first, with optional tag filter and pagination.

Args:
  - tag (string, optional): If set, only return lessons containing this tag
  - limit (number, default 20, 1-100): Max results to return
  - offset (number, default 0): Number of results to skip

Returns:
  JSON with { total, count, offset, lessons: [...], has_more, next_offset? }`,
    inputSchema: ListLessonsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ tag, limit, offset }) => {
    const lessons = await store.list({ tag, limit, offset });
    const total = await store.count({ tag });
    const hasMore = total > offset + lessons.length;
    return jsonResult({
      total,
      count: lessons.length,
      offset,
      lessons,
      has_more: hasMore,
      ...(hasMore ? { next_offset: offset + lessons.length } : {}),
    });
  }
);

// --- Tool: memory_search_lessons --------------------------------------------

server.registerTool(
  "memory_search_lessons",
  {
    title: "Search Lessons",
    description: `Full-text search across all lesson fields (title, content, applies_when, tags) using SQLite FTS5 with bm25 ranking.

Args:
  - query (string): Search terms. Natural language works fine — tokens are OR'd.
  - limit (number, default 10, 1-50): Max results

Returns:
  JSON array of lessons ordered by relevance. Each lesson includes a 'score' field (lower = more relevant).

Use this when you're looking for lessons on a specific topic. For "what lessons apply to this task I'm starting", prefer memory_relevant_lessons.`,
    inputSchema: SearchLessonsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ query, limit }) => {
    const results = await store.search(query, limit);
    return jsonResult({ query, count: results.length, lessons: results });
  }
);

// --- Tool: memory_relevant_lessons ------------------------------------------

server.registerTool(
  "memory_relevant_lessons",
  {
    title: "Find Relevant Lessons",
    description: `Find lessons relevant to a task you're about to start. Designed to be called at the START of non-trivial tasks.

Args:
  - task_description (string): What you're about to do. E.g. "refactor the auth module to use dependency injection" or "debug a flaky integration test".
  - limit (number, default 5, 1-20): Max lessons to return

Returns:
  Markdown-formatted list of matching lessons, ordered by relevance. Each includes id, title, applies_when, tags, and content.

After applying a lesson, call memory_record_used with its id so we can track which lessons are actually paying rent.`,
    inputSchema: RelevantLessonsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ task_description, limit }) => {
    const results = await store.relevant(task_description, limit);
    if (results.length === 0) {
      return textResult(
        `No lessons found matching task: "${task_description}".\n\nIf you learn something useful during this task, consider saving it with memory_add_lesson.`
      );
    }
    const md = [
      `Found ${results.length} relevant lesson(s) for: "${task_description}"`,
      "",
      ...results.map(formatLessonMarkdown),
    ].join("\n\n");
    return textResult(md);
  }
);

// --- Tool: memory_update_lesson ---------------------------------------------

server.registerTool(
  "memory_update_lesson",
  {
    title: "Update Lesson",
    description: `Update an existing lesson. Any field you provide overwrites the old value. Tags REPLACE the existing tag list entirely if provided.

Args:
  - id (string): The lesson id to update
  - title, content, applies_when (string, optional): Fields to overwrite
  - tags (string[], optional): If provided, replaces all existing tags

At least one field besides 'id' must be provided.

Returns:
  The updated lesson as JSON, or an error if not found.`,
    inputSchema: UpdateLessonShape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    // The SDK validates against the raw shape, which can't carry the
    // cross-field "at least one field" rule. Re-validate with the full
    // schema so that refinement is still enforced.
    const parsed = UpdateLessonSchema.safeParse(input);
    if (!parsed.success) {
      return textResult(parsed.error.issues[0]?.message ?? "Invalid update.");
    }
    const { id, ...patch } = parsed.data;
    const updated = await store.update(id, patch);
    if (!updated) {
      return textResult(`No lesson found with id '${id}'.`);
    }
    return jsonResult(updated);
  }
);

// --- Tool: memory_delete_lesson ---------------------------------------------

server.registerTool(
  "memory_delete_lesson",
  {
    title: "Delete Lesson",
    description: `Permanently delete a lesson by id. This cannot be undone.

Args:
  - id (string): The lesson id to delete

Returns:
  Confirmation message. Returns an error if the lesson didn't exist.`,
    inputSchema: DeleteLessonSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ id }) => {
    const deleted = await store.delete(id);
    if (!deleted) {
      return textResult(`No lesson found with id '${id}'.`);
    }
    return textResult(`Deleted lesson '${id}'.`);
  }
);

// --- Tool: memory_record_used -----------------------------------------------

server.registerTool(
  "memory_record_used",
  {
    title: "Record Lesson Used",
    description: `Increment the times_referenced counter on a lesson. Call this after you've actually applied a lesson to a task — it's how we measure which lessons are paying rent.

Args:
  - id (string): The lesson id that you used

Returns:
  The new times_referenced count, or an error if the lesson doesn't exist.`,
    inputSchema: RecordUsedSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async ({ id }) => {
    const newCount = await store.recordUsed(id);
    if (newCount === null) {
      return textResult(`No lesson found with id '${id}'.`);
    }
    return textResult(
      `Recorded use of '${id}'. times_referenced is now ${newCount}.`
    );
  }
);

// --- Startup ----------------------------------------------------------------

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Note: console.error goes to stderr, which is fine for stdio MCP servers
  // (stdout is reserved for the JSON-RPC protocol).
  console.error("assist-memory MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal server error:", error);
  store.close();
  process.exit(1);
});
