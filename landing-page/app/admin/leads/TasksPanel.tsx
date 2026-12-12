"use client";

import { useState, useTransition } from "react";
import type { TaskRow } from "../data";
import { addTask, setTaskDone } from "./actions";

export default function TasksPanel({ tasks }: { tasks: TaskRow[] }) {
  const [rows, setRows] = useState(tasks);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = rows.filter((task) => task.status !== "Done");
  const done = rows.filter((task) => task.status === "Done");

  const toggle = (task: TaskRow) => startTransition(async () => {
    setError(""); setBusy(task.id);
    const result = await setTaskDone(task.id, task.status !== "Done");
    if (result.ok) setRows((current) => current.map((item) => item.id === task.id ? { ...item, status: result.value } : item));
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
    <label><input type="checkbox" checked={task.status === "Done"} disabled={pending} onChange={() => toggle(task)} />
      <span>{task.title || "ללא כותרת"}</span></label>
    {busy === task.id ? <small>שומר…</small> : task.status !== "Open" && task.status !== "Done" && <small className="adm-task-tag">{task.status}</small>}
  </li>;

  return <section className="adm-card adm-tasks">
    <div className="adm-card-head"><div><h2>משימות</h2><p>{open.length} פתוחות · {done.length} הושלמו</p></div></div>
    <form className="adm-task-form" onSubmit={add}>
      <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="משימה חדשה" aria-label="כותרת משימה חדשה" maxLength={200} />
      <button type="submit" className="adm-save" disabled={pending || title.trim().length < 2}>{busy === "new" ? "מוסיף…" : "הוספה"}</button>
    </form>
    {error && <p className="adm-saved is-error" role="alert">{error}</p>}
    {open.length > 0 && <ul className="adm-task-list">{open.map(item)}</ul>}
    {done.length > 0 && <details className="adm-done"><summary>הושלמו ({done.length})</summary><ul className="adm-task-list">{done.map(item)}</ul></details>}
  </section>;
}
