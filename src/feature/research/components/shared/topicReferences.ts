/** A reference target the current viewer is allowed to see. */
export interface TopicReference {
  number: number;
  project_id: string;
  name_zh: string;
  name_en?: string | null;
}

type Segment =
  | { type: "text"; value: string }
  | { type: "reference"; number: number };

// ponytail: no lookbehind — Safari < 16.4 throws at parse time on `(?<!…)`.
const REFERENCE_PATTERN = /#(\d{1,9})(?![\w#])/g;

/** `#` must not continue a word (`abc#1`) or a run of hashes (markdown `## 1`). */
function startsReference(text: string, index: number): boolean {
  if (index === 0) return true;
  return !/[\w#]/.test(text[index - 1]);
}

export function splitTopicReferences(text: string): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(REFERENCE_PATTERN)) {
    const start = match.index ?? 0;
    if (!startsReference(text, start)) continue;

    if (start > cursor) {
      segments.push({ type: "text", value: text.slice(cursor, start) });
    }
    segments.push({ type: "reference", number: Number(match[1]) });
    cursor = start + match[0].length;
  }

  if (cursor < text.length) {
    segments.push({ type: "text", value: text.slice(cursor) });
  }
  return segments;
}
