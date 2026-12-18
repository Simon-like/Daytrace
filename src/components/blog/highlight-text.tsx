import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type MatchRange = {
  start: number;
  end: number;
};

const MAX_HIGHLIGHT_TERMS = 16;

function normalizeTerms(terms: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const rawTerm of terms) {
    const term = rawTerm.trim().toLowerCase();
    if (!term || seen.has(term)) continue;
    seen.add(term);
    unique.push(term);
    if (unique.length >= MAX_HIGHLIGHT_TERMS) break;
  }

  return unique.sort((a, b) => b.length - a.length);
}

function findMatchRanges(text: string, terms: string[]): MatchRange[] {
  const normalizedTerms = normalizeTerms(terms);
  if (normalizedTerms.length === 0) return [];

  const lower = text.toLowerCase();
  const ranges: MatchRange[] = [];

  for (const term of normalizedTerms) {
    let cursor = 0;
    while (cursor < lower.length) {
      const idx = lower.indexOf(term, cursor);
      if (idx === -1) break;
      ranges.push({ start: idx, end: idx + term.length });
      cursor = idx + term.length;
    }
  }

  if (ranges.length === 0) return [];

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: MatchRange[] = [ranges[0]];
  for (let i = 1; i < ranges.length; i += 1) {
    const next = ranges[i];
    const current = merged[merged.length - 1];
    if (next.start <= current.end) {
      current.end = Math.max(current.end, next.end);
    } else {
      merged.push({ ...next });
    }
  }

  return merged;
}

export function HighlightText({
  text,
  terms,
  active = false,
}: {
  text: string;
  terms?: string[];
  active?: boolean;
}) {
  if (!text || !terms || terms.length === 0) {
    return <>{text}</>;
  }

  const ranges = findMatchRanges(text, terms);
  if (ranges.length === 0) {
    return <>{text}</>;
  }

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      nodes.push(text.slice(cursor, range.start));
    }
    nodes.push(
      <mark
        key={`${range.start}-${range.end}`}
        className={cn(
          "rounded bg-pop-yellow px-0.5 text-ink",
          active && "ring-1 ring-ink/25",
        )}
      >
        {text.slice(range.start, range.end)}
      </mark>,
    );
    cursor = range.end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return <>{nodes}</>;
}
