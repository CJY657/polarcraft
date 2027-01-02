/**
 * Topic reference text
 * 议题引用文本
 *
 * Renders a plain-text field (description, discussion message) with `#123`
 * tokens turned into inline chips carrying the target's *current* title. The
 * text stays a plain string everywhere — the number is the stable key and the
 * server resolves titles per viewer, so a renamed topic updates by itself and
 * a private one never leaks its name.
 *
 * ponytail: a `#123` the viewer cannot resolve stays literal text. Rendering a
 * "议题不可用" placeholder instead would tell an outsider that topic #123 exists,
 * which is exactly what the access rules forbid.
 */

import { splitTopicReferences, type TopicReference } from "./topicReferences";
import { Link } from "react-router-dom";

interface TopicReferenceTextProps {
  text: string;
  references?: TopicReference[] | null;
}

export default function TopicReferenceText({ text, references }: TopicReferenceTextProps) {
  if (!references?.length) {
    return <>{text}</>;
  }

  const byNumber = new Map(references.map((reference) => [reference.number, reference]));

  return (
    <>
      {splitTopicReferences(text).map((segment, index) => {
        if (segment.type === "text") {
          return <span key={index}>{segment.value}</span>;
        }

        const reference = byNumber.get(segment.number);
        if (!reference) {
          return <span key={index}>{`#${segment.number}`}</span>;
        }

        return (
          <Link
            key={index}
            to={`/lab/projects/${reference.project_id}`}
            title={`#${reference.number} ${reference.name_zh}`}
            className="mx-0.5 inline-flex max-w-full items-baseline gap-1 rounded-md border border-[var(--research-ink)]/40 bg-[var(--research-ink)]/10 px-1.5 py-px align-baseline font-medium text-[var(--paper-foreground)] no-underline transition-colors hover:bg-[var(--research-ink)]/20"
          >
            <span className="truncate">{reference.name_zh}</span>
          </Link>
        );
      })}
    </>
  );
}
