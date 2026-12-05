import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FolderOpen,
  Eye,
  Download,
  Pencil,
  FolderInput,
  Star,
  RotateCcw,
  Trash2,
} from 'lucide-react';

export function ContextMenu({
  menu,
  selectedItems,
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
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = menu.x;
    let top = menu.y;
    if (left + rect.width > vw - 8) left = vw - rect.width - 8;
    if (top + rect.height > vh - 8) top = vh - rect.height - 8;
    setPos({ left: Math.max(8, left), top: Math.max(8, top) });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    function handleDown(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    }
    function handleScroll() {
      onClose();
    }
    document.addEventListener('mousedown', handleDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [menu, onClose]);

  if (!menu || !selectedItems.length) return null;

  const single = selectedItems.length === 1 ? selectedItems[0] : null;
  const ids = selectedItems.map((i) => i.id);
  const hasDownloadable = selectedItems.some((i) => i.type !== 'folder');

  return (
    <div
      ref={ref}
      style={{ left: pos.left, top: pos.top }}
      className="fixed z-50 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
    >
      {single && !inTrash && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpen(single);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          {single.type === 'folder' ? (
            <FolderOpen className="h-4 w-4 text-slate-400" />
          ) : (
            <Eye className="h-4 w-4 text-slate-400" />
          )}
          {single.type === 'folder' ? 'Open' : 'Preview'}
        </button>
      )}

      {!inTrash && hasDownloadable && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onDownload(selectedItems);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          <Download className="h-4 w-4 text-slate-400" />
          Download
        </button>
      )}

      {single && !inTrash && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onRename(single);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          <Pencil className="h-4 w-4 text-slate-400" />
          Rename
        </button>
      )}

      {!inTrash && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onMove(ids);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          <FolderInput className="h-4 w-4 text-slate-400" />
          Move to...
        </button>
      )}

      {single && !inTrash && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onToggleStar(single.id);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          <Star
            className={`h-4 w-4 ${
              single.starred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
            }`}
          />
          {single.starred ? 'Unstar' : 'Star'}
        </button>
      )}

      <div className="my-1 h-px bg-slate-100" />

      {inTrash ? (
        <>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRestore(ids);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4 text-slate-400" />
            Restore
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPermanentDelete(ids);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 text-red-500" />
            Delete forever
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            onClose();
            onDelete(ids);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4 text-red-500" />
          {ids.length > 1 ? `Delete ${ids.length} items` : 'Move to trash'}
        </button>
      )}
    </div>
  );
}
