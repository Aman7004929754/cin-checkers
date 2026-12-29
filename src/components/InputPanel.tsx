import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Trash2, Upload } from 'lucide-react';
import { SAMPLE_PACKS } from '../data/samples';

interface InputPanelProps {
  value: string;
  onChange: (value: string) => void;
  onCheckNow: () => void;
  onClear: () => void;
  onLoadSample: (id: string) => void;
  lineCount: number;
}

export function InputPanel({
  value,
  onChange,
  onCheckNow,
  onClear,
  onLoadSample,
  lineCount,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setUploadNotice('File exceeds 5 MB limit. Please upload a smaller .txt or .csv list.');
      return;
    }
    const text = await file.text();
    // If CSV with multiple columns, pick first column neatly only when obvious
    const lines = text.split(/\r\n|\r|\n/).map((line) => {
      if (file.name.toLowerCase().endsWith('.csv') && line.includes(',')) {
        const firstCol = line.split(',')[0]?.trim().replace(/^"|"$/g, '') ?? '';
        // Skip obvious header row names
        if (/^(cin|llpin|id|identifier|company_id|number)$/i.test(firstCol)) return '';
        return firstCol;
      }
      return line;
    });
    const cleaned = lines.filter((l) => l.trim().length > 0).join('\n');
    onChange(cleaned);
    setUploadNotice(`Loaded ${lines.filter((l) => l.trim()).length.toLocaleString('en-IN')} lines from ${file.name}`);
    setTimeout(() => setUploadNotice(null), 4000);
  };

  return (
    <section
      className={`relative rounded-2xl border bg-white p-4 shadow-xs transition-colors sm:p-5 ${
        isDragging ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void handleFile(e.dataTransfer.files?.[0]);
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="cin-bulk-input"
          className="text-sm font-semibold text-slate-900"
        >
          Paste CINs or LLPINs <span className="font-normal text-slate-500">(one per line)</span>
        </label>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500" />
            <span>Upload .txt / .csv</span>
          </button>

          {value.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              aria-label="Clear input"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <textarea
          id="cin-bulk-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              onCheckNow();
            }
          }}
          rows={6}
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          placeholder={`L17110MH1973PLC019786\nU62013MH2023PTC411571\nAAA-1234\n\nPaste a list from Excel, email, or PDF — or drag & drop a .txt / .csv file here.`}
          className="block w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15 sm:text-sm"
        />

        {isDragging && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-blue-500 bg-blue-50/90 text-sm font-semibold text-blue-800">
            Drop your .txt or .csv file to load IDs
          </div>
        )}
      </div>

      {uploadNotice && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>{uploadNotice}</span>
        </div>
      )}

      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Try:
          </span>
          {SAMPLE_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => onLoadSample(pack.id)}
              title={pack.description}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {pack.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="tabular-nums text-xs font-medium text-slate-500">
            {lineCount === 0
              ? 'Ready to check'
              : `${lineCount.toLocaleString('en-IN')} ${lineCount === 1 ? 'entry' : 'entries'}`}
          </span>

          <button
            type="button"
            onClick={onCheckNow}
            disabled={lineCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            <span>Check IDs</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
