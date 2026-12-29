/** Max non-empty lines processed in one batch to protect mobile browsers from extreme pastes. */
export const MAX_LINES = 20000;

export interface NormalizedEntry {
  lineNumber: number;
  rawInput: string;
  cleaned: string;
  uppercased: string;
  wasNormalizedCase: boolean;
  wasTrimmedNoise: boolean;
}

export interface SplitInputResult {
  entries: NormalizedEntry[];
  truncated: boolean;
}

/**
 * Strips invisible copy-paste artifacts commonly introduced by PDFs, Excel,
 * WhatsApp, or emails (BOM, zero-width spaces, soft hyphens, NBSP) while
 * leaving real structural characters intact so errors like en-dashes or
 * internal spaces are still caught and explained.
 */
const INVISIBLE_CHARS_RE = /[\u200B-\u200D\uFEFF\u00AD\u2060]/g;

export function splitAndCleanInput(rawText: string): SplitInputResult {
  if (!rawText) {
    return { entries: [], truncated: false };
  }

  const lines = rawText.split(/\r\n|\r|\n/);
  const entries: NormalizedEntry[] = [];
  let truncated = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    // Convert NBSP to regular space before trimming
    const withoutInvisible = rawLine.replace(INVISIBLE_CHARS_RE, '').replace(/\u00A0/g, ' ');
    let trimmed = withoutInvisible.trim();

    if (!trimmed) continue;

    if (entries.length >= MAX_LINES) {
      truncated = true;
      break;
    }

    // Strip trailing list delimiters (comma/semicolon) and wrapping CSV quotes
    // in sequence so values like `"L17110MH1973PLC019786",` normalize cleanly.
    let wasTrimmedNoise = withoutInvisible !== rawLine || trimmed !== withoutInvisible;
    if (/[,;]+$/.test(trimmed)) {
      trimmed = trimmed.replace(/[,;]+$/, '').trim();
      wasTrimmedNoise = true;
    }

    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
    ) {
      trimmed = trimmed.slice(1, -1).trim();
      wasTrimmedNoise = true;
    }

    if (/[,;]+$/.test(trimmed)) {
      trimmed = trimmed.replace(/[,;]+$/, '').trim();
      wasTrimmedNoise = true;
    }

    if (!trimmed) continue;

    const uppercased = trimmed.toUpperCase();
    const wasNormalizedCase = trimmed !== uppercased;

    entries.push({
      lineNumber: i + 1,
      rawInput: rawLine.trim(),
      cleaned: trimmed,
      uppercased,
      wasNormalizedCase,
      wasTrimmedNoise,
    });
  }

  return { entries, truncated };
}
