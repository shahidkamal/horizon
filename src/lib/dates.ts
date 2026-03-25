import type { DateEntry, DateEntryWithMeta } from './types';

/**
 * Compute the next occurrence and metadata for a date entry.
 */
export function enrichDate(entry: DateEntry, now: Date = new Date()): DateEntryWithMeta {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [year, month, day] = entry.date.split('-').map(Number);
  const originalDate = new Date(year, month - 1, day);

  let nextDate: Date;
  let turnsAge: number | null = null;

  if (entry.recurring === 'yearly') {
    // Try this year first
    const thisYear = new Date(today.getFullYear(), month - 1, day);
    if (thisYear >= today) {
      nextDate = thisYear;
    } else {
      nextDate = new Date(today.getFullYear() + 1, month - 1, day);
    }

    if (entry.type === 'birthday' && year > 0) {
      turnsAge = nextDate.getFullYear() - year;
    }
  } else {
    nextDate = originalDate;
  }

  const diffMs = nextDate.getTime() - today.getTime();
  const daysUntil = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const isPast = daysUntil < 0;
  const isWithinNotifyWindow = !isPast && daysUntil <= entry.notify;

  return {
    ...entry,
    nextDate,
    daysUntil,
    turnsAge,
    isWithinNotifyWindow,
    isPast,
  };
}

/**
 * Sort: upcoming dates by proximity (soonest first), past non-recurring at the end.
 */
export function sortDates(dates: DateEntryWithMeta[]): DateEntryWithMeta[] {
  const upcoming = dates.filter((d) => !d.isPast);
  const past = dates.filter((d) => d.isPast);

  upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
  past.sort((a, b) => b.daysUntil - a.daysUntil); // most recent first

  return [...upcoming, ...past];
}

/**
 * Natural language countdown.
 * Avoids exact numbers where possible; uses soft phrasing.
 */
export function formatCountdown(days: number): string {
  if (days < 0) {
    const absDays = Math.abs(days);
    if (absDays === 1) return 'yesterday';
    if (absDays < 7) return `${absDays} days ago`;
    if (absDays < 14) return 'about a week ago';
    if (absDays < 30) {
      const weeks = Math.round(absDays / 7);
      return `about ${weeks} weeks ago`;
    }
    if (absDays < 60) return 'about a month ago';
    const months = Math.round(absDays / 30);
    return `about ${months} months ago`;
  }

  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === 2) return 'in a couple of days';
  if (days <= 5) return 'in a few days';
  if (days <= 9) return 'in about a week';
  if (days <= 13) return 'just under two weeks';
  if (days === 14) return 'in two weeks';
  if (days <= 18) return 'just over two weeks';
  if (days <= 24) return 'in about three weeks';
  if (days <= 35) return 'in about a month';
  if (days <= 50) return 'just under two months';
  if (days <= 70) return 'in about two months';
  if (days <= 95) return 'in about three months';
  if (days <= 140) return 'in about four months';
  if (days <= 200) return 'in about six months';
  if (days <= 300) return 'in about nine months';
  if (days <= 350) return 'in about a year';
  return 'over a year away';
}

/**
 * Generate a slug filename from a title and date.
 */
export function slugify(title: string, date: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug}-${date}.md`;
}
