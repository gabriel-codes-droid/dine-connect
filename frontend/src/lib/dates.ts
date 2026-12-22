export type DateLike = { toDate: () => Date } | Date | string | number | null | undefined;

/** Turns a Firestore timestamp, Date or date string into a Date; null when missing or invalid. */
export function toDate(value: DateLike): Date | null {
  if (!value) return null;
  const date = typeof value === 'object' && 'toDate' in value ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
