// A lead still waiting after this many days gets a warning on its card.
export const STALE_DAYS = 3;

export function ageInDays(value: string): number {
  if (!value) return 0;
  const created = new Date(value).getTime();
  return Number.isNaN(created) ? 0 : Math.max(0, Math.floor((Date.now() - created) / 864e5));
}

// Where a lead stands on the board. A lead who ordered from the shop counts as won,
// whatever its email stage says. Duplicates, leads missing data and closed leads stay off the board.
// A lead who got the reminder (WF4c) stays in the emailed column.
export function stageOf(lead: { status: string; purchase: unknown }): string {
  if (lead.status === "Duplicate" || lead.status === "Missing Data") return lead.status;
  if (lead.status === "Won" || lead.purchase) return "Won";
  if (lead.status === "Followed Up") return "Contacted";
  return lead.status;
}
