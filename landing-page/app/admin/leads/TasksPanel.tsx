"use client";

import { useState, useTransition } from "react";
import type { TaskRow } from "../data";
import { addTask, setTaskDone } from "./actions";

// Statuses other than Open and Done come from older flows; show them in Hebrew.
const TAG: Record<string, string> = { "Connection Verified": "החיבור נבדק", "In Progress": "בטיפול" };

export default function TasksPanel({ tasks }: { tasks: TaskRow[] }) {
  const [rows, setRows] = useState(tasks);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ task: TaskRow; done: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const open = rows.filter((task) => task.status !== "Done");
  const done = rows.filter((task) => task.status === "Done");

  const toggle = (task: TaskRow) => startTransition(async () => {
    setError(""); setNotice(null); setBusy(task.id);
    const result = await setTaskDone(task.id, task.status !== "Done");
    if (result.ok) { setRows((current) => current.map((item) => item.id === task.id ? { ...item, status: result.value } : item)); setNotice({ task: { ...task, status: result.value }, done: result.value === "Done" }); }
    else setError(result.error);
    setBusy(null);
  });

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      setError(""); setBusy("new");
      const result = await addTask(title);
      if (result.ok) { setRows((current) => [result.value, ...current]); setTitle(""); }
      else setError(result.error);
      setBusy(null);
    });
  };

  const item = (task: TaskRow) => <li key={task.id} className={task.status === "Done" ? "is-done" : undefined}>
    <label title={task.status === "Done" ? "לחיצה מחזירה את המשימה לפתוחות" : "לחיצה מסמנת שהמשימה בוצעה"}><input type="checkbox" checked={task.status === "Done"} disabled={pending} onChange={() => toggle(task)} aria-describedby="tasks-help" />
      <span>{task.title || "ללא כותרת"}</span></label>
    {busy === task.id ? <small>שומר…</small> : task.status !== "Open" && task.status !== "Done" ? <small className="adm-task-tag">{TAG[task.status] ?? task.status}</small> : <small className="adm-task-hint" aria-hidden="true">{task.status === "Done" ? "החזרה לפתוחות" : "סימון כבוצעה"}</small>}
  </li>;

  return <section className="adm-card adm-tasks">
    <div className="adm-card-head"><div><h2>משימות</h2><p>{open.length} פתוחות · {done.length} הושלמו</p></div></div>
    <p className="adm-tasks-help" id="tasks-help">סמנו <span aria-hidden="true">☑</span> משימה שבוצעה, והיא תעבור לרשימת &quot;הושלמו&quot;. הסימון לא שולח הודעות ולא משנה את המלאי, ואפשר לבטל אותו.</p>
    <form className="adm-task-form" onSubmit={add}>
      <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="משימה חדשה" aria-label="כותרת משימה חדשה" maxLength={200} />
      <button type="submit" className="adm-save" disabled={pending || title.trim().length < 2}>{busy === "new" ? "מוסיף…" : "הוספה"}</button>
    </form>
    {error && <p className="adm-saved is-error" role="alert">{error}</p>}
    <div aria-live="polite">{notice && <p className="adm-task-notice"><span>{notice.done ? "סומנה כבוצעה:" : "הוחזרה לפתוחות:"} <b>{notice.task.title}</b></span><button type="button" className="adm-link-button" disabled={pending} onClick={() => toggle(notice.task)}>ביטול</button></p>}</div>
    {open.length > 0 && <ul className="adm-task-list">{open.map(item)}</ul>}
    {done.length > 0 && <details className="adm-done"><summary>הושלמו ({done.length})</summary><ul className="adm-task-list">{done.map(item)}</ul></details>}
  </section>;
}
