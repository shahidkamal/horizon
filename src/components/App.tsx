import { useState, useEffect, useCallback } from 'preact/hooks';
import type { DateEntry, DateEntryWithMeta } from '../lib/types';
import { enrichDate, sortDates } from '../lib/dates';
import {
  loadHandle,
  pickFolder,
  verifyPermission,
  readAllEntries,
  writeEntry,
  deleteEntry,
} from '../lib/storage';
import { ListView } from './ListView';
import { DateForm } from './DateForm';
import { FolderPicker } from './FolderPicker';

type View = 'list' | 'form';

export function App() {
  const [dir, setDir] = useState<FileSystemDirectoryHandle | null>(null);
  const [entries, setEntries] = useState<DateEntryWithMeta[]>([]);
  const [view, setView] = useState<View>('list');
  const [editing, setEditing] = useState<DateEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (handle: FileSystemDirectoryHandle) => {
    const raw = await readAllEntries(handle);
    const enriched = raw.map((e) => enrichDate(e));
    setEntries(sortDates(enriched));
  }, []);

  // Try to restore saved folder handle on mount
  useEffect(() => {
    (async () => {
      try {
        const saved = await loadHandle();
        if (saved && (await verifyPermission(saved))) {
          setDir(saved);
          await refresh(saved);
        }
      } catch {
        // Permission denied or handle expired — user will pick again
      } finally {
        setLoading(false);
      }
    })();
  }, [refresh]);

  const handlePickFolder = async () => {
    try {
      const handle = await pickFolder();
      setDir(handle);
      await refresh(handle);
    } catch {
      // User cancelled picker
    }
  };

  const handleSave = async (entry: DateEntry, originalFileName?: string) => {
    if (!dir) return;
    await writeEntry(dir, entry, originalFileName);
    await refresh(dir);
    setView('list');
    setEditing(null);
  };

  const handleDelete = async (fileName: string) => {
    if (!dir) return;
    await deleteEntry(dir, fileName);
    await refresh(dir);
    setView('list');
    setEditing(null);
  };

  const handleEdit = (entry: DateEntryWithMeta) => {
    setEditing(entry);
    setView('form');
  };

  const handleAdd = () => {
    setEditing(null);
    setView('form');
  };

  const handleCancel = () => {
    setView('list');
    setEditing(null);
  };

  if (loading) {
    return <div class="loading">Loading…</div>;
  }

  if (!dir) {
    return <FolderPicker onPick={handlePickFolder} />;
  }

  return (
    <div>
      {view === 'list' ? (
        <>
          <header class="app-header">
            <h1 class="app-title">Dates</h1>
            <button class="btn-secondary btn-sm" onClick={handlePickFolder}>
              Change folder
            </button>
          </header>
          <ListView entries={entries} onEdit={handleEdit} />
          <button class="fab" onClick={handleAdd} aria-label="Add new date">
            +
          </button>
        </>
      ) : (
        <DateForm
          entry={editing}
          onSave={handleSave}
          onDelete={editing ? () => handleDelete(editing.fileName) : undefined}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
