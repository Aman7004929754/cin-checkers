import { BookOpen, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onOpenGuide: () => void;
}

export function Header({ onOpenGuide }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#"
          className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
          aria-label="FileSure CIN & LLPIN Checker home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs transition-transform duration-150 group-hover:scale-[1.03]">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
              <path
                d="M5 7h14M5 12h8.5M5 17h10"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="17.5" cy="14.5" r="3" stroke="#BFDBFE" strokeWidth="2" />
            </svg>
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-slate-900">
              FileSure
            </span>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="hidden text-[14px] font-medium text-slate-600 sm:inline">
              CIN &amp; LLPIN Checker
            </span>
          </div>
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-800 md:inline-flex"
            title="All parsing and validation runs locally in your browser. Nothing you paste is uploaded."
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Runs locally · Private</span>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-[13px]"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            <span>Format guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
