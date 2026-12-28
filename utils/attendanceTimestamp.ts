import { parseDateTime } from '@internationalized/date';

export function attendanceTimestamp(date: string, time: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return null;
  }
  try {
    return parseDateTime(`${date}T${time}`).toDate('Europe/Warsaw', 'reject').getTime();
  } catch {
    return null;
  }
}
