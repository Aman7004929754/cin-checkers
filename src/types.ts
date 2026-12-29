export type EntityKind = 'CIN' | 'LLPIN' | 'UNKNOWN';

export type ValidationStatus = 'valid' | 'warning' | 'invalid';

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export type CinSegmentKey =
  | 'listing'
  | 'nic'
  | 'state'
  | 'year'
  | 'companyType'
  | 'serial';

export type LlpinSegmentKey = 'prefix' | 'separator' | 'serial';

export interface Diagnostic {
  code: string;
  severity: DiagnosticSeverity;
  field: CinSegmentKey | LlpinSegmentKey | 'format' | 'length' | 'input';
  message: string;
  hint?: string;
}

export interface AnatomySegment {
  key: CinSegmentKey | LlpinSegmentKey;
  label: string;
  value: string;
  range: string; // e.g., "Pos 1" or "Pos 2–6"
  decoded: string;
  status: 'ok' | 'warning' | 'error';
  tooltip: string;
}

export interface StateCodeInfo {
  code: string;
  name: string;
  roc: string;
  kind: 'state' | 'ut';
  legacy?: boolean;
  note?: string;
  replacedBy?: string;
}

export interface CompanyTypeInfo {
  code: string;
  label: string;
  shortLabel: string;
  category: 'private' | 'public' | 'opc' | 'government' | 'nonprofit' | 'foreign' | 'association' | 'unlimited' | 'financial';
  description: string;
  minYear?: number;
  note?: string;
}

export interface NicLookupResult {
  code: string;
  division: string;
  description: string;
  edition: 'NIC-2004' | 'NIC-2008' | 'NIC-2004 / NIC-2008' | 'Legacy' | 'Unknown';
  ambiguousNote?: string;
}

export interface ParsedIdentifier {
  id: string;
  lineNumber: number;
  rawInput: string;
  normalized: string;
  entityKind: EntityKind;
  entityLabel: string; // "Company" | "LLP" | "Unrecognized"
  status: ValidationStatus;
  /** Primary display values required by users / CAs */
  listingStatus: string | null;
  listingCode: 'L' | 'U' | null;
  nicCode: string | null;
  nicDescription: string | null;
  nicEdition: string | null;
  stateCode: string | null;
  stateName: string | null;
  rocOffice: string | null;
  incorporationYear: number | null;
  companyTypeCode: string | null;
  companyType: string | null;
  companyTypeShort: string | null;
  registrationNumber: string | null;
  /** Structural & UX metadata */
  diagnostics: Diagnostic[];
  segments: AnatomySegment[];
  suggestedFix?: string;
  suggestedFixReason?: string;
  isDuplicate: boolean;
  duplicateOfLine?: number;
  duplicateCount: number;
  wasNormalizedCase: boolean;
  wasTrimmedNoise: boolean;
}

export interface ParseSummary {
  total: number;
  unique: number;
  valid: number;
  warning: number;
  invalid: number;
  cinCount: number;
  llpinCount: number;
  unknownCount: number;
  duplicateLines: number;
  elapsedMs: number;
  truncatedInput: boolean;
}
