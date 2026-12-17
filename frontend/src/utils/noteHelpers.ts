import DOMPurify from "dompurify";

export const MAX_NOTE_TITLE_LENGTH = 120;
export const MAX_NOTES_PER_USER = 100;

const ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "b",
  "i",
  "strong",
  "em",
  "strike",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "br",
  "a",
];

const ALLOWED_ATTR = ["href", "name", "target", "rel"];
const BLOCK_SEPARATOR_SELECTOR =
  "p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, div, hr, br";

export const sanitizeNoteHtml = (dirtyHtml: string): string => {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  });
};

export const extractNotePreview = (html: string, maxLength = 140): string => {
  if (!html) return "";

  const sanitized = sanitizeNoteHtml(html);
  const parsed = new DOMParser().parseFromString(sanitized, "text/html");

  parsed.body.querySelectorAll(BLOCK_SEPARATOR_SELECTOR).forEach((element) => {
    element.after(parsed.createTextNode(" "));
  });

  const normalized = (parsed.body.textContent || "").replace(/\s+/g, " ").trim();

  if (!normalized) return "";
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
};

export const isNoteContentEmpty = (html: string): boolean => {
  return extractNotePreview(html).length === 0;
};

export const validateNoteTitle = (title: string): string | undefined => {
  const trimmed = title.trim();
  if (!trimmed) {
    return "Note title is required";
  }
  if (trimmed.length > MAX_NOTE_TITLE_LENGTH) {
    return `Note title cannot exceed ${MAX_NOTE_TITLE_LENGTH} characters`;
  }
  return undefined;
};

export const formatNoteDate = (isoDate: string): string => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};
