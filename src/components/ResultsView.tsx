import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Info,
  Search,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { buildTsv, downloadCsv, downloadJson } from '../lib/export';
import type { Diagnostic, ParsedIdentifier } from '../types';
import { AnatomyBar } from './AnatomyBar';
import type { FilterKey } from './SummaryBar';

interface ResultsViewProps {
  results: ParsedIdentifier[];
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
  onApplyFix: (item: ParsedIdentifier) => void;
  onApplyAllFixes: () => void;
}

const PAGE_SIZE_OPTIONS = [25, 50, 100, 250];

function StatusBadge({ status }: { status: ParsedIdentifier['status'] }) {
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
        <CheckCircle2 className="h-3 w-3" />
        Valid
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/90">
        <AlertTriangle className="h-3 w-3" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/90">
      <XCircle className="h-3 w-3" />
      Invalid
    </span>
  );
}

function DiagnosticLine({ diagnostic }: { diagnostic: Diagnostic }) {
  const styles =
    diagnostic.severity === 'error'
      ? {
          wrap: 'border-rose-200/80 bg-rose-50/70 text-rose-900',
          icon: <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />,
        }
      : diagnostic.severity === 'warning'
        ? {
            wrap: 'border-amber-200/80 bg-amber-50/70 text-amber-900',
            icon: <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />,
          }
        : {
            wrap: 'border-slate-200/80 bg-slate-50 text-slate-700',
            icon: <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />,
          };

  return (
    <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${styles.wrap}`}>
      {styles.icon}
      <div className="min-w-0 space-y-0.5">
        <p className="font-medium leading-snug">{diagnostic.message}</p>
        {diagnostic.hint && <p className="text-[11px] opacity-85">{diagnostic.hint}</p>}
      </div>
    </div>
  );
}

function primaryReason(item: ParsedIdentifier): string {
  const firstErr = item.diagnostics.find((d) => d.severity === 'error');
  if (firstErr) {
    const extraCount = item.diagnostics.filter((d) => d.severity === 'error').length - 1;
    return extraCount > 0 ? `${firstErr.message} (+${extraCount} more)` : firstErr.message;
  }
  const firstWarn = item.diagnostics.find((d) => d.severity === 'warning');
  if (firstWarn) return firstWarn.message;
  if (item.nicDescription && item.entityKind === 'CIN') {
    return `${item.nicCode} · ${item.nicDescription}`;
  }
  return item.entityKind === 'LLPIN' ? 'Sequential MCA identifier' : 'All checks passed';
}

function ExpandedDetails({
  item,
  onApplyFix,
  onCopy,
  isCopied,
}: {
  item: ParsedIdentifier;
  onApplyFix: (item: ParsedIdentifier) => void;
  onCopy: (text: string, id: string) => void;
  isCopied: boolean;
}) {
  return (
    <div className="space-y-4">
      {item.segments.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Character anatomy
          </p>
          <AnatomyBar segments={item.segments} />
        </div>
      )}

      {item.entityKind === 'CIN' && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              ROC Office
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-800">{item.rocOffice ?? '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              NIC Industry Code
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-800">
              <span className="font-mono">{item.nicCode ?? '—'}</span>
              {item.nicEdition && item.nicEdition !== 'Unknown' && (
                <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {item.nicEdition}
                </span>
              )}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 sm:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Activity Description
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-800">
              {item.nicDescription ?? '—'}
            </p>
          </div>
        </div>
      )}

      {item.diagnostics.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Validation notes
          </p>
          <div className="space-y-1.5">
            {item.diagnostics.map((d, idx) => (
              <DiagnosticLine key={`${d.code}-${idx}`} diagnostic={d} />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {item.suggestedFix && (
          <button
            type="button"
            onClick={() => onApplyFix(item)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>
              Fix to <span className="font-mono">{item.suggestedFix}</span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onCopy(item.normalized, item.id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-500" />
              <span>Copy ID</span>
            </>
          )}
        </button>

        <span className="ml-auto text-[11px] text-slate-400">Line {item.lineNumber}</span>
      </div>
    </div>
  );
}

export function ResultsView({
  results,
  activeFilter,
  onSelectFilter,
  onApplyFix,
  onApplyAllFixes,
}: ResultsViewProps) {
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTsv, setCopiedTsv] = useState(false);

  const fixableCount = useMemo(
    () => results.filter((r) => Boolean(r.suggestedFix)).length,
    [results]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((item) => {
      if (activeFilter === 'valid' && item.status !== 'valid') return false;
      if (activeFilter === 'warning' && item.status !== 'warning') return false;
      if (activeFilter === 'invalid' && item.status !== 'invalid') return false;
      if (activeFilter === 'cin' && item.entityKind !== 'CIN') return false;
      if (activeFilter === 'llpin' && item.entityKind !== 'LLPIN') return false;
      if (activeFilter === 'duplicate' && !item.isDuplicate) return false;

      if (!q) return true;
      return (
        item.normalized.toLowerCase().includes(q) ||
        item.rawInput.toLowerCase().includes(q) ||
        (item.stateName?.toLowerCase().includes(q) ?? false) ||
        (item.stateCode?.toLowerCase().includes(q) ?? false) ||
        (item.companyType?.toLowerCase().includes(q) ?? false) ||
        (item.companyTypeCode?.toLowerCase().includes(q) ?? false) ||
        (item.incorporationYear !== null && String(item.incorporationYear).includes(q)) ||
        (item.nicCode?.includes(q) ?? false) ||
        (item.nicDescription?.toLowerCase().includes(q) ?? false) ||
        item.diagnostics.some((d) => d.message.toLowerCase().includes(q))
      );
    });
  }, [results, activeFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [activeFilter, search, pageSize, results.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted iframes
    }
  };

  const handleCopyTsv = async () => {
    try {
      await navigator.clipboard.writeText(buildTsv(filtered));
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2000);
    } catch {
      // Fallback silently
    }
  };

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'valid', label: 'Valid' },
    { key: 'warning', label: 'Warnings' },
    { key: 'invalid', label: 'Invalid' },
    { key: 'cin', label: 'CIN' },
    { key: 'llpin', label: 'LLPIN' },
    { key: 'duplicate', label: 'Duplicates' },
  ];

  return (
    <section className="animate-fade-in overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      {/* Toolbar */}
      <div className="space-y-3 border-b border-slate-200/80 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, state, year, type, or error..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {fixableCount > 0 && (
              <button
                type="button"
                onClick={onApplyAllFixes}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/90 transition hover:bg-blue-100"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>
                  Apply {fixableCount} suggested {fixableCount === 1 ? 'fix' : 'fixes'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCopyTsv()}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              title="Copy filtered rows as tab-separated values to paste straight into Excel or Google Sheets"
            >
              {copiedTsv ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied table</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                  <span>Copy Excel</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => downloadJson(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => {
              const active = activeFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => onSelectFilter(chip.key)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <span className="tabular-nums text-xs text-slate-500">
            Showing {filtered.length.toLocaleString('en-IN')} of {results.length.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Empty filter result */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-900">No matching identifiers</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search term or switching back to the All filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onSelectFilter('all');
            }}
            className="mt-4 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="w-10 py-2.5 pl-4 pr-2">#</th>
                  <th className="py-2.5 px-3">Identifier</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Entity</th>
                  <th className="py-2.5 px-3">Listing</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">Year</th>
                  <th className="py-2.5 px-3">Company type</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {pageItems.map((item) => {
                  const isOpen = expandedIds.has(item.id);
                  const rowAccent =
                    item.status === 'invalid'
                      ? 'bg-rose-50/25 hover:bg-rose-50/45'
                      : item.status === 'warning'
                        ? 'bg-amber-50/20 hover:bg-amber-50/40'
                        : 'hover:bg-slate-50/80';

                  return (
                    <FragmentRow
                      key={item.id}
                      item={item}
                      isOpen={isOpen}
                      rowAccent={rowAccent}
                      onToggle={() => toggleExpand(item.id)}
                      onApplyFix={onApplyFix}
                      onCopy={handleCopy}
                      isCopied={copiedId === item.id}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Stacked Cards */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {pageItems.map((item) => {
              const isOpen = expandedIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className={`p-4 transition-colors ${
                    item.status === 'invalid'
                      ? 'bg-rose-50/25'
                      : item.status === 'warning'
                        ? 'bg-amber-50/20'
                        : 'bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="w-full text-left focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[13px] font-semibold text-slate-900 break-all">
                            {item.normalized}
                          </span>
                          {item.isDuplicate && (
                            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              Dup
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={item.status} />
                          <span className="text-xs font-medium text-slate-500">
                            {item.entityLabel}
                            {item.entityKind !== 'UNKNOWN' && ` · ${item.entityKind}`}
                          </span>
                        </div>
                      </div>

                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </div>

                    {item.entityKind === 'CIN' && (
                      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div>
                          <span className="text-slate-400">Listing: </span>
                          <span className="font-medium text-slate-800">
                            {item.listingStatus ?? 'Invalid'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">Year: </span>
                          <span className="tabular-nums font-medium text-slate-800">
                            {item.incorporationYear ?? 'Invalid'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">State: </span>
                          <span className="font-medium text-slate-800">
                            {item.stateName ?? item.stateCode ?? 'Invalid'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">Type: </span>
                          <span className="font-medium text-slate-800">
                            {item.companyTypeShort ?? item.companyTypeCode ?? 'Invalid'}
                          </span>
                        </div>
                      </div>
                    )}

                    <p
                      className={`mt-2.5 text-xs leading-snug ${
                        item.status === 'invalid'
                          ? 'font-medium text-rose-700'
                          : item.status === 'warning'
                            ? 'font-medium text-amber-800'
                            : 'text-slate-500'
                      }`}
                    >
                      {primaryReason(item)}
                    </p>
                  </button>

                  {isOpen && (
                    <div className="mt-3.5 border-t border-slate-200/80 pt-3.5">
                      <ExpandedDetails
                        item={item}
                        onApplyFix={onApplyFix}
                        onCopy={handleCopy}
                        isCopied={copiedId === item.id}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {filtered.length > Math.min(...PAGE_SIZE_OPTIONS) && (
            <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="tabular-nums text-slate-500">
                  {((safePage - 1) * pageSize + 1).toLocaleString('en-IN')}–
                  {Math.min(safePage * pageSize, filtered.length).toLocaleString('en-IN')} of{' '}
                  {filtered.length.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="tabular-nums px-2 font-medium text-slate-700">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function FragmentRow({
  item,
  isOpen,
  rowAccent,
  onToggle,
  onApplyFix,
  onCopy,
  isCopied,
}: {
  item: ParsedIdentifier;
  isOpen: boolean;
  rowAccent: string;
  onToggle: () => void;
  onApplyFix: (item: ParsedIdentifier) => void;
  onCopy: (text: string, id: string) => void;
  isCopied: boolean;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer transition-colors ${rowAccent}`}
      >
        <td className="tabular-nums py-3 pl-4 pr-2 text-xs text-slate-400 align-top">
          {item.lineNumber}
        </td>

        <td className="py-3 px-3 align-top">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[13px] font-semibold text-slate-900">
              {item.normalized}
            </span>
            {item.isDuplicate && (
              <span
                className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                title={`Duplicate of line ${item.duplicateOfLine}`}
              >
                Dup
              </span>
            )}
          </div>
          <p
            className={`mt-0.5 max-w-[340px] truncate text-xs ${
              item.status === 'invalid'
                ? 'font-medium text-rose-700'
                : item.status === 'warning'
                  ? 'font-medium text-amber-800'
                  : 'text-slate-500'
            }`}
            title={primaryReason(item)}
          >
            {primaryReason(item)}
          </p>
        </td>

        <td className="py-3 px-3 align-top whitespace-nowrap">
          <StatusBadge status={item.status} />
        </td>

        <td className="py-3 px-3 align-top whitespace-nowrap text-xs font-medium text-slate-700">
          {item.entityLabel}
          {item.entityKind !== 'UNKNOWN' && (
            <span className="ml-1 text-[11px] font-normal text-slate-400">
              ({item.entityKind})
            </span>
          )}
        </td>

        <td className="py-3 px-3 align-top whitespace-nowrap text-xs text-slate-700">
          {item.listingStatus === 'Listed' ? (
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
              Listed
            </span>
          ) : item.listingStatus === 'Unlisted' ? (
            <span className="text-slate-600">Unlisted</span>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </td>

        <td className="py-3 px-3 align-top text-xs text-slate-700">
          {item.stateName ? (
            <div className="flex flex-col">
              <span className="font-medium text-slate-800">{item.stateName}</span>
              <span className="font-mono text-[10px] text-slate-400">{item.stateCode}</span>
            </div>
          ) : item.stateCode ? (
            <span className="font-mono font-medium text-rose-700">{item.stateCode}</span>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </td>

        <td className="tabular-nums py-3 px-3 align-top whitespace-nowrap text-xs font-medium text-slate-800">
          {item.incorporationYear ?? <span className="text-slate-400">—</span>}
        </td>

        <td className="py-3 px-3 align-top text-xs text-slate-700">
          {item.companyTypeShort ? (
            <div className="flex flex-col">
              <span className="font-medium text-slate-800">{item.companyTypeShort}</span>
              <span className="font-mono text-[10px] text-slate-400">{item.companyTypeCode}</span>
            </div>
          ) : item.companyTypeCode ? (
            <span className="font-mono font-medium text-rose-700">{item.companyTypeCode}</span>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </td>

        <td className="py-3 pl-3 pr-4 align-top text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1">
            {item.suggestedFix && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onApplyFix(item);
                }}
                title={item.suggestedFixReason}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200/80 transition hover:bg-blue-100"
              >
                <Wand2 className="h-3 w-3" />
                Fix
              </button>
            )}
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/60 hover:text-slate-700">
              {isOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </div>
        </td>
      </tr>

      {isOpen && (
        <tr className="bg-slate-50/75">
          <td colSpan={9} className="px-4 py-4 sm:px-6">
            <ExpandedDetails
              item={item}
              onApplyFix={onApplyFix}
              onCopy={onCopy}
              isCopied={isCopied}
            />
          </td>
        </tr>
      )}
    </>
  );
}
