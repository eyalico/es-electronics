"use server";

import { listRecords, signedInEmail, updateRecord } from "../../account/data";
import { isAdminEmail } from "../data";

type Result = { ok: true; status: string; expectedDate?: string } | { ok: false; error: string };

// The only moves a manager can make. "Sent" makes Airtable add the ordered quantities to stock.
const NEXT: Record<string, string[]> = { Draft: ["Approved", "Cancelled"], Approved: ["Sent", "Cancelled"] };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

async function managerEmail(): Promise<string | null> {
  const email = await signedInEmail();
  return email && isAdminEmail(email) ? email : null;
}

export async function setPurchaseStatus(orderId: string, next: string): Promise<Result> {
  const email = await managerEmail();
  if (!email) return { ok: false, error: "אין הרשאה לעדכן הזמנות רכש." };
  if (!/^rec[A-Za-z0-9]{14}$/.test(orderId)) return { ok: false, error: "ההזמנה לא נמצאה." };
  try {
    const [orders, suppliers] = await Promise.all([listRecords("Purchase Orders"), listRecords("Suppliers")]);
    const order = orders.find((record) => record.id === orderId);
    if (!order) return { ok: false, error: "ההזמנה לא נמצאה." };
    const current = String(order.fields?.Status ?? "Draft");
    if (!(NEXT[current] ?? []).includes(next)) return { ok: false, error: "ההזמנה כבר עודכנה. רעננו את הדף." };
    const payload: Record<string, unknown> = { Status: next };
    if (next === "Approved") payload.ApprovedBy = email;
    if (next === "Sent") {
      // The supplier's lead time sets the expected date, so late orders are flagged.
      const supplierId = Array.isArray(order.fields?.Supplier) ? String(order.fields.Supplier[0]) : "";
      const days = Number(suppliers.find((record) => record.id === supplierId)?.fields?.["Lead Time (days)"] ?? 0) || 7;
      const expected = new Date(`${today()}T12:00:00Z`);
      expected.setUTCDate(expected.getUTCDate() + days);
      payload.OrderDate = today();
      payload.ExpectedDate = expected.toISOString().slice(0, 10);
    }
    const saved = await updateRecord("Purchase Orders", orderId, payload);
    return { ok: true, status: String(saved.fields?.Status ?? next), expectedDate: payload.ExpectedDate as string | undefined };
  } catch {
    return { ok: false, error: "העדכון לא נשמר. נסו שוב." };
  }
}

// Quantities can change only while the order is still a draft.
export async function setLineQuantity(lineId: string, quantity: number): Promise<{ ok: true; quantity: number } | { ok: false; error: string }> {
  if (!(await managerEmail())) return { ok: false, error: "אין הרשאה לעדכן הזמנות רכש." };
  if (!/^rec[A-Za-z0-9]{14}$/.test(lineId)) return { ok: false, error: "השורה לא נמצאה." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return { ok: false, error: "הכמות צריכה להיות מספר שלם בין 1 ל־999." };
  try {
    const line = (await listRecords("Purchase Order Lines")).find((record) => record.id === lineId);
    const status = line?.fields?.POStatus;
    if (!line || String(Array.isArray(status) ? status[0] : status) !== "Draft") return { ok: false, error: "אפשר לשנות כמות רק בטיוטה." };
    const saved = await updateRecord("Purchase Order Lines", lineId, { Quantity: quantity });
    return { ok: true, quantity: Number(saved.fields?.Quantity ?? quantity) };
  } catch {
    return { ok: false, error: "הכמות לא נשמרה. נסו שוב." };
  }
}
