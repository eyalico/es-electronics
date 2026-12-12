import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type ErpRecord = { id?: string; fields?: Record<string, unknown> };

export async function signedInEmail(): Promise<string | null> {
  const secret = process.env.GOOGLE_SESSION_SECRET;
  const raw = (await cookies()).get("google_session")?.value;
  if (!secret || !raw) return null;
  const [payload, signature, extra] = raw.split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "base64url"); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const profile = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: unknown; email?: unknown };
    if (typeof profile.sub !== "string" || typeof profile.email !== "string") return null;
    const email = profile.email.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch { return null; }
}

export async function listRecords(table: string): Promise<ErpRecord[]> {
  const endpoint = process.env.ERP_API_URL;
  if (!endpoint) throw new Error("שירות הנתונים אינו מוגדר");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "1" },
    body: JSON.stringify({ action: "list", table }),
    cache: "no-store",
  });
  const body = await response.json() as { success?: boolean; data?: unknown };
  if (!response.ok || !body.success || !Array.isArray(body.data)) throw new Error("שירות הנתונים אינו זמין");
  return body.data as ErpRecord[];
}

export async function updateRecord(table: string, recordId: string, payload: Record<string, unknown>): Promise<ErpRecord> {
  const endpoint = process.env.ERP_API_URL;
  if (!endpoint) throw new Error("שירות הנתונים אינו מוגדר");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "1" },
    body: JSON.stringify({ action: "update", table, recordId, payload }),
    cache: "no-store",
  });
  const body = await response.json() as { success?: boolean; data?: unknown };
  if (!response.ok || !body.success || !body.data) throw new Error("העדכון לא נשמר");
  return body.data as ErpRecord;
}

// WF13 deletes records only from the Tasks table.
export async function deleteRecord(table: string, recordId: string): Promise<void> {
  const endpoint = process.env.ERP_API_URL;
  if (!endpoint) throw new Error("שירות הנתונים אינו מוגדר");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "1" },
    body: JSON.stringify({ action: "delete", table, recordId }),
    cache: "no-store",
  });
  const body = await response.json() as { success?: boolean; data?: { deleted?: boolean } };
  if (!response.ok || !body.success || !body.data?.deleted) throw new Error("המחיקה לא בוצעה");
}

export async function createRecord(table: string, payload: Record<string, unknown>): Promise<ErpRecord> {
  const endpoint = process.env.ERP_API_URL;
  if (!endpoint) throw new Error("שירות הנתונים אינו מוגדר");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "1" },
    body: JSON.stringify({ action: "create", table, payload }),
    cache: "no-store",
  });
  const body = await response.json() as { success?: boolean; data?: unknown };
  if (!response.ok || !body.success || !body.data) throw new Error("הרשומה לא נשמרה");
  return body.data as ErpRecord;
}
