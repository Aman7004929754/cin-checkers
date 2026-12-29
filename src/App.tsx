import { useDeferredValue, useMemo, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { Footer } from './components/Footer';
import { FormatGuide } from './components/FormatGuide';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { ResultsView } from './components/ResultsView';
import { type FilterKey, SummaryBar } from './components/SummaryBar';
import { SAMPLE_PACKS } from './data/samples';
import { parseIdentifierBatch } from './lib/validators';
import type { ParsedIdentifier } from './types';

export function App() {
  const [rawInput, setRawInput] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [guideOpen, setGuideOpen] = useState(false);

  // useDeferredValue keeps typing and pasting smooth even with 10,000+ rows.
  const deferredInput = useDeferredValue(rawInput);

  const { results, summary } = useMemo(
    () => parseIdentifierBatch(deferredInput),
    [deferredInput]
  );

  const liveLineCount = useMemo(() => {
    if (!rawInput.trim()) return 0;
    let count = 0;
    const lines = rawInput.split(/\r\n|\r|\n/);
    for (const line of lines) {
      if (line.trim().length > 0) count++;
    }
    return count;
  }, [rawInput]);

  const handleLoadSample = (id: string) => {
    const pack = SAMPLE_PACKS.find((p) => p.id === id);
    if (!pack) return;
    setRawInput(pack.lines.join('\n'));
    setActiveFilter('all');
  };

  const handleClear = () => {
    setRawInput('');
    setActiveFilter('all');
  };

  const handleCheckNow = () => {
    const el = document.getElementById('results-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleApplyFix = (target: ParsedIdentifier) => {
    if (!target.suggestedFix) return;
    const lines = rawInput.split(/\r\n|\r|\n/);
    const idx = target.lineNumber - 1;
    if (idx >= 0 && idx < lines.length) {
      lines[idx] = target.suggestedFix;
      setRawInput(lines.join('\n'));
    }
  };

  const handleApplyAllFixes = () => {
    const lines = rawInput.split(/\r\n|\r|\n/);
    let changed = false;
    for (const item of results) {
      if (item.suggestedFix) {
        const idx = item.lineNumber - 1;
        if (idx >= 0 && idx < lines.length) {
          lines[idx] = item.suggestedFix;
          changed = true;
        }
      }
    }
    if (changed) {
      setRawInput(lines.join('\n'));
    }
  };

  const hasResults = results.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-slate-900">
      <Header onOpenGuide={() => setGuideOpen(true)} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 pb-6 sm:px-6 sm:pt-9 lg:px-8">
        {/* Hero */}
        <div className="mb-5 sm:mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Check &amp; decode CINs and LLPINs
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Paste any list of Indian Corporate Identity Numbers or LLPINs — one per line — to
            validate format, spot exact mistakes, and decode listing status, state, year, and
            company type instantly.
          </p>
        </div>

        {/* Input */}
        <InputPanel
          value={rawInput}
          onChange={setRawInput}
          onCheckNow={handleCheckNow}
          onClear={handleClear}
          onLoadSample={handleLoadSample}
          lineCount={liveLineCount}
        />

        {/* Results or First-Visit Anatomy Preview */}
        <div id="results-section" className="mt-6 space-y-4 scroll-mt-20">
          {!hasResults ? (
            <EmptyState onLoadSample={handleLoadSample} />
          ) : (
            <>
              <SummaryBar
                summary={summary}
                activeFilter={activeFilter}
                onSelectFilter={setActiveFilter}
              />
              <ResultsView
                results={results}
                activeFilter={activeFilter}
                onSelectFilter={setActiveFilter}
                onApplyFix={handleApplyFix}
                onApplyAllFixes={handleApplyAllFixes}
              />
            </>
          )}
        </div>
      </main>

      <Footer />

      <FormatGuide open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

export default App;
