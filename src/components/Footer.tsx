import { ExternalLink } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-medium text-slate-700">
            Structural format check only — does not verify live active or struck-off status on MCA21.
          </p>
          <p>
            For official master data, directors, financials, and MCA filings, verify directly on{' '}
            <a
              href="https://filesure.in"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-blue-700 hover:underline"
            >
              filesure.in
              <ExternalLink className="h-3 w-3" />
            </a>{' '}
            or the Ministry of Corporate Affairs portal.
          </p>
        </div>

        <p className="shrink-0 text-slate-400">
          Zero tracking · Runs 100% client-side
        </p>
      </div>
    </footer>
  );
}
