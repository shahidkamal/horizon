import type { DateEntryWithMeta } from '../lib/types';
import { formatCountdown } from '../lib/dates';

interface ListViewProps {
  entries: DateEntryWithMeta[];
  onEdit: (entry: DateEntryWithMeta) => void;
}

const TYPE_LABELS: Record<string, string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  event: 'Event',
  deadline: 'Deadline',
};

/**
 * Compute font size based on proximity.
 * Range: 0.95rem (far) → 1.35rem (imminent)
 */
function proximitySize(daysUntil: number): string {
  if (daysUntil < 0) return '0.9rem';
  const clamped = Math.min(Math.max(daysUntil, 0), 365);
  // Inverse: closer = bigger
  const t = 1 - clamped / 365;
  const size = 0.95 + t * 0.4; // 0.95 → 1.35
  return `${size.toFixed(2)}rem`;
}

/**
 * Compute brightness/opacity based on importance.
 * low = muted, normal = standard, high = full brightness
 */
function importanceOpacity(importance: string): number {
  switch (importance) {
    case 'low':
      return 0.55;
    case 'high':
      return 1;
    default:
      return 0.8;
  }
}

export function ListView({ entries, onEdit }: ListViewProps) {
  if (entries.length === 0) {
    return (
      <div class="empty-state">
        <p>No dates yet.</p>
        <p class="empty-state-hint">
          Tap <strong>+</strong> to add your first date.
        </p>
      </div>
    );
  }

  const upcoming = entries.filter((e) => !e.isPast);
  const past = entries.filter((e) => e.isPast);

  return (
    <div class="list-view">
      {upcoming.map((entry) => (
        <DateRow key={entry.fileName} entry={entry} onEdit={onEdit} />
      ))}

      {past.length > 0 && (
        <>
          <div class="past-divider">
            <span>Past</span>
          </div>
          {past.map((entry) => (
            <DateRow key={entry.fileName} entry={entry} onEdit={onEdit} past />
          ))}
        </>
      )}
    </div>
  );
}

interface DateRowProps {
  entry: DateEntryWithMeta;
  onEdit: (entry: DateEntryWithMeta) => void;
  past?: boolean;
}

function DateRow({ entry, onEdit, past }: DateRowProps) {
  const opacity = past ? 0.4 : importanceOpacity(entry.importance);
  const fontSize = past ? '0.9rem' : proximitySize(entry.daysUntil);

  const ageLabel =
    entry.turnsAge !== null ? ` · turns ${entry.turnsAge}` : '';

  return (
    <button
      class={`date-row ${entry.isWithinNotifyWindow ? 'date-row--notify' : ''}`}
      style={{ opacity, fontSize }}
      onClick={() => onEdit(entry)}
    >
      <div class="date-row-main">
        <span class="date-row-title">{entry.title}</span>
        <span class="date-row-countdown">
          {formatCountdown(entry.daysUntil, entry.nextDate)}
          {ageLabel}
        </span>
      </div>
      <span class="date-row-type">{TYPE_LABELS[entry.type]}</span>
    </button>
  );
}
