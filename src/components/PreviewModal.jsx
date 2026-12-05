import { useEffect, useState } from 'react';
import { X, Download, Pencil, Check, FileText } from 'lucide-react';
import { FileIcon } from './FileIcon';
import { getFileBlob } from '../services/blobStore';
import { TYPE_LABEL, fmtDate, fmtSize, isTextEditable } from '../utils/format';

export function PreviewModal({
  item,
  initialEdit = false,
  onClose,
  onSaveContent,
  onDownload,
}) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [textValue, setTextValue] = useState('');
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loadingBlob, setLoadingBlob] = useState(false);

  const editable = isTextEditable(item);

  useEffect(() => {
    if (!item) return;
    let activeUrl = null;
    let cancelled = false;

    setEditing(initialEdit && isTextEditable(item));
    setDirty(false);
    setBlobUrl(null);

    if (typeof item.content === 'string' && !item.content.startsWith('data:')) {
      setTextValue(item.content);
    } else {
      setTextValue('');
    }

    if (item.hasBlob) {
      setLoadingBlob(true);
      getFileBlob(item.id)
        .then(async (blob) => {
          if (cancelled || !blob) return;
          if (isTextEditable(item) && typeof item.content !== 'string') {
            const txt = await blob.text();
            if (!cancelled) setTextValue(txt);
          } else {
            activeUrl = URL.createObjectURL(blob);
            if (!cancelled) setBlobUrl(activeUrl);
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingBlob(false);
        });
    } else if (typeof item.content === 'string' && item.content.startsWith('data:')) {
      setBlobUrl(item.content);
    }

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [item, initialEdit]);

  useEffect(() => {
    if (!item || !editing) return;
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!item) return null;

  function handleSave() {
    onSaveContent(item.id, textValue);
    setDirty(false);
    setEditing(false);
  }

  function renderBody() {
    if (loadingBlob) {
      return (
        <div className="flex flex-col items-center gap-2 text-slate-400">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          <p className="text-xs">Loading preview...</p>
        </div>
      );
    }

    if (item.type === 'image' && blobUrl) {
      return (
        <img
          src={blobUrl}
          alt={item.name}
          className="max-h-full max-w-full rounded-lg bg-white object-contain shadow-sm"
        />
      );
    }

    if (item.type === 'pdf' && blobUrl) {
      return (
        <iframe
          src={blobUrl}
          title={item.name}
          className="h-full w-full rounded-lg border border-slate-200 bg-white"
        />
      );
    }

    if (item.type === 'video' && blobUrl) {
      return (
        <video
          src={blobUrl}
          controls
          className="max-h-full max-w-full rounded-lg bg-black shadow-sm"
        />
      );
    }

    if (item.type === 'audio' && blobUrl) {
      return (
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <FileIcon type="audio" size="lg" />
          <p className="text-sm font-medium text-slate-900">{item.name}</p>
          <audio src={blobUrl} controls className="w-full" />
        </div>
      );
    }

    if (editable) {
      if (editing) {
        return (
          <textarea
            value={textValue}
            onChange={(e) => {
              setTextValue(e.target.value);
              setDirty(true);
            }}
            placeholder="Start typing..."
            autoFocus
            className="h-full w-full resize-none rounded-xl border border-slate-200 bg-white p-5 font-mono text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        );
      }

      return (
        <div className="h-full w-full overflow-auto scroll-thin rounded-xl border border-slate-200 bg-white p-6">
          {textValue ? (
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-800">
              {textValue}
            </pre>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <FileText className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">This document is empty.</p>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Start writing
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center gap-3 text-center">
        <FileIcon type={item.type} size="lg" />
        <p className="text-sm font-semibold text-slate-900">Preview not available</p>
        <p className="max-w-xs text-xs text-slate-500">
          {TYPE_LABEL[item.type] || 'File'} ·{' '}
          {item.size != null ? fmtSize(item.size) : 'Unknown size'}
        </p>
        <button
          type="button"
          onClick={() => onDownload(item)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          <Download className="h-3.5 w-3.5" />
          Download file
        </button>
      </div>
    );
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
    >
      <div className="flex h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileIcon type={item.type} size="sm" />
            <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
            {dirty && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                Unsaved
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {editable && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}

            {editable && editing && (
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </button>
            )}

            <button
              type="button"
              onClick={() => onDownload(item)}
              title="Download"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-50 p-4">
          {renderBody()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
          <span>
            {TYPE_LABEL[item.type] || 'File'} · {item.size != null ? fmtSize(item.size) : '—'} ·
            Modified {fmtDate(item.modified)}
          </span>
          {editing && <span className="hidden sm:inline">Tip: Press ⌘S / Ctrl+S to save</span>}
        </div>
      </div>
    </div>
  );
}
