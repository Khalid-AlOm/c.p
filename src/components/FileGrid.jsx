import { useState } from 'react';
import { Star, MoreHorizontal } from 'lucide-react';
import { FileIcon } from './FileIcon';
import { TYPE_LABEL, fmtSize } from '../utils/format';

export function FileGrid({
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
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            className={`group relative cursor-pointer rounded-xl border p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isDropTarget
                ? 'border-blue-500 bg-blue-50 outline-2 outline-dashed outline-blue-500 -outline-offset-2'
                : isSelected
                ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-100'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-start justify-between">
              <FileIcon type={item.type} />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(item.id);
                  }}
                  aria-label={item.starred ? 'Unstar' : 'Star'}
                  title={item.starred ? 'Unstar' : 'Star'}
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
                  title="More actions"
                  className="rounded-md p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 focus:opacity-100 hover:bg-slate-100 hover:text-slate-700"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="mt-3 truncate text-sm font-medium text-slate-900">{item.name}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {TYPE_LABEL[item.type] || 'File'}
              {item.size != null ? ` · ${fmtSize(item.size)}` : ''}
            </p>
          </div>
        );
      })}
    </div>
  );
}
