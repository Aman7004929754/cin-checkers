import { useState } from 'react';
import type { AnatomySegment } from '../types';

interface AnatomyBarProps {
  segments: AnatomySegment[];
  compact?: boolean;
}

const SEGMENT_TONES: Record<
  string,
  { idle: string; active: string; label: string; dot: string }
> = {
  listing: {
    idle: 'border-indigo-200 bg-indigo-50/60 text-indigo-900',
    active: 'border-indigo-500 bg-indigo-100 text-indigo-950 ring-2 ring-indigo-500/20',
    label: 'text-indigo-700',
    dot: 'bg-indigo-500',
  },
  nic: {
    idle: 'border-sky-200 bg-sky-50/60 text-sky-900',
    active: 'border-sky-500 bg-sky-100 text-sky-950 ring-2 ring-sky-500/20',
    label: 'text-sky-700',
    dot: 'bg-sky-500',
  },
  state: {
    idle: 'border-teal-200 bg-teal-50/60 text-teal-900',
    active: 'border-teal-500 bg-teal-100 text-teal-950 ring-2 ring-teal-500/20',
    label: 'text-teal-700',
    dot: 'bg-teal-500',
  },
  year: {
    idle: 'border-violet-200 bg-violet-50/60 text-violet-900',
    active: 'border-violet-500 bg-violet-100 text-violet-950 ring-2 ring-violet-500/20',
    label: 'text-violet-700',
    dot: 'bg-violet-500',
  },
  companyType: {
    idle: 'border-blue-200 bg-blue-50/60 text-blue-900',
    active: 'border-blue-500 bg-blue-100 text-blue-950 ring-2 ring-blue-500/20',
    label: 'text-blue-700',
    dot: 'bg-blue-600',
  },
  serial: {
    idle: 'border-slate-200 bg-slate-50 text-slate-900',
    active: 'border-slate-500 bg-slate-100 text-slate-950 ring-2 ring-slate-500/20',
    label: 'text-slate-600',
    dot: 'bg-slate-500',
  },
  prefix: {
    idle: 'border-blue-200 bg-blue-50/60 text-blue-900',
    active: 'border-blue-500 bg-blue-100 text-blue-950 ring-2 ring-blue-500/20',
    label: 'text-blue-700',
    dot: 'bg-blue-600',
  },
  separator: {
    idle: 'border-slate-200 bg-slate-50 text-slate-600',
    active: 'border-slate-400 bg-slate-100 text-slate-900 ring-2 ring-slate-400/20',
    label: 'text-slate-500',
    dot: 'bg-slate-400',
  },
};

function getTone(seg: AnatomySegment) {
  if (seg.status === 'error') {
    return {
      idle: 'border-rose-300 bg-rose-50 text-rose-900',
      active: 'border-rose-600 bg-rose-100 text-rose-950 ring-2 ring-rose-500/25',
      label: 'text-rose-700',
      dot: 'bg-rose-600',
    };
  }
  if (seg.status === 'warning') {
    return {
      idle: 'border-amber-300 bg-amber-50 text-amber-900',
      active: 'border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-500/25',
      label: 'text-amber-700',
      dot: 'bg-amber-500',
    };
  }
  return SEGMENT_TONES[seg.key] ?? SEGMENT_TONES.serial;
}

export function AnatomyBar({ segments, compact = false }: AnatomyBarProps) {
  const [activeKey, setActiveKey] = useState<string | null>(
    () => segments.find((s) => s.status !== 'ok')?.key ?? segments[0]?.key ?? null
  );

  const activeSegment = segments.find((s) => s.key === activeKey) ?? segments[0];

  return (
    <div className="space-y-3">
      <div
        className="scroll-subtle flex flex-wrap gap-1.5 sm:gap-2"
        role="tablist"
        aria-label="Identifier segment breakdown"
      >
        {segments.map((seg) => {
          const isSelected = seg.key === activeSegment?.key;
          const tone = getTone(seg);

          return (
            <button
              key={seg.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveKey(seg.key)}
              onMouseEnter={() => setActiveKey(seg.key)}
              className={`group flex flex-col items-start rounded-lg border text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                compact ? 'px-2 py-1.5' : 'px-2.5 py-2 sm:px-3'
              } ${isSelected ? tone.active : tone.idle + ' hover:brightness-[0.98]'}`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${tone.label}`}
                >
                  {seg.label}
                </span>
              </div>
              <span
                className={`mt-0.5 font-mono font-semibold tracking-wider ${
                  compact ? 'text-[13px]' : 'text-sm sm:text-[15px]'
                }`}
              >
                {seg.value}
              </span>
              {!compact && (
                <span className="mt-0.5 max-w-[140px] truncate text-[11px] text-slate-600">
                  {seg.decoded}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeSegment && (
        <div
          className={`flex flex-col gap-0.5 rounded-lg border px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
            activeSegment.status === 'error'
              ? 'border-rose-200 bg-rose-50/70 text-rose-900'
              : activeSegment.status === 'warning'
                ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                : 'border-slate-200/80 bg-slate-50/90 text-slate-700'
          }`}
          role="tabpanel"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono font-semibold text-slate-900">{activeSegment.value}</span>
            <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200/80">
              {activeSegment.range}
            </span>
            <span className="font-medium">{activeSegment.decoded}</span>
          </div>
          <p className="text-[11px] text-slate-600 sm:text-right">{activeSegment.tooltip}</p>
        </div>
      )}
    </div>
  );
}
