import { z } from 'zod';

export const ReportPeriodSchema = z.object({
  year: z.string().regex(/^\d{4}$/, 'Rok musi składać się z czterech cyfr.'),
  month: z.string().regex(/^(0[1-9]|1[0-2])$/, 'Podaj miesiąc od 01 do 12.'),
});

export function parseReportPeriod(year: unknown, month: unknown) {
  return ReportPeriodSchema.safeParse({
    year,
    month: typeof month === 'string' ? month.padStart(2, '0') : month,
  }).data;
}
