import { uid } from '../utils/format.js';

function storageKey(userId) {
  return `filex_items_v2_${userId}`;
}

const SAMPLE_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" fill="none">
  <rect width="240" height="160" rx="20" fill="#EFF6FF"/>
  <rect x="44" y="42" width="152" height="76" rx="16" fill="#2563EB"/>
  <path d="M68 66a8 8 0 0 1 8-8h18l8 8h30a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H76a8 8 0 0 1-8-8V66Z" fill="#FFFFFF" fill-opacity="0.95"/>
  <circle cx="164" cy="80" r="14" fill="#93C5FD"/>
</svg>`;

export function createSeedItems(ownerName = 'You') {
  const now = Date.now();
  const D = 86400000;

  const mk = (overrides) => ({
    id: uid(),
    name: 'Untitled',
    type: 'file',
    size: 0,
    mimeType: '',
    owner: ownerName,
    starred: false,
    parentId: null,
    trashed: false,
    content: null,
    hasBlob: false,
    created: now,
    modified: now,
    ...overrides,
  });

  const docsId = uid();
  const designId = uid();

  const notesContent = [
    '# Product Roadmap Notes',
    '',
    '- Finalize core file management workflow',
    '- Support real file uploads with persistent preview & download',
    '- Keep workspace focused and distraction-free',
  ].join('\n');

  const checklistContent = [
    'Welcome to Filex!',
    '',
    'Tips:',
    '1. Double-click any document to read and edit it inline.',
    '2. Drag and drop files from your computer anywhere to upload.',
    '3. Drag items onto folders (or use "Move to...") to organize.',
    '4. Press Cmd/Ctrl+K to quickly search your workspace.',
  ].join('\n');

  const csvContent = [
    'Category,Q1,Q2,Q3,Q4',
    'Infrastructure,1200,1350,1400,1500',
    'Design Tools,420,420,480,480',
    'Storage,210,260,310,390',
  ].join('\n');

  return [
    mk({ id: docsId, name: 'Project Docs', type: 'folder', size: null, modified: now - 0.1 * D }),
    mk({ id: designId, name: 'Design Assets', type: 'folder', size: null, modified: now - 1 * D }),

    mk({
      name: 'Roadmap Notes.md',
      type: 'doc',
      size: new Blob([notesContent]).size,
      mimeType: 'text/markdown',
      modified: now - 0.3 * D,
      starred: true,
      content: notesContent,
    }),
    mk({
      name: 'Getting Started.txt',
      type: 'doc',
      size: new Blob([checklistContent]).size,
      mimeType: 'text/plain',
      modified: now - 0.8 * D,
      content: checklistContent,
    }),
    mk({
      name: 'Budget 2026.csv',
      type: 'sheet',
      size: new Blob([csvContent]).size,
      mimeType: 'text/csv',
      modified: now - 2 * D,
      starred: true,
      content: csvContent,
    }),
    mk({
      name: 'Meeting Summary.txt',
      type: 'doc',
      size: 162,
      mimeType: 'text/plain',
      modified: now - 3 * D,
      parentId: docsId,
      content: 'Key decisions:\n- Ship clean React architecture\n- Simplify login flow\n- Remove unnecessary workspace clutter',
    }),
    mk({
      name: 'filex-mark.svg',
      type: 'image',
      size: new Blob([SAMPLE_LOGO_SVG]).size,
      mimeType: 'image/svg+xml',
      modified: now - 1.5 * D,
      parentId: designId,
      content: `data:image/svg+xml;utf8,${encodeURIComponent(SAMPLE_LOGO_SVG)}`,
    }),
    mk({
      name: 'Old Draft.txt',
      type: 'doc',
      size: 64,
      mimeType: 'text/plain',
      modified: now - 18 * D,
      trashed: true,
      content: 'Previous draft kept in trash. You can restore or delete forever.',
    }),
  ];
}

export function loadUserItems(userId, ownerName) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to fresh seed
  }
  const seeded = createSeedItems(ownerName);
  saveUserItems(userId, seeded);
  return seeded;
}

export function saveUserItems(userId, items) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(items));
  } catch (err) {
    console.warn('Failed saving items:', err);
  }
}

export function getFolderPath(items, folderId) {
  const path = [];
  let current = folderId;
  const seen = new Set();
  while (current) {
    if (seen.has(current)) break;
    seen.add(current);
    const folder = items.find((i) => i.id === current);
    if (!folder) break;
    path.unshift(folder);
    current = folder.parentId;
  }
  return path;
}

export function collectDescendantIds(items, rootIds) {
  const all = new Set(rootIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of items) {
      if (item.parentId && all.has(item.parentId) && !all.has(item.id)) {
        all.add(item.id);
        changed = true;
      }
    }
  }
  return all;
}

export function canMoveItem(items, itemId, targetParentId) {
  if (itemId === targetParentId) return false;
  let current = targetParentId;
  const seen = new Set();
  while (current) {
    if (current === itemId) return false;
    if (seen.has(current)) break;
    seen.add(current);
    const node = items.find((i) => i.id === current);
    current = node ? node.parentId : null;
  }
  return true;
}
