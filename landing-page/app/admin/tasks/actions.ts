"use server";

import { createRecord, deleteRecord, listRecords, signedInEmail, updateRecord } from "../../account/data";
import { isAdminEmail } from "../data";
import type { TaskRow } from "../data";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

async function isManager() {
  const email = await signedInEmail();
  return Boolean(email && isAdminEmail(email));
}

// Changing a task sends nothing to anyone. WF16 only opens and closes restock tasks by the stock level.
export async function setTaskDone(recordId: string, done: boolean): Promise<Result<string>> {
  if (!(await isManager())) return { ok: false, error: "אין הרשאה לעדכן משימות." };
  if (!/^rec[A-Za-z0-9]{14}$/.test(recordId)) return { ok: false, error: "המשימה לא נמצאה." };
  try {
    const record = await updateRecord("Tasks", recordId, { Status: done ? "Done" : "Open" });
    return { ok: true, value: String(record.fields?.Status ?? (done ? "Done" : "Open")) };
  } catch {
    return { ok: false, error: "העדכון לא נשמר. נסו שוב." };
  }
}

export async function addTask(title: string): Promise<Result<TaskRow>> {
  if (!(await isManager())) return { ok: false, error: "אין הרשאה להוסיף משימות." };
  const clean = title.replace(/\s+/g, " ").trim();
  if (clean.length < 2 || clean.length > 200) return { ok: false, error: "כתבו משימה באורך 2 עד 200 תווים." };
  try {
    const record = await createRecord("Tasks", { Title: clean, Status: "Open" });
    return { ok: true, value: { id: String(record.id ?? ""), title: String(record.fields?.Title ?? clean), status: String(record.fields?.Status ?? "Open") } };
  } catch {
    return { ok: false, error: "המשימה לא נשמרה. נסו שוב." };
  }
}

// Deletes finished tasks for good. Open tasks are never deleted, even if asked.
export async function deleteDoneTasks(recordIds: string[]): Promise<Result<string[]>> {
  if (!(await isManager())) return { ok: false, error: "אין הרשאה למחוק משימות." };
  const wanted = [...new Set(recordIds)].filter((id) => /^rec[A-Za-z0-9]{14}$/.test(id)).slice(0, 100);
  if (!wanted.length) return { ok: false, error: "לא נבחרו משימות." };
  try {
    const done = new Set((await listRecords("Tasks")).filter((record) => record.fields?.Status === "Done").map((record) => String(record.id)));
    const results = await Promise.allSettled(wanted.filter((id) => done.has(id)).map(async (id) => { await deleteRecord("Tasks", id); return id; }));
    const deleted = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
    return { ok: true, value: deleted };
  } catch {
    return { ok: false, error: "המחיקה לא בוצעה. נסו שוב." };
  }
}
