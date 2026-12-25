// Story 6.22c — a calendar date from the server (it IS an Indian day already) in words. ⛔ Shifted through a time zone.

const words = (locale: string, options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  return (ymd: string): string => format.format(new Date(`${ymd}T00:00:00.000Z`));
};
export const dayWords = words('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
/** For the call: read aloud, so the month is a whole word; the digits stay the ones the operator reads everywhere else. */
export const dayWordsHi = words('hi-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
