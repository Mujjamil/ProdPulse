import { useCallback, useRef, useState } from 'react';
import { Upload, FileSpreadsheet, RefreshCw, AlertCircle } from 'lucide-react';
import { useDashboardStore } from '../store/dashboardStore';
import { parseWorkbook } from '../lib/excelParser';

export function UploadZone() {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { setWorkbook, setLoading, setError, isLoading, loadingProgress } = useDashboardStore();

  const processFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|xlsm|xlsb)$/i)) {
      setError('Please upload a valid Excel file (.xlsx, .xls, .xlsm)');
      return;
    }
    setLoading(true, 'Reading workbook...');
    try {
      await new Promise(r => setTimeout(r, 50)); // allow UI to update
      setLoading(true, 'Classifying sheets...');
      const wb = await parseWorkbook(file);
      setLoading(true, 'Computing analytics...');
      await new Promise(r => setTimeout(r, 50));
      setWorkbook(wb);
    } catch (err) {
      setError(`Failed to parse workbook: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [setWorkbook, setLoading, setError]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500 shadow-lg mb-4">
            <FileSpreadsheet className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            ProdPulse
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base max-w-md mx-auto">
            Upload your hourly production monitoring workbook to instantly generate an executive analytics dashboard.
          </p>
        </div>

        {/* Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !isLoading && inputRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer
            transition-all duration-300
            ${isDragOver
              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 scale-[1.02] upload-active'
              : 'border-gray-200 dark:border-gray-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10'
            }
            ${isLoading ? 'pointer-events-none opacity-75' : ''}
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.xlsm,.xlsb"
            onChange={handleFileInput}
            className="hidden"
            id="file-upload"
          />

          {isLoading ? (
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-full border-4 border-emerald-200 border-t-emerald-500 animate-spin" />
              <div>
                <p className="text-base font-semibold text-gray-700 dark:text-gray-300">Processing workbook…</p>
                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                  {loadingProgress}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className={`
                w-16 h-16 rounded-2xl flex items-center justify-center transition-all
                ${isDragOver ? 'bg-emerald-500 text-white scale-110' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}
              `}>
                <Upload className="w-7 h-7" />
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-700 dark:text-gray-200">
                  {isDragOver ? 'Drop it here!' : 'Drop your Excel workbook here'}
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  or <span className="text-emerald-600 font-medium">click to browse</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {['.xlsx', '.xls', '.xlsm'].map(ext => (
                  <span key={ext} className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs rounded-lg font-mono">
                    {ext}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Feature hints */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          {[
            { icon: '📊', title: 'Auto-parsed', desc: 'All sheet types detected automatically' },
            { icon: '🔍', title: 'Filterable', desc: 'Filter by date, agency, shift' },
            { icon: '📤', title: 'Exportable', desc: 'Download filtered data as CSV' },
          ].map(f => (
            <div key={f.title} className="card p-4 text-center">
              <div className="text-2xl mb-1">{f.icon}</div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{f.title}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReuploadButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { setWorkbook, setLoading, setError, clearWorkbook } = useDashboardStore();

  const processFile = useCallback(async (file: File) => {
    setLoading(true, 'Re-parsing workbook...');
    try {
      const wb = await parseWorkbook(file);
      setWorkbook(wb);
    } catch (err) {
      setError(`Failed to parse: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [setWorkbook, setLoading, setError]);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.xlsm,.xlsb"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
      />
      <button
        onClick={() => { clearWorkbook(); setTimeout(() => inputRef.current?.click(), 100); }}
        className="btn-secondary"
        title="Upload a different workbook"
      >
        <RefreshCw className="w-4 h-4" />
        Re-upload
      </button>
    </>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  const { setError } = useDashboardStore();
  return (
    <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
      <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">{message}</p>
      </div>
      <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
    </div>
  );
}
