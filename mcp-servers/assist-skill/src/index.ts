#!/usr/bin/env node
/**
 * assist-skill MCP server.
 *
 * Exposes nine tools that let Claude capture, retrieve, and curate
 * observations about the skills in this repo — ways to optimize or expand an
 * existing skill, ideas for new skills, and points of friction. Backed by
 * SQLite via the ObservationStore class.
 *
 * Companion to assist-memory: where assist-memory remembers *how to do work*,
 * assist-skill remembers *how to improve the tools that do the work*.
 *
 * Transport: stdio (this is a local server).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  CaptureObservationSchema,
  DeleteObservationSchema,
  GetObservationSchema,
  ListObservationsSchema,
  RecordUsedSchema,
  RelevantObservationsSchema,
  SearchObservationsSchema,
  SetStatusSchema,
  UpdateObservationSchema,
  UpdateObservationShape,
} from "./schemas.js";
import { ObservationStore } from "./store.js";
import type { Observation, ScoredObservation } from "./types.js";

const store = new ObservationStore();

const server = new McpServer({
  name: "assist-skill-mcp-server",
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

function formatObservationMarkdown(
  obs: Observation | ScoredObservation
): string {
  const tags = obs.tags.length > 0 ? obs.tags.join(", ") : "(none)";
  const score =
    "score" in obs && typeof obs.score === "number"
      ? `\n- score: ${obs.score.toFixed(3)} (lower is more relevant)`
      : "";
  return [
    `### [${obs.kind}] ${obs.summary}`,
    `- id: \`${obs.id}\``,
    `- skill: ${obs.skill_name}`,
    `- status: ${obs.status}`,
    `- trigger: ${obs.trigger}`,
    `- tags: ${tags}`,
    `- times_referenced: ${obs.times_referenced}`,
    `- updated_at: ${obs.updated_at}${score}`,
    "",
    obs.detail,
  ].join("\n");
}

// --- Tool: skill_capture_observation ----------------------------------------

server.registerTool(
  "skill_capture_observation",
  {
    title: "Capture Skill Observation",
    description: `Capture an observation about a skill in this repo — a way it could be improved, expanded, or replaced.

Use this when, while using a skill, you notice something worth acting on later: a step that's slow or redundant, a case the skill doesn't cover, an idea for a brand-new skill, or a point of friction. Capture is durable backlog — apply a quality bar (reusable, specific, actionable) so the store stays sharp.

Args:
  - skill_name (string): The target skill, e.g. 'create-plan'. For a new_skill idea, the proposed name.
  - kind (enum): optimization | expansion | new_skill | friction_bug | other
  - summary (string): Short label (1-200 chars).
  - detail (string): The observation in markdown (1-10000 chars). What could be better and why.
  - trigger (string): One-line context — what you were doing when this surfaced (1-500 chars).
  - tags (string[]): Optional free-form tags (max 20). Lowercased automatically.

New observations start with status 'open'.

Returns:
  The created observation as JSON, including the generated id and timestamps.

Example trigger: "I just ran create-plan and it re-read three files that were already in context — that's wasted tokens. Worth an optimization note."`,
    inputSchema: CaptureObservationSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    const obs = await store.add(input);
    return jsonResult(obs);
  }
);

// --- Tool: skill_get_observation --------------------------------------------

server.registerTool(
  "skill_get_observation",
  {
    title: "Get Skill Observation",
    description: `Fetch a single observation by id.

Args:
  - id (string): The observation id, e.g. 'obs_a1b2c3d4e5f6'

Returns:
  The observation as JSON, or an error message if not found.`,
    inputSchema: GetObservationSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ id }) => {
    const obs = await store.get(id);
    if (!obs) {
      return textResult(`No observation found with id '${id}'.`);
    }
    return jsonResult(obs);
  }
);

// --- Tool: skill_list_observations ------------------------------------------

server.registerTool(
  "skill_list_observations",
  {
    title: "List Skill Observations",
    description: `List observations, newest first, with optional filters and pagination. Filters compose (AND).

Args:
  - skill_name (string, optional): Only observations about this skill
  - kind (enum, optional): optimization | expansion | new_skill | friction_bug | other
  - status (enum, optional): open | planned | done | dismissed
  - tag (string, optional): Only observations containing this tag
  - limit (number, default 20, 1-100): Max results
  - offset (number, default 0): Number of results to skip

Tip: filter status='open' for the live backlog of unaddressed ideas.

Returns:
  JSON with { total, count, offset, observations: [...], has_more, next_offset? }`,
    inputSchema: ListObservationsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ skill_name, kind, status, tag, limit, offset }) => {
    const filter = { skill_name, kind, status, tag };
    const observations = await store.list({ ...filter, limit, offset });
    const total = await store.count(filter);
    const hasMore = total > offset + observations.length;
    return jsonResult({
      total,
      count: observations.length,
      offset,
      observations,
      has_more: hasMore,
      ...(hasMore ? { next_offset: offset + observations.length } : {}),
    });
  }
);

// --- Tool: skill_search_observations ----------------------------------------

server.registerTool(
  "skill_search_observations",
  {
    title: "Search Skill Observations",
    description: `Full-text search across all observation fields (skill_name, summary, detail, trigger, tags) using SQLite FTS5 with bm25 ranking.

Args:
  - query (string): Search terms. Natural language works fine — tokens are OR'd.
  - limit (number, default 10, 1-50): Max results

Returns:
  JSON array of observations ordered by relevance. Each includes a 'score' field (lower = more relevant).

Use this to find observations on a topic across all skills. To pull up the backlog for one specific skill, prefer skill_relevant_observations.`,
    inputSchema: SearchObservationsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ query, limit }) => {
    const results = await store.search(query, limit);
    return jsonResult({ query, count: results.length, observations: results });
  }
);

// --- Tool: skill_relevant_observations --------------------------------------

server.registerTool(
  "skill_relevant_observations",
  {
    title: "Find Relevant Skill Observations",
    description: `Pull up the live backlog of observations for a skill you're about to use or improve. Designed to be called BEFORE working with a skill — so prior friction and ideas inform what you do.

Args:
  - skill_name (string): The skill, e.g. 'create-plan'
  - include_resolved (boolean, default false): If true, also include done/dismissed observations
  - limit (number, default 5, 1-20): Max observations to return

By default returns only open + planned observations (open first), so you get an actionable shortlist rather than history.

Returns:
  Markdown-formatted list of matching observations.

After an observation informs a change, call skill_record_used with its id, and skill_set_status to move it to 'done'.`,
    inputSchema: RelevantObservationsSchema.shape,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ skill_name, include_resolved, limit }) => {
    const results = await store.relevant(skill_name, {
      includeResolved: include_resolved,
      limit,
    });
    if (results.length === 0) {
      return textResult(
        `No ${include_resolved ? "" : "open "}observations found for skill "${skill_name}".\n\nIf you notice something worth improving while using it, capture it with skill_capture_observation.`
      );
    }
    const md = [
      `Found ${results.length} observation(s) for skill "${skill_name}"`,
      "",
      ...results.map(formatObservationMarkdown),
    ].join("\n\n");
    return textResult(md);
  }
);

// --- Tool: skill_update_observation -----------------------------------------

server.registerTool(
  "skill_update_observation",
  {
    title: "Update Skill Observation",
    description: `Update an existing observation's content. Any field you provide overwrites the old value. Tags REPLACE the existing tag list entirely if provided.

To change lifecycle state (open/planned/done/dismissed), use skill_set_status instead.

Args:
  - id (string): The observation id to update
  - skill_name, kind, summary, detail, trigger (optional): Fields to overwrite
  - tags (string[], optional): If provided, replaces all existing tags

At least one field besides 'id' must be provided.

Returns:
  The updated observation as JSON, or an error if not found.`,
    inputSchema: UpdateObservationShape,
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
    const parsed = UpdateObservationSchema.safeParse(input);
    if (!parsed.success) {
      return textResult(parsed.error.issues[0]?.message ?? "Invalid update.");
    }
    const { id, ...patch } = parsed.data;
    const updated = await store.update(id, patch);
    if (!updated) {
      return textResult(`No observation found with id '${id}'.`);
    }
    return jsonResult(updated);
  }
);

// --- Tool: skill_set_status -------------------------------------------------

server.registerTool(
  "skill_set_status",
  {
    title: "Set Observation Status",
    description: `Move an observation through its lifecycle. This is how the backlog stays uncluttered — resolve or dismiss observations so the 'open' list only holds live ideas.

Args:
  - id (string): The observation id
  - status (enum): open | planned | done | dismissed
      • open      — captured, not yet acted on
      • planned   — accepted; a change is intended
      • done      — addressed (the skill was changed / created)
      • dismissed — considered and consciously set aside
  - note (string, optional): One-line note appended to the observation as an audit trail, e.g. 'shipped in commit abc123' or 'duplicate of obs_...'

Returns:
  The updated observation as JSON, or an error if not found.`,
    inputSchema: SetStatusSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async ({ id, status, note }) => {
    const updated = await store.setStatus(id, status, note);
    if (!updated) {
      return textResult(`No observation found with id '${id}'.`);
    }
    return jsonResult(updated);
  }
);

// --- Tool: skill_record_used ------------------------------------------------

server.registerTool(
  "skill_record_used",
  {
    title: "Record Observation Used",
    description: `Increment the times_referenced counter on an observation. Call this after an observation has actually informed a change to a skill — it's how we measure which observations are paying rent.

Args:
  - id (string): The observation id that you used

Returns:
  The new times_referenced count, or an error if the observation doesn't exist.`,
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
      return textResult(`No observation found with id '${id}'.`);
    }
    return textResult(
      `Recorded use of '${id}'. times_referenced is now ${newCount}.`
    );
  }
);

// --- Tool: skill_delete_observation -----------------------------------------

server.registerTool(
  "skill_delete_observation",
  {
    title: "Delete Skill Observation",
    description: `Permanently delete an observation by id. This cannot be undone.

Prefer skill_set_status with 'dismissed' to set something aside while keeping the record. Use delete only for true junk (test entries, accidental captures).

Args:
  - id (string): The observation id to delete

Returns:
  Confirmation message. Returns an error if the observation didn't exist.`,
    inputSchema: DeleteObservationSchema.shape,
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
      return textResult(`No observation found with id '${id}'.`);
    }
    return textResult(`Deleted observation '${id}'.`);
  }
);

// --- Startup ----------------------------------------------------------------

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Note: console.error goes to stderr, which is fine for stdio MCP servers
  // (stdout is reserved for the JSON-RPC protocol).
  console.error("assist-skill MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal server error:", error);
  store.close();
  process.exit(1);
});
