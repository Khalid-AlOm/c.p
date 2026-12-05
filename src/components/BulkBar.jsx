import { Download, Star, FolderInput, Trash2, RotateCcw, X } from 'lucide-react';

export function BulkBar({
  count,
  inTrash,
  hasFiles,
  onDownload,
  onMove,
  onStar,
  onDelete,
  onRestore,
  onPermanentDelete,
  onClear,
}) {
  if (count < 2) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg">
      <span className="px-1.5 text-xs font-semibold text-slate-700">{count} selected</span>
      <div className="h-4 w-px bg-slate-200" />

      {inTrash ? (
        <>
          <button
            type="button"
            onClick={onRestore}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore
          </button>
          <button
            type="button"
            onClick={onPermanentDelete}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete forever
          </button>
        </>
      ) : (
        <>
          {hasFiles && (
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          )}
          <button
            type="button"
            onClick={onMove}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FolderInput className="h-3.5 w-3.5" />
            Move
          </button>
          <button
            type="button"
            onClick={onStar}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Star className="h-3.5 w-3.5" />
            Star
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onClear}
        aria-label="Clear selection"
        title="Clear selection"
        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
