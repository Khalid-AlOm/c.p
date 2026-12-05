import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Search,
  X,
  Plus,
  FolderPlus,
  Upload,
  FilePlus2,
  LogOut,
  Info,
} from 'lucide-react';
import { getInitials } from '../utils/format';

export function TopBar({
  user,
  query,
  onQueryChange,
  onOpenSidebar,
  onNewFolder,
  onNewDoc,
  onUploadClick,
  onSignOut,
  searchInputRef,
  detailsOpen,
  onToggleDetails,
  hasSingleSelection,
}) {
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const newMenuRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target)) {
        setNewMenuOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open navigation"
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search files and folders..."
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:block">
            ⌘K
          </kbd>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {hasSingleSelection && (
          <button
            type="button"
            onClick={onToggleDetails}
            title="Toggle details panel"
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
              detailsOpen
                ? 'border-blue-200 bg-blue-50 text-blue-600'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Info className="h-4 w-4" />
          </button>
        )}

        {/* New button + dropdown */}
        <div className="relative" ref={newMenuRef}>
          <button
            type="button"
            onClick={() => setNewMenuOpen((o) => !o)}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            <Plus className="h-4 w-4" strokeWidth={2.3} />
            <span className="hidden sm:inline">New</span>
          </button>

          {newMenuOpen && (
            <div className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNewFolder();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                <FolderPlus className="h-4 w-4 text-slate-400" />
                New folder
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNewDoc();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                <FilePlus2 className="h-4 w-4 text-slate-400" />
                New document
              </button>
              <div className="my-1 h-px bg-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setNewMenuOpen(false);
                  onUploadClick();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-4 w-4 text-slate-400" />
                Upload files
              </button>
            </div>
          )}
        </div>

        {/* Account dropdown */}
        <div className="relative" ref={accountRef}>
          <button
            type="button"
            onClick={() => setAccountOpen((o) => !o)}
            title={user.name}
            aria-label="Account menu"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white ring-2 ring-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            {getInitials(user.name)}
          </button>

          {accountOpen && (
            <div className="absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2.5">
                <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  onSignOut();
                }}
                className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
