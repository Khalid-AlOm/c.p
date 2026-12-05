import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  LayoutGrid,
  List,
  Folder,
  Trash2,
  FolderPlus,
  Upload,
} from 'lucide-react';
import { getSession, signOut } from './services/auth';
import {
  canMoveItem,
  collectDescendantIds,
  getFolderPath,
  loadUserItems,
  saveUserItems,
} from './services/fileStore';
import { deleteFileBlob, getFileBlob, saveFileBlob } from './services/blobStore';
import { detectType, uid } from './utils/format';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { FileGrid } from './components/FileGrid';
import { FileList } from './components/FileList';
import { DetailsPanel } from './components/DetailsPanel';
import { BulkBar } from './components/BulkBar';
import { ContextMenu } from './components/ContextMenu';
import { ConfirmModal, InputModal, MoveModal } from './components/Modals';
import { PreviewModal } from './components/PreviewModal';
import { ToastContainer } from './components/ToastContainer';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'folder', label: 'Folders' },
  { id: 'doc', label: 'Documents' },
  { id: 'image', label: 'Images' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'sheet', label: 'Sheets' },
];

const VIEW_TITLES = {
  files: 'My Files',
  recent: 'Recent',
  starred: 'Starred',
  trash: 'Trash',
};

export function App() {
  const [user, setUser] = useState(() => getSession());
  const [items, setItems] = useState([]);
  const [location, setLocation] = useState('files');
  const [currentFolder, setCurrentFolder] = useState(null);
  const [view, setView] = useState('grid');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('name-asc');
  const [selected, setSelected] = useState(() => new Set());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [contextMenu, setContextMenu] = useState(null);
  const [inputModal, setInputModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [moveModalIds, setMoveModalIds] = useState(null);
  const [previewState, setPreviewState] = useState(null); // { itemId, edit }
  const [toasts, setToasts] = useState([]);
  const [osDragOver, setOsDragOver] = useState(false);

  const lastClickedRef = useRef(null);
  const searchInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const dragCounterRef = useRef(0);

  const toast = useCallback((message, type = 'info') => {
    const id = uid('t');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Load user items when user changes
  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    const loaded = loadUserItems(user.id, user.name);
    setItems(loaded);
    setLocation('files');
    setCurrentFolder(null);
    setSelected(new Set());
    setDetailsOpen(false);
    setQuery('');
    setFilter('all');
  }, [user]);

  // Persist user items
  useEffect(() => {
    if (user) {
      saveUserItems(user.id, items);
    }
  }, [user, items]);

  // Keep currentFolder valid
  useEffect(() => {
    if (!currentFolder) return;
    const f = items.find((i) => i.id === currentFolder);
    if (!f || f.trashed) setCurrentFolder(null);
  }, [items, currentFolder]);

  // Visible items computation
  const visibleItems = useMemo(() => {
    let list;
    switch (location) {
      case 'recent': {
        const cutoff = Date.now() - 30 * 86400000;
        list = items.filter((i) => !i.trashed && i.type !== 'folder' && i.modified > cutoff);
        break;
      }
      case 'starred':
        list = items.filter((i) => !i.trashed && i.starred);
        break;
      case 'trash':
        list = items.filter((i) => i.trashed);
        break;
      case 'files':
      default:
        list = items.filter((i) => !i.trashed && i.parentId === currentFolder);
        break;
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      // When searching inside My Files at root, search across all non-trashed items for convenience
      const base =
        location === 'files' && !currentFolder
          ? items.filter((i) => !i.trashed)
          : list;
      list = base.filter((i) => i.name.toLowerCase().includes(q));
    }

    if (filter !== 'all') {
      list = list.filter((i) => i.type === filter);
    }

    const [key, dir] = sort.split('-');
    const sign = dir === 'desc' ? -1 : 1;

    return [...list].sort((a, b) => {
      if ((a.type === 'folder') !== (b.type === 'folder')) {
        return a.type === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      if (key === 'name') cmp = a.name.localeCompare(b.name);
      else if (key === 'modified') cmp = (a.modified || 0) - (b.modified || 0);
      else if (key === 'size') cmp = (a.size || 0) - (b.size || 0);
      return cmp * sign;
    });
  }, [items, location, currentFolder, query, filter, sort]);

  const folderPath = useMemo(
    () => (location === 'files' && currentFolder ? getFolderPath(items, currentFolder) : []),
    [items, location, currentFolder]
  );

  const usedBytes = useMemo(
    () =>
      items
        .filter((i) => !i.trashed && i.type !== 'folder')
        .reduce((sum, i) => sum + (i.size || 0), 0),
    [items]
  );

  const sidebarCounts = useMemo(
    () => ({
      starred: items.filter((i) => !i.trashed && i.starred).length,
      trash: items.filter((i) => i.trashed).length,
    }),
    [items]
  );

  const selectedItems = useMemo(
    () => items.filter((i) => selected.has(i.id)),
    [items, selected]
  );

  const singleSelected = selectedItems.length === 1 ? selectedItems[0] : null;

  const previewItem = useMemo(
    () => (previewState ? items.find((i) => i.id === previewState.itemId) || null : null),
    [items, previewState]
  );

  // Mutations
  function createFolderPrompt() {
    const parentId = location === 'files' ? currentFolder : null;
    setInputModal({
      title: 'New folder',
      hint: 'Give your folder a clear name.',
      initialValue: 'Untitled folder',
      submitLabel: 'Create',
      onSubmit: (name) => {
        const duplicate = items.some(
          (i) => !i.trashed && i.parentId === parentId && i.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) return 'An item with this name already exists here.';

        const now = Date.now();
        const folder = {
          id: uid(),
          name,
          type: 'folder',
          size: null,
          mimeType: '',
          owner: user.name,
          starred: false,
          parentId,
          trashed: false,
          content: null,
          hasBlob: false,
          created: now,
          modified: now,
        };
        setItems((prev) => [...prev, folder]);
        if (location !== 'files') setLocation('files');
        toast('Folder created', 'success');
      },
    });
  }

  function createDocPrompt() {
    const parentId = location === 'files' ? currentFolder : null;
    setInputModal({
      title: 'New document',
      hint: 'Choose a filename (e.g. Notes.md or Plan.txt).',
      initialValue: 'Untitled.md',
      submitLabel: 'Create',
      onSubmit: (rawName) => {
        const name = rawName.includes('.') ? rawName : `${rawName}.md`;
        const duplicate = items.some(
          (i) => !i.trashed && i.parentId === parentId && i.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) return 'A file with this name already exists here.';

        const now = Date.now();
        const doc = {
          id: uid(),
          name,
          type: 'doc',
          size: 0,
          mimeType: 'text/plain',
          owner: user.name,
          starred: false,
          parentId,
          trashed: false,
          content: '',
          hasBlob: false,
          created: now,
          modified: now,
        };
        setItems((prev) => [...prev, doc]);
        if (location !== 'files') setLocation('files');
        setPreviewState({ itemId: doc.id, edit: true });
        toast('Document created', 'success');
      },
    });
  }

  function openRenamePrompt(item) {
    setInputModal({
      title: 'Rename',
      hint: 'Enter a new name.',
      initialValue: item.name,
      submitLabel: 'Save',
      onSubmit: (name) => {
        if (name === item.name) return;
        const duplicate = items.some(
          (i) =>
            !i.trashed &&
            i.id !== item.id &&
            i.parentId === item.parentId &&
            i.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) return 'An item with this name already exists here.';

        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? {
                  ...i,
                  name,
                  type: i.type === 'folder' ? 'folder' : detectType(name),
                  modified: Date.now(),
                }
              : i
          )
        );
        toast('Renamed', 'success');
      },
    });
  }

  function handleSaveDocContent(itemId, newText) {
    const size = new Blob([newText]).size;
    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? { ...i, content: newText, hasBlob: false, size, modified: Date.now() }
          : i
      )
    );
    deleteFileBlob(itemId);
    toast('Document saved', 'success');
  }

  function handleToggleStar(id) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, starred: !i.starred } : i))
    );
  }

  function handleBulkStar(ids) {
    const idSet = new Set(ids);
    setItems((prev) =>
      prev.map((i) => (idSet.has(i.id) ? { ...i, starred: true } : i))
    );
    toast('Added to Starred', 'success');
  }

  function handleMoveItems(ids, targetParentId) {
    const moved = [];
    for (const id of ids) {
      if (!canMoveItem(items, id, targetParentId)) {
        toast('Cannot move a folder into itself', 'error');
        return;
      }
      moved.push(id);
    }
    const moveSet = new Set(moved);
    const now = Date.now();
    setItems((prev) =>
      prev.map((i) => (moveSet.has(i.id) ? { ...i, parentId: targetParentId, modified: now } : i))
    );
    setSelected(new Set());
    const dest = targetParentId ? items.find((i) => i.id === targetParentId)?.name : 'My Files';
    toast(`Moved to ${dest || 'folder'}`, 'success');
  }

  function handleMoveToTrash(ids) {
    const allIds = collectDescendantIds(items, ids);
    setItems((prev) =>
      prev.map((i) => (allIds.has(i.id) ? { ...i, trashed: true } : i))
    );
    setSelected(new Set());
    setDetailsOpen(false);
    toast(
      `Moved ${ids.length} item${ids.length === 1 ? '' : 's'} to trash`,
      'success'
    );
  }

  function handleRestore(ids) {
    const allIds = collectDescendantIds(items, ids);
    setItems((prev) =>
      prev.map((i) => {
        if (!allIds.has(i.id)) return i;
        let nextParent = i.parentId;
        if (nextParent) {
          const parent = prev.find((p) => p.id === nextParent);
          if (!parent || (parent.trashed && !allIds.has(parent.id))) {
            nextParent = null;
          }
        }
        return { ...i, trashed: false, parentId: nextParent };
      })
    );
    setSelected(new Set());
    toast(`Restored ${ids.length} item${ids.length === 1 ? '' : 's'}`, 'success');
  }

  function confirmPermanentDelete(ids) {
    setConfirmModal({
      title: 'Delete forever?',
      message: `This will permanently remove ${ids.length} item${
        ids.length === 1 ? '' : 's'
      }. This action cannot be undone.`,
      confirmLabel: 'Delete forever',
      onConfirm: () => {
        const allIds = collectDescendantIds(items, ids);
        allIds.forEach((id) => deleteFileBlob(id));
        setItems((prev) => prev.filter((i) => !allIds.has(i.id)));
        setSelected(new Set());
        setDetailsOpen(false);
        toast('Deleted permanently', 'success');
      },
    });
  }

  function confirmEmptyTrash() {
    const trashedIds = items.filter((i) => i.trashed).map((i) => i.id);
    if (!trashedIds.length) return;
    setConfirmModal({
      title: 'Empty trash?',
      message: `All ${trashedIds.length} item${
        trashedIds.length === 1 ? '' : 's'
      } in Trash will be permanently deleted.`,
      confirmLabel: 'Empty trash',
      onConfirm: () => {
        trashedIds.forEach((id) => deleteFileBlob(id));
        setItems((prev) => prev.filter((i) => !i.trashed));
        setSelected(new Set());
        setDetailsOpen(false);
        toast('Trash emptied', 'success');
      },
    });
  }

  async function handleDownload(target) {
    const list = Array.isArray(target) ? target : [target];
    const files = list.filter((i) => i && i.type !== 'folder');
    if (!files.length) return;

    for (const item of files) {
      let href = null;
      let shouldRevoke = false;

      if (item.hasBlob) {
        const blob = await getFileBlob(item.id);
        if (blob) {
          href = URL.createObjectURL(blob);
          shouldRevoke = true;
        }
      }

      if (!href && typeof item.content === 'string') {
        if (item.content.startsWith('data:')) {
          href = item.content;
        } else {
          href = URL.createObjectURL(
            new Blob([item.content], { type: item.mimeType || 'text/plain' })
          );
          shouldRevoke = true;
        }
      }

      if (!href) {
        href = URL.createObjectURL(
          new Blob([`${item.name}\n`], { type: 'text/plain' })
        );
        shouldRevoke = true;
      }

      const a = document.createElement('a');
      a.href = href;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(href), 1500);
      }
    }
    toast(`Download started (${files.length})`, 'success');
  }

  const handleUploadFiles = useCallback(
    async (fileList) => {
      if (!fileList || !fileList.length || !user) return;
      const parentId = location === 'files' ? currentFolder : null;
      const now = Date.now();
      const created = [];

      for (const file of Array.from(fileList)) {
        const id = uid();
        const type = detectType(file.name);
        let content = null;
        let hasBlob = false;

        const isSmallText =
          (file.type.startsWith('text/') ||
            /\.(md|txt|csv|json|js|ts|jsx|tsx|css|html|xml|log|svg)$/i.test(file.name)) &&
          file.size < 250 * 1024;

        if (isSmallText) {
          content = await file.text();
        } else {
          await saveFileBlob(id, file);
          hasBlob = true;
        }

        created.push({
          id,
          name: file.name,
          type,
          size: file.size,
          mimeType: file.type || '',
          owner: user.name,
          starred: false,
          parentId,
          trashed: false,
          content,
          hasBlob,
          created: now,
          modified: file.lastModified || now,
        });
      }

      setItems((prev) => [...prev, ...created]);
      if (location === 'trash') setLocation('files');
      toast(
        `Uploaded ${created.length} file${created.length === 1 ? '' : 's'}`,
        'success'
      );
    },
    [user, location, currentFolder, toast]
  );

  // Selection & open handlers
  function handleSelectCard(e, id) {
    const idx = visibleItems.findIndex((i) => i.id === id);
    const next = new Set(selected);

    if (e.shiftKey && lastClickedRef.current) {
      const lastIdx = visibleItems.findIndex((i) => i.id === lastClickedRef.current);
      if (lastIdx !== -1 && idx !== -1) {
        const [start, end] = lastIdx < idx ? [lastIdx, idx] : [idx, lastIdx];
        for (let i = start; i <= end; i++) {
          next.add(visibleItems[i].id);
        }
      }
    } else if (e.ctrlKey || e.metaKey) {
      if (next.has(id)) next.delete(id);
      else next.add(id);
    } else {
      next.clear();
      next.add(id);
    }

    lastClickedRef.current = id;
    setSelected(next);
  }

  function handleOpenItem(item) {
    if (!item || item.trashed) return;
    if (item.type === 'folder') {
      setLocation('files');
      setCurrentFolder(item.id);
      setSelected(new Set());
      setDetailsOpen(false);
    } else {
      setPreviewState({ itemId: item.id, edit: false });
    }
  }

  function handleContextMenu(x, y, id) {
    if (!selected.has(id)) {
      setSelected(new Set([id]));
      lastClickedRef.current = id;
    }
    setContextMenu({ x, y });
  }

  function handleNavigate(nextLocation, resetFolder = false) {
    setLocation(nextLocation);
    if (resetFolder) setCurrentFolder(null);
    setSelected(new Set());
    setDetailsOpen(false);
    setSidebarOpen(false);
  }

  // OS file drag & drop
  useEffect(() => {
    if (!user) return;
    function onDragEnter(e) {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragCounterRef.current += 1;
      setOsDragOver(true);
    }
    function onDragOver(e) {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    }
    function onDragLeave(e) {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragCounterRef.current -= 1;
      if (dragCounterRef.current <= 0) {
        dragCounterRef.current = 0;
        setOsDragOver(false);
      }
    }
    function onDrop(e) {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragCounterRef.current = 0;
      setOsDragOver(false);
      handleUploadFiles(e.dataTransfer.files);
    }

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [user, handleUploadFiles]);

  // Global keyboard shortcuts
  useEffect(() => {
    if (!user) return;

    function onKeyDown(e) {
      const tag = (e.target.tagName || '').toLowerCase();
      const typing =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a' && !typing) {
        if (visibleItems.length) {
          e.preventDefault();
          setSelected(new Set(visibleItems.map((i) => i.id)));
        }
        return;
      }

      if (e.key === 'Escape') {
        if (previewState) return setPreviewState(null);
        if (inputModal) return setInputModal(null);
        if (confirmModal) return setConfirmModal(null);
        if (moveModalIds) return setMoveModalIds(null);
        if (contextMenu) return setContextMenu(null);
        if (detailsOpen) return setDetailsOpen(false);
        if (selected.size && !typing) setSelected(new Set());
        return;
      }

      if (typing || previewState || inputModal || confirmModal || moveModalIds) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selected.size) {
        e.preventDefault();
        const ids = [...selected];
        if (location === 'trash') confirmPermanentDelete(ids);
        else handleMoveToTrash(ids);
        return;
      }

      if (e.key === 'F2' && selected.size === 1 && location !== 'trash') {
        e.preventDefault();
        const item = items.find((i) => i.id === [...selected][0]);
        if (item) openRenamePrompt(item);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!user) {
    return <LoginPage onAuth={(u) => setUser(u)} />;
  }

  const singleLocationLabel = singleSelected?.parentId
    ? `My Files / ${items.find((i) => i.id === singleSelected.parentId)?.name || 'Folder'}`
    : 'My Files';

  return (
    <div className="flex h-full bg-slate-50 text-slate-900">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        location={location}
        onNavigate={handleNavigate}
        usedBytes={usedBytes}
        counts={sidebarCounts}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          user={user}
          query={query}
          onQueryChange={setQuery}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewFolder={createFolderPrompt}
          onNewDoc={createDocPrompt}
          onUploadClick={() => fileInputRef.current?.click()}
          onSignOut={() => {
            signOut();
            setUser(null);
          }}
          searchInputRef={searchInputRef}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((o) => !o)}
          hasSingleSelection={Boolean(singleSelected)}
        />

        <main
          onMouseDown={(e) => {
            if (
              !e.target.closest('[data-file-card]') &&
              !e.ctrlKey &&
              !e.metaKey &&
              !e.shiftKey
            ) {
              if (selected.size) setSelected(new Set());
            }
          }}
          className="flex-1 overflow-y-auto scroll-thin"
        >
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => handleNavigate('files', true)}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('application/x-filex-id')) {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('application/x-filex-id');
                  if (id) {
                    e.preventDefault();
                    handleMoveItems([id], null);
                  }
                }}
                className="rounded px-1 py-0.5 transition hover:bg-slate-200/60 hover:text-slate-900"
              >
                {location === 'files' ? 'My Files' : 'Workspace'}
              </button>

              {location === 'files' ? (
                folderPath.map((folder, idx) => {
                  const isLast = idx === folderPath.length - 1;
                  return (
                    <span key={folder.id} className="flex items-center gap-1.5">
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      {isLast ? (
                        <span className="font-medium text-slate-800">{folder.name}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCurrentFolder(folder.id)}
                          onDragOver={(e) => {
                            if (e.dataTransfer.types.includes('application/x-filex-id')) {
                              e.preventDefault();
                            }
                          }}
                          onDrop={(e) => {
                            const id = e.dataTransfer.getData('application/x-filex-id');
                            if (id) {
                              e.preventDefault();
                              handleMoveItems([id], folder.id);
                            }
                          }}
                          className="rounded px-1 py-0.5 transition hover:bg-slate-200/60 hover:text-slate-900"
                        >
                          {folder.name}
                        </button>
                      )}
                    </span>
                  );
                })
              ) : (
                <span className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-medium text-slate-800">{VIEW_TITLES[location]}</span>
                </span>
              )}
            </nav>

            {/* Title & Controls */}
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {location === 'files' && folderPath.length
                    ? folderPath[folderPath.length - 1].name
                    : VIEW_TITLES[location]}
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">
                  {visibleItems.length} item{visibleItems.length === 1 ? '' : 's'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {location === 'trash' && sidebarCounts.trash > 0 && (
                  <button
                    type="button"
                    onClick={confirmEmptyTrash}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Empty trash
                  </button>
                )}

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-label="Sort items"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="name-asc">Name (A–Z)</option>
                  <option value="name-desc">Name (Z–A)</option>
                  <option value="modified-desc">Newest first</option>
                  <option value="modified-asc">Oldest first</option>
                  <option value="size-desc">Largest first</option>
                  <option value="size-asc">Smallest first</option>
                </select>

                <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setView('grid')}
                    aria-label="Grid view"
                    className={`rounded-md p-1.5 transition ${
                      view === 'grid'
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('list')}
                    aria-label="List view"
                    className={`rounded-md p-1.5 transition ${
                      view === 'list'
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Filter chips */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs transition ${
                      active
                        ? 'border-transparent bg-blue-600 font-semibold text-white'
                        : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Results */}
            <div className="mt-5 pb-24">
              {visibleItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 px-4 text-center">
                  <Folder className="h-10 w-10 text-slate-300" strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    {query || filter !== 'all'
                      ? 'No matching files'
                      : location === 'trash'
                      ? 'Trash is empty'
                      : location === 'starred'
                      ? 'No starred items'
                      : location === 'recent'
                      ? 'No recent files'
                      : 'This folder is empty'}
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    {query || filter !== 'all'
                      ? 'Try clearing your search or changing the type filter.'
                      : location === 'trash'
                      ? 'Items you delete will appear here until permanently removed.'
                      : location === 'starred'
                      ? 'Star files or folders to keep them close at hand.'
                      : location === 'recent'
                      ? 'Files created or modified in the last 30 days show up here.'
                      : 'Create a folder, start a note, or drop files here to upload.'}
                  </p>

                  {query || filter !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setFilter('all');
                      }}
                      className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Clear filters
                    </button>
                  ) : (
                    location === 'files' && (
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={createFolderPrompt}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                          New folder
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Upload files
                        </button>
                      </div>
                    )
                  )}
                </div>
              ) : view === 'grid' ? (
                <FileGrid
                  items={visibleItems}
                  selected={selected}
                  onSelect={handleSelectCard}
                  onOpen={handleOpenItem}
                  onToggleStar={handleToggleStar}
                  onContextMenu={handleContextMenu}
                  onMoveItem={(id, targetId) => handleMoveItems([id], targetId)}
                />
              ) : (
                <FileList
                  items={visibleItems}
                  selected={selected}
                  onSelect={handleSelectCard}
                  onOpen={handleOpenItem}
                  onToggleStar={handleToggleStar}
                  onContextMenu={handleContextMenu}
                  onMoveItem={(id, targetId) => handleMoveItems([id], targetId)}
                />
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Details drawer */}
      {detailsOpen && singleSelected && (
        <DetailsPanel
          item={singleSelected}
          locationPath={singleLocationLabel}
          inTrash={location === 'trash' || singleSelected.trashed}
          onClose={() => setDetailsOpen(false)}
          onOpen={handleOpenItem}
          onDownload={handleDownload}
          onRename={openRenamePrompt}
          onMove={(ids) => setMoveModalIds(ids)}
          onToggleStar={handleToggleStar}
          onDelete={handleMoveToTrash}
          onRestore={handleRestore}
          onPermanentDelete={confirmPermanentDelete}
        />
      )}

      {/* Bulk action bar */}
      <BulkBar
        count={selected.size}
        inTrash={location === 'trash'}
        hasFiles={selectedItems.some((i) => i.type !== 'folder')}
        onDownload={() => handleDownload(selectedItems)}
        onMove={() => setMoveModalIds([...selected])}
        onStar={() => handleBulkStar([...selected])}
        onDelete={() => handleMoveToTrash([...selected])}
        onRestore={() => handleRestore([...selected])}
        onPermanentDelete={() => confirmPermanentDelete([...selected])}
        onClear={() => setSelected(new Set())}
      />

      {/* Context menu */}
      <ContextMenu
        menu={contextMenu}
        selectedItems={selectedItems}
        inTrash={location === 'trash'}
        onClose={() => setContextMenu(null)}
        onOpen={handleOpenItem}
        onDownload={handleDownload}
        onRename={openRenamePrompt}
        onMove={(ids) => setMoveModalIds(ids)}
        onToggleStar={handleToggleStar}
        onDelete={handleMoveToTrash}
        onRestore={handleRestore}
        onPermanentDelete={confirmPermanentDelete}
      />

      {/* Modals */}
      <InputModal modal={inputModal} onClose={() => setInputModal(null)} />
      <ConfirmModal modal={confirmModal} onClose={() => setConfirmModal(null)} />
      <MoveModal
        itemIds={moveModalIds}
        items={items}
        onMove={handleMoveItems}
        onClose={() => setMoveModalIds(null)}
      />
      <PreviewModal
        item={previewItem}
        initialEdit={Boolean(previewState?.edit)}
        onClose={() => setPreviewState(null)}
        onSaveContent={handleSaveDocContent}
        onDownload={handleDownload}
      />

      {/* OS File Drop Overlay */}
      {osDragOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-500/10 backdrop-blur-xs">
          <div className="rounded-2xl border-2 border-dashed border-blue-500 bg-white px-12 py-10 text-center shadow-xl">
            <Upload className="mx-auto h-8 w-8 text-blue-600" />
            <p className="mt-3 text-base font-semibold text-slate-900">Drop files to upload</p>
            <p className="mt-1 text-xs text-slate-500">
              Files will be added to {folderPath.length ? folderPath[folderPath.length - 1].name : 'My Files'}
            </p>
          </div>
        </div>
      )}

      {/* Hidden upload input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
