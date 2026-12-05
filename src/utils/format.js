export function uid(prefix = 'i') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function fmtSize(bytes) {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

export function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const diff = now - d;
  if (sameDay) {
    return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (diff < 2 * 86400000 && diff >= 0) return 'Yesterday';
  if (diff < 7 * 86400000 && diff >= 0) {
    return d.toLocaleDateString([], { weekday: 'long' });
  }
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export function detectType(name = '') {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'txt', 'md', 'rtf', 'odt', 'json', 'js', 'ts', 'jsx', 'tsx', 'css', 'html', 'xml', 'log', 'yml', 'yaml'].includes(ext)) {
    return 'doc';
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext)) return 'image';
  if (['xls', 'xlsx', 'csv', 'ods'].includes(ext)) return 'sheet';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive';
  if (['mp4', 'mov', 'avi', 'webm', 'mkv'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(ext)) return 'audio';
  return 'file';
}

export const TYPE_LABEL = {
  folder: 'Folder',
  pdf: 'PDF',
  doc: 'Document',
  image: 'Image',
  sheet: 'Spreadsheet',
  archive: 'Archive',
  video: 'Video',
  audio: 'Audio',
  file: 'File',
};

export function isTextEditable(item) {
  if (!item || item.type === 'folder') return false;
  if (item.type === 'doc') return true;
  const ext = (item.name || '').split('.').pop().toLowerCase();
  return ['txt', 'md', 'csv', 'json', 'js', 'ts', 'jsx', 'tsx', 'css', 'html', 'xml', 'log', 'svg'].includes(ext);
}

export function validateItemName(rawName) {
  const name = rawName.trim();
  if (!name) return { valid: false, error: 'Name cannot be empty.' };
  if (/[\\/:*?"<>|]/.test(name)) {
    return { valid: false, error: 'Name cannot contain \\ / : * ? " < > |' };
  }
  if (name.length > 120) {
    return { valid: false, error: 'Name must be 120 characters or fewer.' };
  }
  return { valid: true, name };
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
