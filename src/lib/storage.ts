import matter from 'gray-matter';
import type { DateEntry, DateType, Recurrence, Importance } from './types';
import { slugify } from './dates';

const DB_NAME = 'dates-pwa';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'folder';

// ——— IndexedDB for persisting folder handle ———

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadHandle(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY);
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

// ——— File System Access API ———

export async function pickFolder(): Promise<FileSystemDirectoryHandle> {
  const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
  await saveHandle(handle);
  return handle;
}

export async function verifyPermission(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  const opts = { mode: 'readwrite' as const };
  if ((await (handle as any).queryPermission(opts)) === 'granted') return true;
  if ((await (handle as any).requestPermission(opts)) === 'granted') return true;
  return false;
}

// ——— Parser ———

const VALID_TYPES: DateType[] = ['birthday', 'anniversary', 'event', 'deadline'];
const VALID_RECURRENCE: Recurrence[] = ['yearly', 'none'];
const VALID_IMPORTANCE: Importance[] = ['low', 'normal', 'high'];

function isValidDate(str: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(Date.parse(str));
}

export function parseEntry(content: string, fileName: string): DateEntry | null {
  try {
    const { data, content: body } = matter(content);

    if (!data.title || typeof data.title !== 'string') return null;
    if (!data.type || !VALID_TYPES.includes(data.type)) return null;
    if (!data.date) return null;

    const dateStr =
      data.date instanceof Date
        ? data.date.toISOString().slice(0, 10)
        : String(data.date);

    if (!isValidDate(dateStr)) return null;

    const recurring = VALID_RECURRENCE.includes(data.recurring)
      ? data.recurring
      : 'none';

    const importance = VALID_IMPORTANCE.includes(data.importance)
      ? data.importance
      : 'normal';

    return {
      title: data.title,
      type: data.type as DateType,
      date: dateStr,
      recurring,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      importance,
      notify: typeof data.notify === 'number' ? data.notify : 7,
      body: body.trim(),
      fileName,
    };
  } catch (e) {
    console.warn(`Skipping malformed file: ${fileName}`, e);
    return null;
  }
}

// ——— Read all entries from folder ———

export async function readAllEntries(
  dir: FileSystemDirectoryHandle
): Promise<DateEntry[]> {
  const entries: DateEntry[] = [];

  for await (const [name, handle] of dir as any) {
    if (handle.kind !== 'file' || !name.endsWith('.md')) continue;
    const file: File = await handle.getFile();
    const text = await file.text();
    const entry = parseEntry(text, name);
    if (entry) entries.push(entry);
  }

  return entries;
}

// ——— Writer ———

export function serializeEntry(entry: DateEntry): string {
  const frontmatter: Record<string, any> = {
    title: entry.title,
    type: entry.type,
    date: entry.date,
  };

  if (entry.recurring !== 'none') frontmatter.recurring = entry.recurring;
  if (entry.tags.length > 0) frontmatter.tags = entry.tags;
  if (entry.importance !== 'normal') frontmatter.importance = entry.importance;
  if (entry.notify !== 7) frontmatter.notify = entry.notify;

  return matter.stringify(entry.body ? `\n${entry.body}\n` : '\n', frontmatter);
}

export async function writeEntry(
  dir: FileSystemDirectoryHandle,
  entry: DateEntry,
  originalFileName?: string
): Promise<string> {
  const fileName = originalFileName || slugify(entry.title, entry.date);
  const fileHandle = await dir.getFileHandle(fileName, { create: true });
  const writable = await (fileHandle as any).createWritable();
  await writable.write(serializeEntry(entry));
  await writable.close();
  return fileName;
}

export async function deleteEntry(
  dir: FileSystemDirectoryHandle,
  fileName: string
): Promise<void> {
  await dir.removeEntry(fileName);
}
