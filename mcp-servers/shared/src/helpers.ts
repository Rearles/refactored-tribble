/**
 * Shared MCP server helpers for assist-memory, assist-project, and assist-skill.
 * Reduces code duplication across servers.
 */

/**
 * Format a plain-text response.
 */
export function textResult(text: string): {
  content: { type: "text"; text: string }[];
} {
  return { content: [{ type: "text", text }] };
}

/**
 * Format a JSON response with both text and structured content.
 */
export function jsonResult<T>(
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

/**
 * Format any entity (lesson, fact, observation) as markdown.
 * The entity must have these fields: title|summary, id, tags, updated_at, content|value|detail
 * Optional: score, applies_when|context|trigger, times_referenced|status|kind|skill_name
 */
export function formatMarkdown(entityIn: object, heading: string): string {
  // `object` (not `Record<string, unknown>`) at the boundary so callers can
  // pass real domain interfaces (Lesson, ProjectFact, Observation, ...)
  // directly — TS's structural typing requires an explicit index signature
  // to assign an interface to Record<string, unknown>, which none of those
  // types declare. Narrow once, here, rather than casting at every call site.
  const entity = entityIn as Record<string, unknown>;
  const tags = (entity.tags as string[])?.length > 0
    ? (entity.tags as string[]).join(", ")
    : "(none)";

  const score =
    "score" in entity && typeof entity.score === "number"
      ? `\n- score: ${entity.score.toFixed(3)} (lower is more relevant)`
      : "";

  const lines: string[] = [
    `### ${heading}`,
    `- id: \`${entity.id}\``,
  ];

  // Add context fields if present
  if (entity.applies_when) lines.push(`- applies_when: ${entity.applies_when}`);
  if (entity.context) lines.push(`- context: ${entity.context}`);
  if (entity.trigger) lines.push(`- trigger: ${entity.trigger}`);
  if (entity.skill_name) lines.push(`- skill: ${entity.skill_name}`);
  if (entity.kind) lines.push(`- kind: ${entity.kind}`);
  if (entity.status) lines.push(`- status: ${entity.status}`);

  lines.push(`- tags: ${tags}`);

  if (entity.times_referenced) {
    lines.push(`- times_referenced: ${entity.times_referenced}`);
  }

  lines.push(`- updated_at: ${entity.updated_at}${score}`);
  lines.push("");

  // Add main content field
  if (entity.content) lines.push(entity.content as string);
  else if (entity.value) lines.push(entity.value as string);
  else if (entity.detail) lines.push(entity.detail as string);

  return lines.join("\n");
}
