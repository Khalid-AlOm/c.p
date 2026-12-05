import {
  Folder,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  FileArchive,
  Film,
  Music,
  File as GenericFile,
} from 'lucide-react';

const STYLE_MAP = {
  folder: { Icon: Folder, wrap: 'bg-blue-50 text-blue-600' },
  pdf: { Icon: FileText, wrap: 'bg-rose-50 text-rose-600' },
  doc: { Icon: FileText, wrap: 'bg-indigo-50 text-indigo-600' },
  image: { Icon: ImageIcon, wrap: 'bg-violet-50 text-violet-600' },
  sheet: { Icon: FileSpreadsheet, wrap: 'bg-emerald-50 text-emerald-600' },
  archive: { Icon: FileArchive, wrap: 'bg-amber-50 text-amber-600' },
  video: { Icon: Film, wrap: 'bg-pink-50 text-pink-600' },
  audio: { Icon: Music, wrap: 'bg-cyan-50 text-cyan-600' },
  file: { Icon: GenericFile, wrap: 'bg-slate-100 text-slate-600' },
};

export function FileIcon({ type = 'file', size = 'md' }) {
  const entry = STYLE_MAP[type] || STYLE_MAP.file;
  const Icon = entry.Icon;

  const boxSize =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'sm'
      ? 'h-9 w-9 rounded-lg'
      : 'h-10 w-10 rounded-xl';

  const iconSize = size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${boxSize} ${entry.wrap}`}>
      <Icon className={iconSize} strokeWidth={1.8} />
    </span>
  );
}
