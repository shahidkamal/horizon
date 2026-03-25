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
import { HorizonView } from './HorizonView';
import { ListView } from './ListView';
import { DateForm } from './DateForm';
import { FolderPicker } from './FolderPicker';
import { Settings } from './Settings';
import { BottomNav } from './BottomNav';
import type { Tab } from './BottomNav';

type View = 'tab' | 'form';

export function App() {
  const [dir, setDir] = useState<FileSystemDirectoryHandle | null>(null);
  const [entries, setEntries] = useState<DateEntryWithMeta[]>([]);
  const [tab, setTab] = useState<Tab>('horizon');
  const [view, setView] = useState<View>('tab');
  const [editing, setEditing] = useState<DateEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (handle: FileSystemDirectoryHandle) => {
    const raw = await readAllEntries(handle);
    const enriched = raw.map((e) => enrichDate(e));
    setEntries(sortDates(enriched));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const saved = await loadHandle();
        if (saved && (await verifyPermission(saved))) {
          setDir(saved);
          await refresh(saved);
        }
      } catch {
        // Permission denied or handle expired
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
    setView('tab');
    setEditing(null);
  };

  const handleDelete = async (fileName: string) => {
    if (!dir) return;
    await deleteEntry(dir, fileName);
    await refresh(dir);
    setView('tab');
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
    setView('tab');
    setEditing(null);
  };

  if (loading) {
    return <div class="loading">Loading…</div>;
  }

  if (!dir) {
    return <FolderPicker onPick={handlePickFolder} />;
  }

  if (view === 'form') {
    return (
      <DateForm
        entry={editing}
        onSave={handleSave}
        onDelete={editing ? () => handleDelete(editing.fileName) : undefined}
        onCancel={handleCancel}
      />
    );
  }

  return (
    <div>
      <header class="app-header">
        <h1 class="app-title">Horizon</h1>
        <button class="btn-primary btn-sm" onClick={handleAdd} aria-label="Add new date">
          + New
        </button>
      </header>

      {tab === 'horizon' && (
        <HorizonView entries={entries} onEdit={handleEdit} />
      )}

      {tab === 'list' && (
        <div class="list-container">
          <ListView entries={entries} onEdit={handleEdit} />
        </div>
      )}

      {tab === 'settings' && (
        <Settings onPickFolder={handlePickFolder} />
      )}

      <BottomNav active={tab} onNavigate={setTab} />
    </div>
  );
}
