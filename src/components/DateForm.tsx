import { useState } from 'preact/hooks';
import type { DateEntry, DateType, Recurrence, Importance } from '../lib/types';

interface DateFormProps {
  entry: DateEntry | null;
  onSave: (entry: DateEntry, originalFileName?: string) => Promise<void>;
  onDelete?: () => void;
  onCancel: () => void;
}

const EMPTY: DateEntry = {
  title: '',
  type: 'event',
  date: new Date().toISOString().slice(0, 10),
  recurring: 'none',
  tags: [],
  importance: 'normal',
  notify: 7,
  body: '',
  fileName: '',
};

export function DateForm({ entry, onSave, onDelete, onCancel }: DateFormProps) {
  const isEdit = !!entry;
  const [form, setForm] = useState<DateEntry>(entry ?? { ...EMPTY });
  const [tagInput, setTagInput] = useState(form.tags.join(', '));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof DateEntry>(key: K, value: DateEntry[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const toSave = { ...form, tags };
    try {
      await onSave(toSave, isEdit ? entry!.fileName : undefined);
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  return (
    <form class="date-form" onSubmit={handleSubmit}>
      <div class="form-header">
        <button type="button" class="btn-secondary btn-sm" onClick={onCancel}>
          Cancel
        </button>
        <h2 class="form-title">{isEdit ? 'Edit' : 'New date'}</h2>
        <button type="submit" class="btn-primary btn-sm">
          Save
        </button>
      </div>

      <div class="form-field">
        <label for="title">Title</label>
        <input
          id="title"
          type="text"
          value={form.title}
          onInput={(e) => set('title', (e.target as HTMLInputElement).value)}
          required
          placeholder="Dad's 70th"
        />
      </div>

      <div class="form-field">
        <label for="type">Type</label>
        <select
          id="type"
          value={form.type}
          onChange={(e) =>
            set('type', (e.target as HTMLSelectElement).value as DateType)
          }
        >
          <option value="birthday">Birthday</option>
          <option value="anniversary">Anniversary</option>
          <option value="event">Event</option>
          <option value="deadline">Deadline</option>
        </select>
      </div>

      <div class="form-field">
        <label for="date">Date</label>
        <input
          id="date"
          type="date"
          value={form.date}
          onInput={(e) => set('date', (e.target as HTMLInputElement).value)}
          required
        />
      </div>

      <div class="form-field">
        <label for="recurring">Recurring</label>
        <select
          id="recurring"
          value={form.recurring}
          onChange={(e) =>
            set(
              'recurring',
              (e.target as HTMLSelectElement).value as Recurrence
            )
          }
        >
          <option value="none">None</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <div class="form-field">
        <label for="importance">Importance</label>
        <select
          id="importance"
          value={form.importance}
          onChange={(e) =>
            set(
              'importance',
              (e.target as HTMLSelectElement).value as Importance
            )
          }
        >
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
      </div>

      <div class="form-field">
        <label for="notify">Notify (days before)</label>
        <input
          id="notify"
          type="number"
          min="0"
          max="365"
          value={form.notify}
          onInput={(e) =>
            set('notify', parseInt((e.target as HTMLInputElement).value) || 0)
          }
        />
      </div>

      <div class="form-field">
        <label for="tags">Tags (comma-separated)</label>
        <input
          id="tags"
          type="text"
          value={tagInput}
          onInput={(e) => setTagInput((e.target as HTMLInputElement).value)}
          placeholder="family, milestone"
        />
      </div>

      <div class="form-field">
        <label for="notes">Notes</label>
        <textarea
          id="notes"
          value={form.body}
          onInput={(e) => set('body', (e.target as HTMLTextAreaElement).value)}
          placeholder="Optional notes…"
        />
      </div>

      {isEdit && onDelete && (
        <div class="form-delete">
          {confirmDelete ? (
            <div class="delete-confirm">
              <span>Delete this date?</span>
              <button type="button" class="btn-danger btn-sm" onClick={onDelete}>
                Yes, delete
              </button>
              <button
                type="button"
                class="btn-secondary btn-sm"
                onClick={() => setConfirmDelete(false)}
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              class="btn-danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          )}
        </div>
      )}
    </form>
  );
}
