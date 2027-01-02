import { splitTopicReferences, type TopicReference } from "./topicReferences";

const MAX_QUERY_LENGTH = 40;
const CHIP_ATTR = "data-issue";
const CHIP_CLASS =
  "mx-0.5 inline-flex max-w-full items-baseline rounded-md border border-[var(--research-ink)]/40 bg-[var(--research-ink)]/15 px-1.5 py-px align-baseline font-medium text-[var(--paper-foreground)] select-none";

/**
 * Find the `@query` run the caret sits in, or null when the caret is not in one.
 * An `@` that continues a word (`user@example.com`) is never a trigger.
 */
export function readMentionQuery(value: string, caret: number): { start: number; query: string } | null {
  const start = value.lastIndexOf("@", caret - 1);
  if (start === -1) return null;

  const before = start > 0 ? value[start - 1] : "";
  if (before && /[\w@.]/.test(before)) return null;

  const query = value.slice(start + 1, caret);
  if (query.length > MAX_QUERY_LENGTH || /[\s@#]/.test(query)) return null;

  return { start, query };
}

export function isChip(node: Node | null | undefined): boolean {
  return node instanceof HTMLElement && node.hasAttribute(CHIP_ATTR);
}

export function createChip(number: number, name: string): HTMLElement {
  const chip = document.createElement("span");
  chip.setAttribute(CHIP_ATTR, String(number));
  chip.contentEditable = "false";
  chip.className = CHIP_CLASS;
  chip.title = `#${number}`;
  chip.textContent = name;
  return chip;
}

/** Editor DOM → stored string. Chips become `#N`; `<br>` becomes `\n`. */
export function serializeEditor(root: Node): string {
  let out = "";
  const children = Array.from(root.childNodes);
  children.forEach((node, index) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent ?? "";
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (isChip(node)) {
      out += `#${node.getAttribute(CHIP_ATTR)}`;
      return;
    }
    if (node.tagName === "BR") {
      // ponytail: a trailing <br> is the browser's caret placeholder, not a newline.
      if (index < children.length - 1) out += "\n";
      return;
    }
    if (node.tagName === "DIV" || node.tagName === "P") {
      if (out.length > 0 && !out.endsWith("\n")) out += "\n";
    }
    out += serializeEditor(node);
  });
  return out;
}

/** Stored string → editor DOM. `#N` becomes a chip when its name is known. */
export function hydrateEditor(
  root: HTMLElement,
  value: string,
  references?: TopicReference[] | null
): void {
  const byNumber = new Map((references ?? []).map((reference) => [reference.number, reference]));
  root.replaceChildren();

  for (const segment of splitTopicReferences(value)) {
    if (segment.type === "reference" && byNumber.has(segment.number)) {
      root.appendChild(createChip(segment.number, byNumber.get(segment.number)!.name_zh));
      continue;
    }
    const text = segment.type === "text" ? segment.value : `#${segment.number}`;
    text.split("\n").forEach((line, index) => {
      if (index > 0) root.appendChild(document.createElement("br"));
      if (line) root.appendChild(document.createTextNode(line));
    });
  }
  if (value.endsWith("\n")) root.appendChild(document.createElement("br"));
}

export function placeCaret(node: Node, offset: number) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function insertText(text: string) {
  // ponytail: execCommand is deprecated but is the only way to keep native undo.
  if (typeof document.execCommand === "function" && document.execCommand("insertText", false, text)) return;
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const node = document.createTextNode(text);
  range.insertNode(node);
  placeCaret(node, text.length);
}
