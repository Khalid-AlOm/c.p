import { Folder, Clock, Star, Trash2, HardDrive } from 'lucide-react';
import { fmtSize } from '../utils/format';

const NAV_ITEMS = [
  { id: 'files', label: 'My Files', Icon: Folder },
  { id: 'recent', label: 'Recent', Icon: Clock },
  { id: 'starred', label: 'Starred', Icon: Star },
  { id: 'trash', label: 'Trash', Icon: Trash2 },
];

const STORAGE_LIMIT = 10 * 1024 * 1024 * 1024; // 10 GB

export function Sidebar({
  open,
  onClose,
  location,
  onNavigate,
  usedBytes,
  counts,
}) {
  const pct = Math.min(100, (usedBytes / STORAGE_LIMIT) * 100);

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('files', true)}
          className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200 px-5 text-left focus:outline-none"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 shadow-xs">
            <Folder className="h-4 w-4 text-white" strokeWidth={2.2} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-slate-900">Filex</span>
        </button>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto scroll-thin p-3" aria-label="Workspace">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = location === id;
            const badge = id === 'trash' && counts.trash > 0 ? counts.trash : id === 'starred' && counts.starred > 0 ? counts.starred : null;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id, true)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? 'text-blue-600' : 'text-slate-400'
                    }`}
                    strokeWidth={1.8}
                  />
                  <span>{label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${
                      active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Storage summary */}
        <div className="shrink-0 border-t border-slate-200 p-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span className="flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                Storage
              </span>
              <span className="text-slate-500">{fmtSize(usedBytes)}</span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${Math.max(usedBytes > 0 ? 2 : 0, pct)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {fmtSize(usedBytes)} of 10 GB used
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
