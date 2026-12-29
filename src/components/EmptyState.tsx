import { ArrowUpRight, CheckCircle2, FileSpreadsheet, ShieldCheck, Sparkles } from 'lucide-react';
import { parseIdentifierBatch } from '../lib/validators';
import { AnatomyBar } from './AnatomyBar';

interface EmptyStateProps {
  onLoadSample: (id: string) => void;
}

const PREVIEW_CIN = parseIdentifierBatch('L17110MH1973PLC019786').results[0];
const PREVIEW_LLPIN = parseIdentifierBatch('AAA-1234').results[0];

export function EmptyState({ onLoadSample }: EmptyStateProps) {
  return (
    <section className="animate-fade-in rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>How a CIN is decoded</span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
            Every character tells part of a company&apos;s legal story
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Hover or tap any segment below to see how Indian CINs and LLPINs are checked.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onLoadSample('real-mix')}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/80 transition hover:bg-blue-100 hover:text-blue-800 sm:text-sm"
        >
          <span>Load sample list</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 space-y-5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Valid CIN
              </span>
              <span className="font-mono text-sm font-semibold text-slate-900">
                {PREVIEW_CIN.normalized}
              </span>
            </div>
            <span className="text-xs text-slate-500">21-character company identifier (Reliance Industries)</span>
          </div>
          <AnatomyBar segments={PREVIEW_CIN.segments} />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Valid LLPIN
              </span>
              <span className="font-mono text-sm font-semibold text-slate-900">
                {PREVIEW_LLPIN.normalized}
              </span>
            </div>
            <span className="text-xs text-slate-500">8-character sequential LLP identifier</span>
          </div>
          <AnatomyBar segments={PREVIEW_LLPIN.segments} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900">Exact error diagnostics</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Catches OCR typos (<code className="font-mono">O</code> vs <code className="font-mono">0</code>), bad state codes, missing hyphens, and Companies Act rules.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <FileSpreadsheet className="h-4 w-4 text-blue-600" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900">Built for bulk work</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Paste thousands of lines or drop a CSV. Filter, deduplicate, and export straight to Excel or JSON.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900">Client-list privacy</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Every check runs right inside your browser with zero uploads — safe for confidential audit lists.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
