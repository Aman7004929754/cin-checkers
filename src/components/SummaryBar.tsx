import { AlertTriangle, Building2, CheckCircle2, Copy, Layers, XCircle, Zap } from 'lucide-react';
import type { ParseSummary } from '../types';

export type FilterKey =
  | 'all'
  | 'valid'
  | 'warning'
  | 'invalid'
  | 'cin'
  | 'llpin'
  | 'duplicate';

interface SummaryBarProps {
  summary: ParseSummary;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
}

export function SummaryBar({ summary, activeFilter, onSelectFilter }: SummaryBarProps) {
  const cards: {
    key: FilterKey;
    label: string;
    value: number;
    icon: typeof Layers;
    tone: string;
    activeRing: string;
    sublabel?: string;
  }[] = [
    {
      key: 'all',
      label: 'Total checked',
      value: summary.total,
      icon: Layers,
      tone: 'text-slate-700 bg-slate-100',
      activeRing: 'border-blue-500 ring-2 ring-blue-500/15 bg-blue-50/30',
      sublabel: `${summary.unique} unique`,
    },
    {
      key: 'valid',
      label: 'Valid',
      value: summary.valid,
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-100/80',
      activeRing: 'border-emerald-500 ring-2 ring-emerald-500/15 bg-emerald-50/40',
      sublabel:
        summary.total > 0 ? `${Math.round((summary.valid / summary.total) * 100)}% clean` : undefined,
    },
    {
      key: 'warning',
      label: 'Warnings',
      value: summary.warning,
      icon: AlertTriangle,
      tone: 'text-amber-700 bg-amber-100/80',
      activeRing: 'border-amber-500 ring-2 ring-amber-500/15 bg-amber-50/40',
      sublabel: summary.warning > 0 ? 'Review notes' : 'None',
    },
    {
      key: 'invalid',
      label: 'Invalid',
      value: summary.invalid,
      icon: XCircle,
      tone: 'text-rose-700 bg-rose-100/80',
      activeRing: 'border-rose-500 ring-2 ring-rose-500/15 bg-rose-50/40',
      sublabel: summary.invalid > 0 ? 'Format errors' : 'None',
    },
    {
      key: 'cin',
      label: 'Companies / LLPs',
      value: summary.cinCount,
      icon: Building2,
      tone: 'text-blue-700 bg-blue-100/80',
      activeRing: 'border-blue-500 ring-2 ring-blue-500/15 bg-blue-50/40',
      sublabel: `${summary.llpinCount} LLPIN${summary.llpinCount === 1 ? '' : 's'}`,
    },
    {
      key: 'duplicate',
      label: 'Duplicates',
      value: summary.duplicateLines,
      icon: Copy,
      tone: 'text-slate-600 bg-slate-100',
      activeRing: 'border-slate-500 ring-2 ring-slate-500/15 bg-slate-50',
      sublabel: summary.duplicateLines > 0 ? 'Repeated lines' : 'All unique',
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          const isActive = activeFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelectFilter(isActive && card.key !== 'all' ? 'all' : card.key)}
              className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive
                  ? card.activeRing
                  : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
              aria-pressed={isActive}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600 truncate">{card.label}</span>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${card.tone}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-1.5">
                <span className="tabular-nums text-xl font-bold tracking-tight text-slate-900">
                  {card.value.toLocaleString('en-IN')}
                </span>
                {card.sublabel && (
                  <span className="truncate text-[11px] font-medium text-slate-500">
                    {card.sublabel}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <div className="inline-flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-amber-500" />
          <span>
            Parsed <strong className="font-semibold text-slate-700 tabular-nums">{summary.total.toLocaleString('en-IN')}</strong>{' '}
            {summary.total === 1 ? 'line' : 'lines'} in{' '}
            <strong className="font-semibold text-slate-700 tabular-nums">{summary.elapsedMs} ms</strong>
          </span>
        </div>
        {summary.truncatedInput && (
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
            Showing first 20,000 non-empty lines for smooth browser performance
          </span>
        )}
      </div>
    </div>
  );
}
