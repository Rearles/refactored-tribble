#!/usr/bin/env node
/**
 * assist-project MCP server.
 *
 * Exposes seven tools that let Claude store, retrieve, and curate
 * project-specific facts — naming conventions, schema decisions, API
 * constraints, architectural notes, etc. Backed by SQLite via FactStore.
 *
 * Facts are automatically scoped to the current project (derived from
 * basename(process.cwd()) at startup), so one global DB serves multiple
 * repos without collision.
 *
 * Transport: stdio (this is a local server).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  AddFactSchema,
  DeleteFactSchema,
  GetFactSchema,
  ListFactsSchema,
  RelevantFactsSchema,
  SearchFactsSchema,
  UpdateFactSchema,
  UpdateFactShape,
} from "./schemas.js";
import { FactStore } from "./store.js";
import type { ProjectFact, ScoredProjectFact } from "./types.js";

const store = new FactStore();

const server = new McpServer({
  name: "assist-project-mcp-server",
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

function formatFactMarkdown(fact: ProjectFact | ScoredProjectFact): string {
  const tags = fact.tags.length > 0 ? fact.tags.join(", ") : "(none)";
  const score =
    "score" in fact && typeof fact.score === "number"
      ? `\n- score: ${fact.score.toFixed(3)} (lower is more relevant)`
      : "";
  return [
    `### [${fact.scope}] ${fact.key}`,
    `- id: \`${fact.id}\``,
    `- context: ${fact.context}`,
    `- tags: ${tags}`,
    `- updated_at: ${fact.updated_at}${score}`,
    "",
    fact.value,
  ].join("\n");
}

// --- Tool: project_add_fact -------------------------------------------------

server.registerTool(
  "project_add_fact",
  {
    title: "Add Project Fact",
    description: `Store a new project-specific fact.

Facts are scoped to the current project automatically. Use for codebase knowledge that persists across sessions: naming conventions, schema decisions, API quirks, forbidden patterns, architectural constraints.

Args:
  - scope (string): Broad area, e.g. "database", "api", "conventions", "architecture"
  - key (string): Short label, e.g. "user_table_pk", "forbidden_import"
  - value (string): The fact itself — be specific and actionable
  - context (string): When does this matter? Drives retrieval — make it a specific trigger phrase.
  - tags (string[]): Optional free-form tags

Returns:
  The created fact as JSON, including the generated id and timestamps.`,
    inputSchema: AddFactSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    const fact = await store.add(input);
    return jsonResult(fact);
  }
);

// --- Tool: project_get_fact -------------------------------------------------

server.registerTool(
  "project_get_fact",
  {
    title: "Get Project Fact",
    description: `Fetch a single project fact by id.

Args:
  - id (string): The fact id, e.g. 'fct_a1b2c3d4e5f6'

Returns:
  The fact as JSON, or an error if not found.`,
    inputSchema: GetFactSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ id }) => {
    const fact = await store.get(id);
    if (!fact) {
      return textResult(`No fact found with id '${id}'.`);
    }
    return jsonResult(fact);
  }
);

// --- Tool: project_list_facts -----------------------------------------------

server.registerTool(
  "project_list_facts",
  {
    title: "List Project Facts",
    description: `List project facts, newest first, with optional scope/tag filter and pagination.

Args:
  - scope (string, optional): If set, only return facts in this scope
  - tag (string, optional): If set, only return facts containing this tag
  - limit (number, default 20, 1-100): Max results to return
  - offset (number, default 0): Number of results to skip

Returns:
  JSON with { total, count, offset, facts: [...], has_more, next_offset? }`,
    inputSchema: ListFactsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ scope, tag, limit, offset }) => {
    const facts = await store.list({ scope, tag, limit, offset });
    const total = await store.count({ scope, tag });
    const hasMore = total > offset + facts.length;
    return jsonResult({
      total,
      count: facts.length,
      offset,
      facts,
      has_more: hasMore,
      ...(hasMore ? { next_offset: offset + facts.length } : {}),
    });
  }
);

// --- Tool: project_search_facts ---------------------------------------------

server.registerTool(
  "project_search_facts",
  {
    title: "Search Project Facts",
    description: `Full-text search across all fact fields (scope, key, value, context, tags) using SQLite FTS5 with bm25 ranking. Results scoped to the current project.

Args:
  - query (string): Search terms. Natural language works fine — tokens are OR'd.
  - limit (number, default 10, 1-50): Max results

Returns:
  JSON array of facts ordered by relevance. Each includes a 'score' field (lower = more relevant).

For "what facts apply to what I'm about to do", prefer project_relevant_facts.`,
    inputSchema: SearchFactsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ query, limit }) => {
    const results = await store.search(query, limit);
    return jsonResult({ query, count: results.length, facts: results });
  }
);

// --- Tool: project_relevant_facts -------------------------------------------

server.registerTool(
  "project_relevant_facts",
  {
    title: "Find Relevant Project Facts",
    description: `Find project facts relevant to a task context. Designed to be called at the START of work in an unfamiliar area of the codebase.

Args:
  - context (string): What you're about to do or the area you're working in. E.g. "adding a new user authentication endpoint" or "modifying the payments database schema".
  - limit (number, default 5, 1-20): Max facts to return

Returns:
  Markdown-formatted list of matching facts, ordered by relevance.

After reading a fact that shaped a decision, consider calling project_add_fact or project_update_fact to keep the store current.`,
    inputSchema: RelevantFactsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ context, limit }) => {
    const results = await store.relevant(context, limit);
    if (results.length === 0) {
      return textResult(
        `No facts found for context: "${context}".\n\nIf you learn something project-specific during this task, consider saving it with project_add_fact.`
      );
    }
    const md = [
      `Found ${results.length} relevant fact(s) for: "${context}"`,
      "",
      ...results.map(formatFactMarkdown),
    ].join("\n\n");
    return textResult(md);
  }
);

// --- Tool: project_update_fact ----------------------------------------------

server.registerTool(
  "project_update_fact",
  {
    title: "Update Project Fact",
    description: `Update an existing project fact. Any field you provide overwrites the old value. Tags REPLACE the existing tag list entirely if provided.

Args:
  - id (string): The fact id to update
  - scope, key, value, context (string, optional): Fields to overwrite
  - tags (string[], optional): If provided, replaces all existing tags

At least one field besides 'id' must be provided.

Returns:
  The updated fact as JSON, or an error if not found.`,
    inputSchema: UpdateFactShape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    const parsed = UpdateFactSchema.safeParse(input);
    if (!parsed.success) {
      return textResult(parsed.error.issues[0]?.message ?? "Invalid update.");
    }
    const { id, ...patch } = parsed.data;
    const updated = await store.update(id, patch);
    if (!updated) {
      return textResult(`No fact found with id '${id}'.`);
    }
    return jsonResult(updated);
  }
);

// --- Tool: project_delete_fact ----------------------------------------------

server.registerTool(
  "project_delete_fact",
  {
    title: "Delete Project Fact",
    description: `Permanently delete a project fact by id. This cannot be undone.

Args:
  - id (string): The fact id to delete

Returns:
  Confirmation message, or an error if the fact didn't exist.`,
    inputSchema: DeleteFactSchema.shape,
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
      return textResult(`No fact found with id '${id}'.`);
    }
    return textResult(`Deleted fact '${id}'.`);
  }
);

// --- Startup ----------------------------------------------------------------

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("assist-project MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal server error:", error);
  store.close();
  process.exit(1);
});
