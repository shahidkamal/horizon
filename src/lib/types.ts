export type DateType = 'birthday' | 'anniversary' | 'event' | 'deadline';
export type Recurrence = 'yearly' | 'none';
export type Importance = 'low' | 'normal' | 'high';

export interface DateEntry {
  title: string;
  type: DateType;
  date: string; // ISO 8601 YYYY-MM-DD
  recurring: Recurrence;
  tags: string[];
  importance: Importance;
  notify: number;
  body: string;
  fileName: string;
}

export interface DateEntryWithMeta extends DateEntry {
  /** Next occurrence date (for recurring) or the original date */
  nextDate: Date;
  /** Days until next occurrence */
  daysUntil: number;
  /** For birthdays with a birth year: the age they'll turn */
  turnsAge: number | null;
  /** Whether within the notify window */
  isWithinNotifyWindow: boolean;
  /** Whether this is a past non-recurring date */
  isPast: boolean;
}
