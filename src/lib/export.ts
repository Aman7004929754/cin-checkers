import type { ParsedIdentifier } from '../types';

/** Neutralizes spreadsheet formula injection (CSV/TSV cells starting with = + - @). */
function sanitizeCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const safe = sanitizeCell(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

const HEADERS = [
  'Line',
  'Input',
  'Normalized ID',
  'Status',
  'Entity',
  'Listed / Unlisted',
  'State Code',
  'State',
  'ROC Office',
  'Year of Incorporation',
  'Company Type Code',
  'Company Type',
  'NIC Code',
  'Industry (NIC)',
  'ROC Serial',
  'Duplicate Of Line',
  'Issues & Notes',
  'Suggested Fix',
];

function rowValues(item: ParsedIdentifier): (string | number | null)[] {
  const notes = item.diagnostics
    .filter((d) => d.severity !== 'info' || d.code === 'DUPLICATE_ENTRY')
    .map((d) => `[${d.severity.toUpperCase()}] ${d.message}`)
    .join(' | ');

  return [
    item.lineNumber,
    item.rawInput,
    item.normalized,
    item.status.toUpperCase(),
    item.entityLabel,
    item.listingStatus ?? '',
    item.stateCode ?? '',
    item.stateName ?? '',
    item.rocOffice ?? '',
    item.incorporationYear ?? '',
    item.companyTypeCode ?? '',
    item.companyType ?? '',
    item.nicCode ?? '',
    item.nicDescription ?? '',
    item.registrationNumber ?? '',
    item.duplicateOfLine ?? '',
    notes,
    item.suggestedFix ?? '',
  ];
}

export function buildCsv(items: ParsedIdentifier[]): string {
  const lines = [HEADERS.map(escapeCsvCell).join(',')];
  for (const item of items) {
    lines.push(rowValues(item).map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
}

export function buildTsv(items: ParsedIdentifier[]): string {
  const lines = [HEADERS.map((h) => h.replace(/\t|\r|\n/g, ' ')).join('\t')];
  for (const item of items) {
    lines.push(
      rowValues(item)
        .map((v) => sanitizeCell(v).replace(/\t|\r|\n/g, ' '))
        .join('\t')
    );
  }
  return lines.join('\n');
}

export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCsv(items: ParsedIdentifier[], filename = 'filesure-cin-check.csv'): void {
  // Include UTF-8 BOM so Microsoft Excel opens special characters properly
  triggerDownload('\uFEFF' + buildCsv(items), filename, 'text/csv;charset=utf-8;');
}

export function downloadJson(items: ParsedIdentifier[], filename = 'filesure-cin-check.json'): void {
  const payload = items.map((item) => ({
    line: item.lineNumber,
    input: item.rawInput,
    normalized: item.normalized,
    status: item.status,
    entity: item.entityLabel,
    kind: item.entityKind,
    listingStatus: item.listingStatus,
    stateCode: item.stateCode,
    state: item.stateName,
    rocOffice: item.rocOffice,
    yearOfIncorporation: item.incorporationYear,
    companyTypeCode: item.companyTypeCode,
    companyType: item.companyType,
    nicCode: item.nicCode,
    nicDescription: item.nicDescription,
    nicEdition: item.nicEdition,
    registrationNumber: item.registrationNumber,
    isDuplicate: item.isDuplicate,
    duplicateOfLine: item.duplicateOfLine ?? null,
    suggestedFix: item.suggestedFix ?? null,
    diagnostics: item.diagnostics,
  }));
  triggerDownload(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8;');
}
