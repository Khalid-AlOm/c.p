import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Folder, Check, ChevronRight, Home } from 'lucide-react';
import { validateItemName } from '../utils/format';
import { canMoveItem } from '../services/fileStore';

export function InputModal({ modal, onClose }) {
  const [value, setValue] = useState(modal?.initialValue || '');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!modal) return;
    setValue(modal.initialValue || '');
    setError('');
    const t = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 30);
    return () => clearTimeout(t);
  }, [modal]);

  if (!modal) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const res = validateItemName(value);
    if (!res.valid) {
      setError(res.error);
      return;
    }
    const err = modal.onSubmit(res.name);
    if (typeof err === 'string' && err) {
      setError(err);
      return;
    }
    onClose();
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-modal-in"
      >
        <h2 className="text-base font-semibold text-slate-900">{modal.title}</h2>
        {modal.hint && <p className="mt-1 text-xs text-slate-500">{modal.hint}</p>}

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          className="mt-4 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />

        {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            {modal.submitLabel || 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ConfirmModal({ modal, onClose }) {
  if (!modal) return null;

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-modal-in">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{modal.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{modal.message}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              modal.onConfirm();
              onClose();
            }}
            className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            {modal.confirmLabel || 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MoveModal({ itemIds, items, onMove, onClose }) {
  const [targetId, setTargetId] = useState(null);

  if (!itemIds || !itemIds.length) return null;

  const folders = items
    .filter((i) => i.type === 'folder' && !i.trashed)
    .sort((a, b) => a.name.localeCompare(b.name));

  function isValidTarget(folderId) {
    return itemIds.every((id) => canMoveItem(items, id, folderId));
  }

  function renderFolderTree(parentId = null, depth = 0) {
    const children = folders.filter((f) => f.parentId === parentId);
    return children.map((folder) => {
      const valid = isValidTarget(folder.id);
      const selected = targetId === folder.id;

      return (
        <div key={folder.id}>
          <button
            type="button"
            disabled={!valid}
            onClick={() => setTargetId(folder.id)}
            style={{ paddingLeft: `${12 + depth * 18}px` }}
            className={`flex w-full items-center justify-between rounded-lg py-2 pr-3 text-left text-sm transition ${
              !valid
                ? 'cursor-not-allowed text-slate-300'
                : selected
                ? 'bg-blue-50 font-medium text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              {depth > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />}
              <Folder className={`h-4 w-4 shrink-0 ${selected ? 'text-blue-600' : 'text-slate-400'}`} />
              <span className="truncate">{folder.name}</span>
            </span>
            {selected && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
          </button>
          {renderFolderTree(folder.id, depth + 1)}
        </div>
      );
    });
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-modal-in">
        <h2 className="text-base font-semibold text-slate-900">
          Move {itemIds.length === 1 ? 'item' : `${itemIds.length} items`}
        </h2>
        <p className="mt-1 text-xs text-slate-500">Choose a destination folder.</p>

        <div className="mt-4 max-h-64 space-y-0.5 overflow-y-auto scroll-thin rounded-xl border border-slate-200 p-1.5">
          <button
            type="button"
            onClick={() => setTargetId(null)}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
              targetId === null
                ? 'bg-blue-50 font-medium text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2">
              <Home className={`h-4 w-4 ${targetId === null ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>My Files (Root)</span>
            </span>
            {targetId === null && <Check className="h-4 w-4 text-blue-600" />}
          </button>

          {renderFolderTree(null, 0)}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onMove(itemIds, targetId);
              onClose();
            }}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Move here
          </button>
        </div>
      </div>
    </div>
  );
}
