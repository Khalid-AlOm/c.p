import {
  X,
  Star,
  Download,
  Pencil,
  Trash2,
  RotateCcw,
  FolderInput,
  Eye,
  FolderOpen,
} from 'lucide-react';
import { FileIcon } from './FileIcon';
import { TYPE_LABEL, fmtDate, fmtSize } from '../utils/format';

export function DetailsPanel({
  item,
  locationPath,
  inTrash,
  onClose,
  onOpen,
  onDownload,
  onRename,
  onMove,
  onToggleStar,
  onDelete,
  onRestore,
  onPermanentDelete,
}) {
  if (!item) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xs flex-col border-l border-slate-200 bg-white shadow-xl sm:max-w-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <h3 className="text-sm font-semibold text-slate-900">Details</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-5">
        <div className="flex flex-col items-center text-center">
          <FileIcon type={item.type} size="lg" />
          <p className="mt-3 break-all text-sm font-semibold text-slate-900">{item.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            {TYPE_LABEL[item.type] || 'File'}
            {item.size != null ? ` · ${fmtSize(item.size)}` : ''}
          </p>

          {!inTrash && (
            <button
              type="button"
              onClick={() => onToggleStar(item.id)}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  item.starred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                }`}
              />
              {item.starred ? 'Starred' : 'Add to Starred'}
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="mt-5">
          {inTrash ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onRestore([item.id])}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore item
              </button>
              <button
                type="button"
                onClick={() => onPermanentDelete([item.id])}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete forever
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                {item.type === 'folder' ? (
                  <>
                    <FolderOpen className="h-3.5 w-3.5" />
                    Open
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </>
                )}
              </button>

              {item.type !== 'folder' ? (
                <button
                  type="button"
                  onClick={() => onDownload(item)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onMove([item.id])}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  Move
                </button>
              )}

              <button
                type="button"
                onClick={() => onRename(item)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Rename
              </button>

              {item.type !== 'folder' && (
                <button
                  type="button"
                  onClick={() => onMove([item.id])}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  Move
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete([item.id])}
                className={`flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 ${
                  item.type !== 'folder' ? 'col-span-2' : ''
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Move to trash
              </button>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <dl className="space-y-3 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Type</dt>
              <dd className="font-medium text-slate-800">{TYPE_LABEL[item.type] || 'File'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Location</dt>
              <dd className="truncate text-right font-medium text-slate-800">{locationPath}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Modified</dt>
              <dd className="text-right font-medium text-slate-800">{fmtDate(item.modified)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Created</dt>
              <dd className="text-right font-medium text-slate-800">{fmtDate(item.created)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Owner</dt>
              <dd className="text-right font-medium text-slate-800">{item.owner}</dd>
            </div>
          </dl>
        </div>
      </div>
    </aside>
  );
}
