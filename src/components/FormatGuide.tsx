import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SORTED_COMPANY_TYPES } from '../data/companyTypes';
import { SORTED_STATE_CODES } from '../data/stateCodes';

interface FormatGuideProps {
  open: boolean;
  onClose: () => void;
}

type GuideTab = 'overview' | 'states' | 'types';

export function FormatGuide({ open, onClose }: FormatGuideProps) {
  const [tab, setTab] = useState<GuideTab>('overview');
  const [stateFilter, setStateFilter] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const filteredStates = SORTED_STATE_CODES.filter((s) => {
    const q = stateFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      s.code.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.roc.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="CIN and LLPIN format reference guide"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              CIN &amp; LLPIN Reference Guide
            </h2>
            <p className="text-xs text-slate-500">
              Official MCA numbering structure &amp; lookup tables
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-slate-200 bg-slate-50/70 px-5 pt-2.5">
          {(
            [
              { key: 'overview', label: 'Format anatomy' },
              { key: 'types', label: `Company types (${SORTED_COMPANY_TYPES.length})` },
              { key: 'states', label: `State codes (${SORTED_STATE_CODES.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`border-b-2 px-3 pb-2.5 text-xs font-semibold transition ${
                tab === item.key
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="scroll-subtle flex-1 overflow-y-auto p-5 text-sm">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Corporate Identity Number (CIN) — 21 characters
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every Indian company registered with the Ministry of Corporate Affairs receives a
                  21-character CIN with six fixed segments.
                </p>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm font-semibold tracking-wider text-slate-900 overflow-x-auto">
                  <span className="text-indigo-700">L</span>{' '}
                  <span className="text-sky-700">17110</span>{' '}
                  <span className="text-teal-700">MH</span>{' '}
                  <span className="text-violet-700">1973</span>{' '}
                  <span className="text-blue-700">PLC</span>{' '}
                  <span className="text-slate-600">019786</span>
                </div>

                <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                  {[
                    ['Pos 1', 'Listing status', 'L (Listed on a recognized stock exchange) or U (Unlisted).'],
                    ['Pos 2–6', 'NIC industry code', '5-digit activity code (NIC-2004 for legacy companies, NIC-2008 for newer ones).'],
                    ['Pos 7–8', 'State / UT code', '2-letter MCA jurisdiction code (includes legacy codes such as OR, UA, TS, CT, DN).'],
                    ['Pos 9–12', 'Year of incorporation', '4-digit calendar year of registration (Companies Act era ≥ 1850).'],
                    ['Pos 13–15', 'Company class', '3-letter legal classification (PTC, PLC, OPC, GOI, SGC, NPL, FTC, etc.).'],
                    ['Pos 16–21', 'ROC serial number', '6-digit sequential number issued by the Registrar of Companies (starts at 000001).'],
                  ].map(([pos, title, desc]) => (
                    <div key={pos} className="grid grid-cols-[72px_1fr] gap-3 px-3.5 py-2.5">
                      <dt className="font-mono font-semibold text-slate-500">{pos}</dt>
                      <dd>
                        <span className="font-semibold text-slate-900">{title}: </span>
                        <span className="text-slate-600">{desc}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  LLP Identification Number (LLPIN) — 8 characters
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  LLPs registered under the LLP Act, 2008 receive a purely sequential identifier:{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                    AAA-1234
                  </code>{' '}
                  (3 uppercase letters, a hyphen, and 4 digits). Unlike a CIN, it does not encode
                  listing status, state, year, or industry.
                </p>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-900">
                <p className="font-semibold">Extra legal checks included</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-900/90">
                  <li>Flags One Person Companies (OPC) incorporated before 2014 (Companies Act, 2013).</li>
                  <li>Flags Listed OPCs (prohibited under the Companies Act, 2013).</li>
                  <li>
                    Warns on unusual Listed Private (<code className="font-mono">PTC</code>/<code className="font-mono">ULT</code>) and Listed Section 8 (<code className="font-mono">NPL</code>) codes.
                  </li>
                  <li>Detects common pasted mix-ups such as GSTIN, PAN, FCRN, and DIN.</li>
                  <li>
                    Suggests fixes for OCR lookalikes (<code className="font-mono">O</code>↔<code className="font-mono">0</code>, <code className="font-mono">I</code>/<code className="font-mono">L</code>↔<code className="font-mono">1</code>) and missing LLPIN hyphens.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'types' && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {SORTED_COMPANY_TYPES.map((t) => (
                <div key={t.code} className="px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 ring-1 ring-blue-200/80">
                      {t.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">{t.label}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.description}</p>
                  {t.note && <p className="mt-1 text-[11px] font-medium text-amber-700">{t.note}</p>}
                </div>
              ))}
            </div>
          )}

          {tab === 'states' && (
            <div className="space-y-3">
              <input
                type="search"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                placeholder="Search state, UT, code, or ROC..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {filteredStates.map((s) => (
                  <div key={s.code} className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-800">
                          {s.code}
                        </span>
                        <span className="font-semibold text-slate-900">{s.name}</span>
                        {s.legacy && (
                          <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                            Legacy{s.replacedBy ? ` → ${s.replacedBy}` : ''}
                          </span>
                        )}
                      </div>
                      {s.note && <p className="mt-0.5 text-[11px] text-slate-500">{s.note}</p>}
                    </div>
                    <span className="shrink-0 text-right text-[11px] text-slate-500">{s.roc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
