import { useState } from 'react';
import { Star, MoreHorizontal } from 'lucide-react';
import { FileIcon } from './FileIcon';
import { TYPE_LABEL, fmtDate, fmtSize } from '../utils/format';

export function FileList({
  items,
  selected,
  onSelect,
  onOpen,
  onToggleStar,
  onContextMenu,
  onMoveItem,
}) {
  const [dragOverId, setDragOverId] = useState(null);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="hidden grid-cols-[1fr_140px_100px_68px] items-center gap-4 border-b border-slate-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:grid">
        <span>Name</span>
        <span>Modified</span>
        <span>Size</span>
        <span className="text-right">Actions</span>
      </div>

      <div>
        {items.map((item) => {
          const isSelected = selected.has(item.id);
          const isDropTarget = dragOverId === item.id;

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              data-file-card
              draggable
              onClick={(e) => onSelect(e, item.id)}
              onDoubleClick={() => onOpen(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onOpen(item);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                onContextMenu(e.clientX, e.clientY, item.id);
              }}
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-filex-id', item.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                if (
                  item.type === 'folder' &&
                  !item.trashed &&
                  e.dataTransfer.types.includes('application/x-filex-id')
                ) {
                  e.preventDefault();
                  setDragOverId(item.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverId === item.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                const draggedId = e.dataTransfer.getData('application/x-filex-id');
                setDragOverId(null);
                if (!draggedId || draggedId === item.id) return;
                if (item.type === 'folder' && !item.trashed) {
                  e.preventDefault();
                  e.stopPropagation();
                  onMoveItem(draggedId, item.id);
                }
              }}
              className={`group grid cursor-pointer grid-cols-[1fr_auto] items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 focus:outline-none focus-visible:bg-blue-50/40 sm:grid-cols-[1fr_140px_100px_68px] sm:gap-4 ${
                isDropTarget
                  ? 'bg-blue-50 outline-2 outline-dashed outline-blue-500 -outline-offset-2'
                  : isSelected
                  ? 'bg-blue-50/60'
                  : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileIcon type={item.type} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500 sm:hidden">
                    {TYPE_LABEL[item.type] || 'File'} ·{' '}
                    {item.size != null ? fmtSize(item.size) : '—'} · {fmtDate(item.modified)}
                  </p>
                </div>
              </div>

              <span className="hidden text-sm text-slate-600 sm:block">
                {fmtDate(item.modified)}
              </span>

              <span className="hidden text-sm text-slate-600 sm:block">
                {item.size != null ? fmtSize(item.size) : '—'}
              </span>

              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(item.id);
                  }}
                  aria-label={item.starred ? 'Unstar' : 'Star'}
                  className="rounded-md p-1 transition hover:bg-slate-100"
                >
                  <Star
                    className={`h-4 w-4 ${
                      item.starred ? 'fill-amber-400 text-amber-400' : 'text-slate-300 hover:text-slate-400'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    onContextMenu(rect.left, rect.bottom + 4, item.id);
                  }}
                  aria-label="More actions"
                  className="rounded-md p-1 text-slate-400 transition group-hover:opacity-100 sm:opacity-0 sm:focus:opacity-100 hover:bg-slate-100 hover:text-slate-700"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
