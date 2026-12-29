import { COMPANY_TYPES, COMPANY_TYPE_SUGGESTIONS } from '../data/companyTypes';
import { lookupNicCode } from '../data/nicDivisions';
import { STATE_CODES } from '../data/stateCodes';
import type {
  AnatomySegment,
  Diagnostic,
  ParsedIdentifier,
  ParseSummary,
  ValidationStatus,
} from '../types';
import { splitAndCleanInput } from './normalize';

const CIN_LENGTH = 21;
const LLPIN_STRICT_RE = /^[A-Z]{3}-[0-9]{4}$/;
const LLPIN_NO_HYPHEN_RE = /^[A-Z]{3}[0-9]{4}$/;
const LLPIN_BAD_SEPARATOR_RE = /^([A-Z]{3})[\s_./–—−]+([0-9]{4})$/;
const FCRN_RE = /^F[0-9]{5}$/;
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const DIN_RE = /^[0-9]{8}$/;

/** Earliest Indian Companies Act era (Act XLIII of 1850). */
const MIN_REASONABLE_YEAR = 1850;
const FIRST_STANDARD_ACT_YEAR = 1857;

/** Maps common OCR digit-for-letter / letter-for-digit confusions. */
const LETTER_TO_DIGIT: Record<string, string> = {
  O: '0',
  Q: '0',
  D: '0',
  I: '1',
  L: '1',
  Z: '2',
  S: '5',
  B: '8',
};

const DIGIT_TO_LETTER: Record<string, string> = {
  '0': 'O',
  '1': 'I',
  '2': 'Z',
  '5': 'S',
  '8': 'B',
};

function describeDigitError(str: string, startPos: number, label: string): { message: string; fix?: string; hint?: string } {
  const badChars: string[] = [];
  let fix = '';
  let canFix = true;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (/[0-9]/.test(ch)) {
      fix += ch;
    } else {
      const pos = startPos + i;
      const mapped = LETTER_TO_DIGIT[ch];
      if (mapped) {
        badChars.push(`'${ch}' at pos ${pos} (did you mean '${mapped}'?)`);
        fix += mapped;
      } else {
        badChars.push(`'${ch}' at pos ${pos}`);
        canFix = false;
        fix += ch;
      }
    }
  }

  return {
    message: `${label} must contain only digits (0–9): found ${badChars.join(', ')}.`,
    fix: canFix ? fix : undefined,
    hint: canFix ? `Replace OCR/typo character with ${fix}.` : undefined,
  };
}

function describeLetterError(str: string, startPos: number, label: string): { message: string; fix?: string } {
  const badChars: string[] = [];
  let fix = '';
  let canFix = true;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (/[A-Z]/.test(ch)) {
      fix += ch;
    } else {
      const pos = startPos + i;
      const mapped = DIGIT_TO_LETTER[ch];
      if (mapped) {
        badChars.push(`'${ch}' at pos ${pos} (did you mean '${mapped}'?)`);
        fix += mapped;
      } else {
        badChars.push(`'${ch}' at pos ${pos}`);
        canFix = false;
        fix += ch;
      }
    }
  }

  return {
    message: `${label} must contain only letters (A–Z): found ${badChars.join(', ')}.`,
    fix: canFix ? fix : undefined,
  };
}

function computeStatus(diagnostics: Diagnostic[]): ValidationStatus {
  if (diagnostics.some((d) => d.severity === 'error')) return 'invalid';
  if (diagnostics.some((d) => d.severity === 'warning')) return 'warning';
  return 'valid';
}

function validateCin(
  lineNumber: number,
  rawInput: string,
  normalized: string,
  wasNormalizedCase: boolean,
  wasTrimmedNoise: boolean,
  currentYear: number
): ParsedIdentifier {
  const diagnostics: Diagnostic[] = [];

  if (wasNormalizedCase) {
    diagnostics.push({
      code: 'CASE_NORMALIZED',
      severity: 'info',
      field: 'input',
      message: 'Converted lowercase letters to uppercase (standard MCA format).',
    });
  }

  if (wasTrimmedNoise) {
    diagnostics.push({
      code: 'NOISE_TRIMMED',
      severity: 'info',
      field: 'input',
      message: 'Trimmed surrounding spaces, invisible characters, or list punctuation.',
    });
  }

  // Exact slices matching MCA 21-char CIN grammar:
  // [1] Listing | [2-6] NIC | [7-8] State | [9-12] Year | [13-15] Type | [16-21] ROC serial
  const listingChar = normalized.slice(0, 1);
  const nicRaw = normalized.slice(1, 6);
  const stateRaw = normalized.slice(6, 8);
  const yearRaw = normalized.slice(8, 12);
  const typeRaw = normalized.slice(12, 15);
  const serialRaw = normalized.slice(15, 21);

  const fixParts = [listingChar, nicRaw, stateRaw, yearRaw, typeRaw, serialRaw];
  const fixReasons: string[] = [];
  let hasAutoFix = false;

  // 1. Listing Status (Pos 1)
  let listingCode: 'L' | 'U' | null = null;
  let listingStatus: string | null = null;
  let listingSegStatus: AnatomySegment['status'] = 'ok';

  if (listingChar === 'L') {
    listingCode = 'L';
    listingStatus = 'Listed';
  } else if (listingChar === 'U') {
    listingCode = 'U';
    listingStatus = 'Unlisted';
  } else {
    listingSegStatus = 'error';
    diagnostics.push({
      code: 'INVALID_LISTING_FLAG',
      severity: 'error',
      field: 'listing',
      message: `Listing status (pos 1) must be 'L' (Listed) or 'U' (Unlisted), found '${listingChar}'.`,
      hint:
        listingChar === '1' || listingChar === 'I'
          ? "Looks like a typo for 'L' (Listed)."
          : listingChar === 'V'
            ? "Looks like a typo for 'U' (Unlisted)."
            : undefined,
    });
    if (listingChar === '1' || listingChar === 'I') {
      fixParts[0] = 'L';
      fixReasons.push("pos 1 'L'");
      hasAutoFix = true;
    }
  }

  // 2. NIC Industry Code (Pos 2–6)
  let nicSegStatus: AnatomySegment['status'] = 'ok';
  let nicValidDigits = /^[0-9]{5}$/.test(nicRaw);
  let effectiveNic = nicRaw;

  if (!nicValidDigits) {
    nicSegStatus = 'error';
    const err = describeDigitError(nicRaw, 2, 'NIC industry code (pos 2–6)');
    diagnostics.push({
      code: 'INVALID_NIC_FORMAT',
      severity: 'error',
      field: 'nic',
      message: err.message,
      hint: err.hint,
    });
    if (err.fix) {
      fixParts[1] = err.fix;
      effectiveNic = err.fix;
      fixReasons.push(`NIC '${err.fix}'`);
      hasAutoFix = true;
    }
  } else if (nicRaw === '00000') {
    nicSegStatus = 'error';
    diagnostics.push({
      code: 'NIC_ALL_ZEROS',
      severity: 'error',
      field: 'nic',
      message: "NIC industry code (pos 2–6) cannot be '00000'.",
      hint: 'Verify the 5-digit economic activity code on MCA21.',
    });
  }

  // 3. State Code (Pos 7–8)
  let stateSegStatus: AnatomySegment['status'] = 'ok';
  const stateInfo = STATE_CODES[stateRaw] ?? null;

  if (!/^[A-Z]{2}$/.test(stateRaw)) {
    stateSegStatus = 'error';
    const err = describeLetterError(stateRaw, 7, 'State code (pos 7–8)');
    diagnostics.push({
      code: 'INVALID_STATE_FORMAT',
      severity: 'error',
      field: 'state',
      message: err.message,
    });
    if (err.fix && STATE_CODES[err.fix]) {
      fixParts[2] = err.fix;
      fixReasons.push(`state '${err.fix}'`);
      hasAutoFix = true;
    }
  } else if (!stateInfo) {
    stateSegStatus = 'error';
    diagnostics.push({
      code: 'UNKNOWN_STATE_CODE',
      severity: 'error',
      field: 'state',
      message: `Unknown MCA state/UT code '${stateRaw}' at pos 7–8.`,
      hint: 'Expected a valid 2-letter Indian state/UT code such as MH, DL, KA, TN, GJ, TG, or WB.',
    });
  } else if (stateInfo.legacy) {
    stateSegStatus = 'warning';
    diagnostics.push({
      code: 'LEGACY_STATE_CODE',
      severity: 'warning',
      field: 'state',
      message: `Legacy/alternate state code '${stateRaw}' for ${stateInfo.name}.`,
      hint: stateInfo.note,
    });
  } else if (stateInfo.note) {
    diagnostics.push({
      code: 'STATE_NOTE',
      severity: 'info',
      field: 'state',
      message: stateInfo.note,
    });
  }

  // 4. Year of Incorporation (Pos 9–12)
  let yearSegStatus: AnatomySegment['status'] = 'ok';
  let incorporationYear: number | null = null;

  if (!/^[0-9]{4}$/.test(yearRaw)) {
    yearSegStatus = 'error';
    const err = describeDigitError(yearRaw, 9, 'Incorporation year (pos 9–12)');
    diagnostics.push({
      code: 'INVALID_YEAR_FORMAT',
      severity: 'error',
      field: 'year',
      message: err.message,
      hint: err.hint,
    });
    if (err.fix) {
      fixParts[3] = err.fix;
      fixReasons.push(`year '${err.fix}'`);
      hasAutoFix = true;
    }
  } else {
    const parsedYear = Number(yearRaw);
    incorporationYear = parsedYear;

    if (parsedYear > currentYear) {
      yearSegStatus = 'error';
      diagnostics.push({
        code: 'FUTURE_YEAR',
        severity: 'error',
        field: 'year',
        message: `Incorporation year ${parsedYear} (pos 9–12) is in the future (current year is ${currentYear}).`,
      });
    } else if (parsedYear < MIN_REASONABLE_YEAR) {
      yearSegStatus = 'error';
      diagnostics.push({
        code: 'YEAR_TOO_EARLY',
        severity: 'error',
        field: 'year',
        message: `Incorporation year ${parsedYear} (pos 9–12) predates India's first Companies Act (1850).`,
      });
    } else if (parsedYear < FIRST_STANDARD_ACT_YEAR) {
      yearSegStatus = 'warning';
      diagnostics.push({
        code: 'EARLY_HISTORICAL_YEAR',
        severity: 'warning',
        field: 'year',
        message: `Very early incorporation year (${parsedYear}). Verify against historical MCA records.`,
      });
    }
  }

  // NIC lookup (after year is known so we choose NIC-2004 vs NIC-2008 accurately!)
  const nicLookup = nicValidDigits && nicRaw !== '00000' ? lookupNicCode(effectiveNic, incorporationYear) : null;
  if (nicLookup?.edition === 'Legacy' && nicSegStatus === 'ok') {
    nicSegStatus = 'warning';
    diagnostics.push({
      code: 'NIC_LEGACY_99999',
      severity: 'warning',
      field: 'nic',
      message: 'Uses legacy unspecified NIC code 99999 (common on older pre-NIC company records).',
    });
  } else if (nicLookup?.edition === 'Unknown' && nicSegStatus === 'ok') {
    nicSegStatus = 'warning';
    diagnostics.push({
      code: 'NIC_UNMAPPED_DIVISION',
      severity: 'warning',
      field: 'nic',
      message: `NIC division '${nicLookup.division}' (pos 2–3) is not in standard NIC-2004 or NIC-2008 tables.`,
      hint: 'Check the exact 5-digit activity code on MCA21 master data.',
    });
  } else if (nicLookup?.ambiguousNote) {
    diagnostics.push({
      code: 'NIC_EDITION_NOTE',
      severity: 'info',
      field: 'nic',
      message: nicLookup.ambiguousNote,
    });
  }

  // 5. Company Class / Type Code (Pos 13–15)
  let typeSegStatus: AnatomySegment['status'] = 'ok';
  const typeInfo = COMPANY_TYPES[typeRaw] ?? null;

  if (!/^[A-Z]{3}$/.test(typeRaw)) {
    typeSegStatus = 'error';
    const knownTypo = COMPANY_TYPE_SUGGESTIONS[typeRaw];
    const err = describeLetterError(typeRaw, 13, 'Company type code (pos 13–15)');
    diagnostics.push({
      code: 'INVALID_TYPE_FORMAT',
      severity: 'error',
      field: 'companyType',
      message: err.message,
      hint: knownTypo?.reason,
    });
    const fixType = knownTypo?.suggested || err.fix;
    if (fixType && COMPANY_TYPES[fixType]) {
      fixParts[4] = fixType;
      fixReasons.push(`type '${fixType}'`);
      hasAutoFix = true;
    }
  } else if (!typeInfo) {
    typeSegStatus = 'error';
    const suggestion = COMPANY_TYPE_SUGGESTIONS[typeRaw];
    diagnostics.push({
      code: 'UNKNOWN_COMPANY_TYPE',
      severity: 'error',
      field: 'companyType',
      message: `Unknown MCA company type code '${typeRaw}' at pos 13–15.`,
      hint:
        suggestion?.reason ??
        'Valid codes include PTC, PLC, OPC, GOI, SGC, NPL, FTC, GAP, GAT, ULL, ULT, FLC, and NPN.',
    });
    if (suggestion?.suggested) {
      fixParts[4] = suggestion.suggested;
      fixReasons.push(`type '${suggestion.suggested}'`);
      hasAutoFix = true;
    }
  } else if (typeInfo.note) {
    typeSegStatus = 'warning';
    diagnostics.push({
      code: 'LEGACY_COMPANY_TYPE',
      severity: 'warning',
      field: 'companyType',
      message: `${typeInfo.code}: ${typeInfo.note}`,
    });
  }

  // Cross-field Companies Act consistency checks!
  if (typeInfo?.code === 'OPC') {
    if (incorporationYear !== null && incorporationYear < 2014) {
      if (typeSegStatus === 'ok') typeSegStatus = 'error';
      if (yearSegStatus === 'ok') yearSegStatus = 'error';
      diagnostics.push({
        code: 'OPC_PRE_2014',
        severity: 'error',
        field: 'year',
        message: `One Person Companies (OPC) were introduced under the Companies Act, 2013 (effective 1 April 2014). Year ${incorporationYear} predates OPCs.`,
      });
    }
    if (listingCode === 'L') {
      if (listingSegStatus === 'ok') listingSegStatus = 'error';
      diagnostics.push({
        code: 'LISTED_OPC',
        severity: 'error',
        field: 'listing',
        message: 'A One Person Company (OPC) cannot be listed on a stock exchange under the Companies Act, 2013.',
        hint: "Did you mean 'U' (Unlisted) at position 1?",
      });
      if (!hasAutoFix) {
        fixParts[0] = 'U';
        fixReasons.push("pos 1 'U'");
        hasAutoFix = true;
      }
    }
  }

  if (listingCode === 'L' && (typeInfo?.code === 'PTC' || typeInfo?.code === 'ULT')) {
    if (listingSegStatus === 'ok') listingSegStatus = 'warning';
    diagnostics.push({
      code: 'LISTED_PRIVATE_COMPANY',
      severity: 'warning',
      field: 'listing',
      message: `Unusual combination: Listed ('L') ${typeInfo.shortLabel} (${typeInfo.code}).`,
      hint: 'Private companies cannot list equity shares publicly — verify if this is a debt-listed entity under SEBI LODR or a typo for U.',
    });
  }

  if (listingCode === 'L' && (typeInfo?.code === 'NPL' || typeInfo?.code === 'NPN')) {
    if (listingSegStatus === 'ok') listingSegStatus = 'warning';
    diagnostics.push({
      code: 'LISTED_NONPROFIT',
      severity: 'warning',
      field: 'listing',
      message: 'Unusual combination: Listed Section 8 / Not-for-Profit company.',
      hint: 'Only entities registered on the Social Stock Exchange (SSE) or with listed debt securities typically carry L.',
    });
  }

  // 6. ROC Registration Number (Pos 16–21)
  let serialSegStatus: AnatomySegment['status'] = 'ok';
  if (!/^[0-9]{6}$/.test(serialRaw)) {
    serialSegStatus = 'error';
    const err = describeDigitError(serialRaw, 16, 'ROC registration number (pos 16–21)');
    diagnostics.push({
      code: 'INVALID_SERIAL_FORMAT',
      severity: 'error',
      field: 'serial',
      message: err.message,
      hint: err.hint,
    });
    if (err.fix) {
      fixParts[5] = err.fix;
      fixReasons.push(`serial '${err.fix}'`);
      hasAutoFix = true;
    }
  } else if (serialRaw === '000000') {
    serialSegStatus = 'error';
    diagnostics.push({
      code: 'ZERO_SERIAL',
      severity: 'error',
      field: 'serial',
      message: "ROC registration number (pos 16–21) cannot be '000000'. Sequential numbers start at 000001.",
    });
  }

  const segments: AnatomySegment[] = [
    {
      key: 'listing',
      label: 'Listing',
      value: listingChar,
      range: 'Pos 1',
      decoded: listingStatus ?? 'Invalid',
      status: listingSegStatus,
      tooltip: 'L = Listed on a recognized stock exchange, U = Unlisted.',
    },
    {
      key: 'nic',
      label: 'NIC Code',
      value: nicRaw,
      range: 'Pos 2–6',
      decoded: nicLookup ? `${nicLookup.description}` : 'Invalid digits',
      status: nicSegStatus,
      tooltip: nicLookup
        ? `5-digit economic activity code (${nicLookup.edition}).${nicLookup.ambiguousNote ? ' ' + nicLookup.ambiguousNote : ''}`
        : '5-digit National Industrial Classification numeric code.',
    },
    {
      key: 'state',
      label: 'State',
      value: stateRaw,
      range: 'Pos 7–8',
      decoded: stateInfo ? stateInfo.name : 'Unknown state',
      status: stateSegStatus,
      tooltip: stateInfo
        ? `${stateInfo.name} (${stateInfo.roc}).${stateInfo.note ? ' ' + stateInfo.note : ''}`
        : '2-letter MCA state or UT registration jurisdiction.',
    },
    {
      key: 'year',
      label: 'Year',
      value: yearRaw,
      range: 'Pos 9–12',
      decoded: incorporationYear !== null ? String(incorporationYear) : 'Invalid year',
      status: yearSegStatus,
      tooltip: '4-digit calendar year in which the company was incorporated.',
    },
    {
      key: 'companyType',
      label: 'Class',
      value: typeRaw,
      range: 'Pos 13–15',
      decoded: typeInfo ? typeInfo.shortLabel : 'Unknown type',
      status: typeSegStatus,
      tooltip: typeInfo ? `${typeInfo.label} — ${typeInfo.description}` : '3-letter MCA company class/ownership code.',
    },
    {
      key: 'serial',
      label: 'ROC No.',
      value: serialRaw,
      range: 'Pos 16–21',
      decoded: /^[0-9]{6}$/.test(serialRaw) && serialRaw !== '000000' ? `#${serialRaw}` : 'Invalid serial',
      status: serialSegStatus,
      tooltip: '6-digit sequential registration number assigned by the Registrar of Companies.',
    },
  ];

  const candidateFix = fixParts.join('');
  const suggestedFix =
    hasAutoFix && candidateFix !== normalized && candidateFix.length === CIN_LENGTH
      ? candidateFix
      : undefined;

  return {
    id: `${lineNumber}:${normalized}`,
    lineNumber,
    rawInput,
    normalized,
    entityKind: 'CIN',
    entityLabel: 'Company',
    status: computeStatus(diagnostics),
    listingStatus,
    listingCode,
    nicCode: nicRaw,
    nicDescription: nicLookup?.description ?? null,
    nicEdition: nicLookup?.edition ?? null,
    stateCode: stateRaw,
    stateName: stateInfo?.name ?? null,
    rocOffice: stateInfo?.roc ?? null,
    incorporationYear,
    companyTypeCode: typeRaw,
    companyType: typeInfo?.label ?? null,
    companyTypeShort: typeInfo?.shortLabel ?? null,
    registrationNumber: serialRaw,
    diagnostics,
    segments,
    suggestedFix,
    suggestedFixReason: suggestedFix ? `Suggested fix: ${fixReasons.join(', ')}` : undefined,
    isDuplicate: false,
    duplicateCount: 1,
    wasNormalizedCase,
    wasTrimmedNoise,
  };
}

function validateLlpin(
  lineNumber: number,
  rawInput: string,
  normalized: string,
  wasNormalizedCase: boolean,
  wasTrimmedNoise: boolean
): ParsedIdentifier {
  const diagnostics: Diagnostic[] = [];
  let suggestedFix: string | undefined;
  let suggestedFixReason: string | undefined;

  if (wasNormalizedCase) {
    diagnostics.push({
      code: 'CASE_NORMALIZED',
      severity: 'info',
      field: 'input',
      message: 'Converted lowercase letters to uppercase (standard MCA format).',
    });
  }

  if (wasTrimmedNoise) {
    diagnostics.push({
      code: 'NOISE_TRIMMED',
      severity: 'info',
      field: 'input',
      message: 'Trimmed surrounding spaces, invisible characters, or list punctuation.',
    });
  }

  let prefix = '';
  let separator = '-';
  let serial = '';
  let prefixStatus: AnatomySegment['status'] = 'ok';
  let sepStatus: AnatomySegment['status'] = 'ok';
  let serialStatus: AnatomySegment['status'] = 'ok';

  if (LLPIN_STRICT_RE.test(normalized)) {
    [prefix, serial] = normalized.split('-');
    if (serial === '0000') {
      serialStatus = 'error';
      diagnostics.push({
        code: 'LLPIN_ZERO_SERIAL',
        severity: 'error',
        field: 'serial',
        message: "LLPIN serial number (last 4 digits) cannot be '0000'.",
      });
    }
  } else if (LLPIN_NO_HYPHEN_RE.test(normalized)) {
    prefix = normalized.slice(0, 3);
    separator = '∅';
    serial = normalized.slice(3, 7);
    sepStatus = 'error';
    suggestedFix = `${prefix}-${serial}`;
    suggestedFixReason = `Insert standard hyphen → ${suggestedFix}`;
    diagnostics.push({
      code: 'LLPIN_MISSING_HYPHEN',
      severity: 'error',
      field: 'separator',
      message: `Missing hyphen after '${prefix}'. Standard MCA LLPIN format is AAA-1234.`,
      hint: `Add a hyphen between the 3-letter prefix and 4-digit serial: ${suggestedFix}.`,
    });
  } else if (LLPIN_BAD_SEPARATOR_RE.test(normalized)) {
    const match = normalized.match(LLPIN_BAD_SEPARATOR_RE)!;
    prefix = match[1];
    serial = match[2];
    separator = normalized.slice(3, normalized.length - 4);
    sepStatus = 'error';
    suggestedFix = `${prefix}-${serial}`;
    suggestedFixReason = `Replace separator with ASCII hyphen '-' → ${suggestedFix}`;
    const isDashLookalike = /^[–—−]$/.test(separator);
    diagnostics.push({
      code: 'LLPIN_BAD_SEPARATOR',
      severity: 'error',
      field: 'separator',
      message: isDashLookalike
        ? `Uses a non-standard dash ('${separator}') instead of a regular hyphen ('-').`
        : `Uses invalid separator '${separator}' instead of a hyphen ('-').`,
      hint: `Standard MCA LLPIN uses a plain ASCII hyphen: ${suggestedFix}.`,
    });
  } else if (normalized.includes('-')) {
    const parts = normalized.split('-');
    if (parts.length !== 2) {
      prefixStatus = 'error';
      sepStatus = 'error';
      serialStatus = 'error';
      diagnostics.push({
        code: 'LLPIN_MULTIPLE_HYPHENS',
        severity: 'error',
        field: 'format',
        message: `Expected exactly one hyphen in LLPIN format AAA-1234, found ${parts.length - 1}.`,
      });
      prefix = parts[0] ?? '';
      serial = parts.slice(1).join('-');
    } else {
      [prefix, serial] = parts;
      if (prefix.length !== 3) {
        prefixStatus = 'error';
        diagnostics.push({
          code: 'LLPIN_PREFIX_LENGTH',
          severity: 'error',
          field: 'prefix',
          message: `LLPIN prefix before hyphen must be exactly 3 letters (found ${prefix.length}: '${prefix}').`,
        });
      } else if (!/^[A-Z]{3}$/.test(prefix)) {
        prefixStatus = 'error';
        const err = describeLetterError(prefix, 1, 'LLPIN prefix (pos 1–3)');
        diagnostics.push({
          code: 'LLPIN_PREFIX_CHARS',
          severity: 'error',
          field: 'prefix',
          message: err.message,
        });
        if (err.fix && /^[0-9]{4}$/.test(serial)) {
          suggestedFix = `${err.fix}-${serial}`;
          suggestedFixReason = `Fix OCR character → ${suggestedFix}`;
        }
      }

      if (serial.length !== 4) {
        serialStatus = 'error';
        diagnostics.push({
          code: 'LLPIN_SERIAL_LENGTH',
          severity: 'error',
          field: 'serial',
          message: `LLPIN serial after hyphen must be exactly 4 digits (found ${serial.length}: '${serial}').`,
        });
      } else if (!/^[0-9]{4}$/.test(serial)) {
        serialStatus = 'error';
        const err = describeDigitError(serial, 5, 'LLPIN serial (pos 5–8)');
        diagnostics.push({
          code: 'LLPIN_SERIAL_CHARS',
          severity: 'error',
          field: 'serial',
          message: err.message,
          hint: err.hint,
        });
        if (err.fix && /^[A-Z]{3}$/.test(prefix)) {
          suggestedFix = `${prefix}-${err.fix}`;
          suggestedFixReason = `Fix OCR character → ${suggestedFix}`;
        }
      } else if (serial === '0000') {
        serialStatus = 'error';
        diagnostics.push({
          code: 'LLPIN_ZERO_SERIAL',
          severity: 'error',
          field: 'serial',
          message: "LLPIN serial number (last 4 digits) cannot be '0000'.",
        });
      }
    }
  }

  // Informational note so first-time visitors understand why State / Year / Listing are blank
  if (!diagnostics.some((d) => d.severity === 'error')) {
    diagnostics.push({
      code: 'LLPIN_NO_METADATA',
      severity: 'info',
      field: 'format',
      message: 'By design, MCA LLPINs are purely sequential and do not encode state, year, or business activity.',
    });
  }

  const segments: AnatomySegment[] = [
    {
      key: 'prefix',
      label: 'Prefix',
      value: prefix || '—',
      range: 'Pos 1–3',
      decoded: prefixStatus === 'ok' ? `Series ${prefix}` : 'Invalid prefix',
      status: prefixStatus,
      tooltip: '3-letter sequential series prefix allotted by MCA (e.g., AAA, AAB, ABA).',
    },
    {
      key: 'separator',
      label: 'Hyphen',
      value: separator,
      range: 'Pos 4',
      decoded: sepStatus === 'ok' ? 'Valid hyphen' : 'Missing / wrong',
      status: sepStatus,
      tooltip: 'Required ASCII hyphen (-) separating prefix and serial digits.',
    },
    {
      key: 'serial',
      label: 'Serial',
      value: serial || '—',
      range: 'Pos 5–8',
      decoded: serialStatus === 'ok' ? `#${serial}` : 'Invalid serial',
      status: serialStatus,
      tooltip: '4-digit sequential registration number within the prefix series.',
    },
  ];

  return {
    id: `${lineNumber}:${normalized}`,
    lineNumber,
    rawInput,
    normalized,
    entityKind: 'LLPIN',
    entityLabel: 'LLP',
    status: computeStatus(diagnostics),
    listingStatus: 'Not applicable',
    listingCode: null,
    nicCode: null,
    nicDescription: null,
    nicEdition: null,
    stateCode: null,
    stateName: null,
    rocOffice: null,
    incorporationYear: null,
    companyTypeCode: 'LLP',
    companyType: 'Limited Liability Partnership',
    companyTypeShort: 'LLP',
    registrationNumber: serial || null,
    diagnostics,
    segments,
    suggestedFix,
    suggestedFixReason,
    isDuplicate: false,
    duplicateCount: 1,
    wasNormalizedCase,
    wasTrimmedNoise,
  };
}

function validateUnrecognized(
  lineNumber: number,
  rawInput: string,
  normalized: string,
  wasNormalizedCase: boolean,
  wasTrimmedNoise: boolean,
  currentYear: number
): ParsedIdentifier {
  const diagnostics: Diagnostic[] = [];
  let suggestedFix: string | undefined;
  let suggestedFixReason: string | undefined;

  // Check if user pasted a CIN with internal spaces or hyphens!
  const stripped = normalized.replace(/[\s\-–—_]+/g, '');
  if (stripped.length === CIN_LENGTH && stripped !== normalized) {
    const nested = validateCin(lineNumber, rawInput, stripped, wasNormalizedCase, true, currentYear);
    diagnostics.push({
      code: 'INTERNAL_SEPARATORS',
      severity: 'error',
      field: 'format',
      message: `Contains internal spaces or separators (${normalized.length} chars). A CIN must be 21 contiguous characters.`,
      hint: `Remove spaces/dashes to get '${stripped}'.`,
    });
    // Also surface any secondary issues inside the stripped string!
    for (const d of nested.diagnostics) {
      if (d.severity === 'error') {
        diagnostics.push(d);
      }
    }
    suggestedFix = nested.suggestedFix ?? stripped;
    suggestedFixReason = 'Remove internal spaces/separators';
  } else if (GSTIN_RE.test(normalized)) {
    diagnostics.push({
      code: 'LOOKS_LIKE_GSTIN',
      severity: 'error',
      field: 'format',
      message: 'This looks like a 15-character GSTIN, not a CIN (21 chars) or LLPIN (AAA-1234).',
      hint: 'Check the company master data on MCA or FileSure for its CIN/LLPIN.',
    });
  } else if (PAN_RE.test(normalized)) {
    diagnostics.push({
      code: 'LOOKS_LIKE_PAN',
      severity: 'error',
      field: 'format',
      message: 'This looks like a 10-character PAN, not a CIN (21 chars) or LLPIN (AAA-1234).',
      hint: 'PANs cannot be decoded as CINs or LLPINs.',
    });
  } else if (FCRN_RE.test(normalized)) {
    diagnostics.push({
      code: 'LOOKS_LIKE_FCRN',
      severity: 'error',
      field: 'format',
      message: 'This looks like a Foreign Company Registration Number (FCRN, e.g., F00123) rather than a domestic CIN or LLPIN.',
      hint: 'FCRNs follow F + 5 digits and apply to foreign companies with a place of business in India.',
    });
  } else if (DIN_RE.test(normalized)) {
    diagnostics.push({
      code: 'LOOKS_LIKE_DIN',
      severity: 'error',
      field: 'format',
      message: 'This looks like an 8-digit Director Identification Number (DIN), not a CIN or LLPIN.',
    });
  } else if (/[^A-Z0-9\s\-_./–—−]/.test(normalized)) {
    diagnostics.push({
      code: 'ILLEGAL_CHARACTERS',
      severity: 'error',
      field: 'format',
      message: `Contains unsupported characters in '${normalized}'. Only letters A–Z, digits 0–9, and hyphen (-) for LLPIN are allowed.`,
    });
  } else {
    const len = normalized.length;
    if (len < 7) {
      diagnostics.push({
        code: 'TOO_SHORT',
        severity: 'error',
        field: 'length',
        message: `Too short (${len} chars). Expected a 21-character CIN or an 8-character LLPIN (AAA-1234).`,
      });
    } else if (len >= 9 && len < CIN_LENGTH) {
      const diff = CIN_LENGTH - len;
      diagnostics.push({
        code: 'CIN_TOO_SHORT',
        severity: 'error',
        field: 'length',
        message: `Wrong length (${len} chars) — ${diff} character${diff === 1 ? '' : 's'} short of a 21-character CIN.`,
        hint: 'Expected format: L/U + 5 digits + 2-letter state + 4-digit year + 3-letter class + 6-digit ROC serial.',
      });
    } else if (len > CIN_LENGTH) {
      const diff = len - CIN_LENGTH;
      diagnostics.push({
        code: 'CIN_TOO_LONG',
        severity: 'error',
        field: 'length',
        message: `Wrong length (${len} chars) — ${diff} extra character${diff === 1 ? '' : 's'} beyond a 21-character CIN.`,
        hint: 'Check for accidentally pasted trailing digits, quotes, or merged lines.',
      });
    } else {
      diagnostics.push({
        code: 'UNRECOGNIZED_FORMAT',
        severity: 'error',
        field: 'format',
        message: `Does not match CIN (21 chars, e.g., L17110MH1973PLC019786) or LLPIN (8 chars, e.g., AAA-1234).`,
      });
    }
  }

  return {
    id: `${lineNumber}:${normalized}`,
    lineNumber,
    rawInput,
    normalized,
    entityKind: 'UNKNOWN',
    entityLabel: 'Unrecognized',
    status: 'invalid',
    listingStatus: null,
    listingCode: null,
    nicCode: null,
    nicDescription: null,
    nicEdition: null,
    stateCode: null,
    stateName: null,
    rocOffice: null,
    incorporationYear: null,
    companyTypeCode: null,
    companyType: null,
    companyTypeShort: null,
    registrationNumber: null,
    diagnostics,
    segments: [],
    suggestedFix,
    suggestedFixReason,
    isDuplicate: false,
    duplicateCount: 1,
    wasNormalizedCase,
    wasTrimmedNoise,
  };
}

/**
 * Main entry point: parses a multiline string of CINs and LLPINs,
 * computes duplicates, diagnostics, anatomy segments, and summary statistics.
 */
export function parseIdentifierBatch(
  rawText: string,
  options?: { currentYear?: number }
): { results: ParsedIdentifier[]; summary: ParseSummary } {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const currentYear = options?.currentYear ?? new Date().getFullYear();

  const { entries, truncated } = splitAndCleanInput(rawText);
  const firstSeenLine = new Map<string, number>();
  const occurrenceCounts = new Map<string, number>();

  for (const e of entries) {
    occurrenceCounts.set(e.uppercased, (occurrenceCounts.get(e.uppercased) ?? 0) + 1);
  }

  const results: ParsedIdentifier[] = [];

  for (const entry of entries) {
    const val = entry.uppercased;
    let parsed: ParsedIdentifier;

    if (val.length === CIN_LENGTH && !/[\s\-–—_./]/.test(val)) {
      parsed = validateCin(
        entry.lineNumber,
        entry.rawInput,
        val,
        entry.wasNormalizedCase,
        entry.wasTrimmedNoise,
        currentYear
      );
    } else if (
      LLPIN_STRICT_RE.test(val) ||
      LLPIN_NO_HYPHEN_RE.test(val) ||
      LLPIN_BAD_SEPARATOR_RE.test(val) ||
      (val.includes('-') && val.length >= 6 && val.length <= 12 && /^[A-Z0-9-]+$/.test(val))
    ) {
      parsed = validateLlpin(
        entry.lineNumber,
        entry.rawInput,
        val,
        entry.wasNormalizedCase,
        entry.wasTrimmedNoise
      );
    } else {
      parsed = validateUnrecognized(
        entry.lineNumber,
        entry.rawInput,
        val,
        entry.wasNormalizedCase,
        entry.wasTrimmedNoise,
        currentYear
      );
    }

    const totalCount = occurrenceCounts.get(val) ?? 1;
    parsed.duplicateCount = totalCount;

    if (firstSeenLine.has(val)) {
      parsed.isDuplicate = true;
      parsed.duplicateOfLine = firstSeenLine.get(val);
      parsed.diagnostics = [
        ...parsed.diagnostics,
        {
          code: 'DUPLICATE_ENTRY',
          severity: 'info',
          field: 'input',
          message: `Duplicate of line ${parsed.duplicateOfLine} (appears ${totalCount}× in this list).`,
        },
      ];
    } else {
      firstSeenLine.set(val, entry.lineNumber);
    }

    results.push(parsed);
  }

  let valid = 0;
  let warning = 0;
  let invalid = 0;
  let cinCount = 0;
  let llpinCount = 0;
  let unknownCount = 0;
  let duplicateLines = 0;

  for (const r of results) {
    if (r.status === 'valid') valid++;
    else if (r.status === 'warning') warning++;
    else invalid++;

    if (r.entityKind === 'CIN') cinCount++;
    else if (r.entityKind === 'LLPIN') llpinCount++;
    else unknownCount++;

    if (r.isDuplicate) duplicateLines++;
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    results,
    summary: {
      total: results.length,
      unique: firstSeenLine.size,
      valid,
      warning,
      invalid,
      cinCount,
      llpinCount,
      unknownCount,
      duplicateLines,
      elapsedMs: Math.max(0.1, Number((end - start).toFixed(1))),
      truncatedInput: truncated,
    },
  };
}
