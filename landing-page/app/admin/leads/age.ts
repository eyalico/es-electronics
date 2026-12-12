// A lead still waiting after this many days gets a warning on its card.
export const STALE_DAYS = 3;

export function ageInDays(value: string): number {
  if (!value) return 0;
  const created = new Date(value).getTime();
  return Number.isNaN(created) ? 0 : Math.max(0, Math.floor((Date.now() - created) / 864e5));
}
