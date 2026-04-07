/**
 * Time display utilities — UTC everywhere, IST at display layer only.
 * Single source of truth for all time formatting in the PWA.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';

/** Full date + time in IST, 12-hour clock. Returns '—' for any invalid input. */
export const formatIST = (dateString: string | Date | null | undefined): string => {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/** Date only in IST. E.g. "18/03/2026" */
export const formatISTDateOnly = (dateString: string | Date | null | undefined): string => {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
  });
};
