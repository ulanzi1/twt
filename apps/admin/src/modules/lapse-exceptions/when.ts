/** A moment, Indian time. Its own file (Story 6.43): the refusal block and the decisions list are drawn by two pages, and ⛔ one may import the other's page. */
export function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}
