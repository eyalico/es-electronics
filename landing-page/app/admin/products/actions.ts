"use server";

import { signedInEmail, updateRecord } from "../../account/data";
import { isAdminEmail } from "../data";

export type StockResult = { ok: true; quantity: number } | { ok: false; error: string };

// Runs on the server: the manager check is repeated here, because anyone can call an action directly.
export async function setStock(recordId: string, quantity: number): Promise<StockResult> {
  const email = await signedInEmail();
  if (!email || !isAdminEmail(email)) return { ok: false, error: "אין הרשאה לעדכן מלאי." };
  if (!/^rec[A-Za-z0-9]{14}$/.test(recordId)) return { ok: false, error: "המוצר לא נמצא." };
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 9999) return { ok: false, error: "הכמות צריכה להיות מספר שלם בין 0 ל־9999." };
  try {
    const record = await updateRecord("Products", recordId, { StockQuantity: quantity, InStock: quantity > 0 });
    return { ok: true, quantity: Number(record.fields?.StockQuantity ?? quantity) };
  } catch {
    return { ok: false, error: "העדכון לא נשמר. בדקו ששרת האוטומציות פעיל ונסו שוב." };
  }
}
