"use client";

import { useState, useTransition } from "react";
import type { TaskRow } from "../data";
import { addTask, deleteDoneTasks, setTaskDone } from "./actions";

// Statuses other than Open and Done come from older flows; show them in Hebrew.
const TAG: Record<string, string> = { "Connection Verified": "החיבור נבדק", "In Progress": "בטיפול" };
const tasksWord = (count: number) => count === 1 ? "משימה אחת" : `${count} משימות`;

// Ticking a box only selects a task. Nothing is saved until "בוצע" is pressed.
export default function TasksPanel({ tasks }: { tasks: TaskRow[] }) {
  const [rows, setRows] = useState(tasks);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ tasks: TaskRow[]; done: boolean } | null>(null);
  const [doneSelected, setDoneSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const open = rows.filter((task) => task.status !== "Done");
  const done = rows.filter((task) => task.status === "Done");

  const pick = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  // Saves the chosen tasks as done or open, and keeps them so the change can be undone.
  const save = (chosen: TaskRow[], makeDone: boolean) => startTransition(async () => {
    setError(""); setNotice(null); setBusy(makeDone ? "done" : chosen[0]?.id ?? null);
    const results = await Promise.all(chosen.map(async (task) => ({ task, result: await setTaskDone(task.id, makeDone) })));
    const saved = results.filter(({ result }) => result.ok).map(({ task, result }) => ({ ...task, status: result.ok ? result.value : task.status }));
    setRows((current) => current.map((item) => saved.find((task) => task.id === item.id) ?? item));
    setSelected((current) => current.filter((id) => !saved.some((task) => task.id === id)));
    if (saved.length) setNotice({ tasks: chosen.filter((task) => saved.some((item) => item.id === task.id)), done: makeDone });
    if (saved.length < chosen.length) setError(`${tasksWord(chosen.length - saved.length)} לא נשמרו. נסו שוב.`);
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

  const chosen = open.filter((task) => selected.includes(task.id));
  const doneChosen = done.filter((task) => doneSelected.includes(task.id));
  const pickDone = (id: string) => { setConfirming(false); setDoneSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); };

  // Deleting cannot be undone, so it takes a second click to confirm.
  const remove = () => startTransition(async () => {
    setError(""); setNotice(null); setBusy("delete");
    const result = await deleteDoneTasks(doneChosen.map((task) => task.id));
    if (result.ok) {
      setRows((current) => current.filter((task) => !result.value.includes(task.id)));
      setDoneSelected((current) => current.filter((id) => !result.value.includes(id)));
      if (result.value.length < doneChosen.length) setError(`${tasksWord(doneChosen.length - result.value.length)} לא נמחקו. נסו שוב.`);
    } else setError(result.error);
    setConfirming(false); setBusy(null);
  });

  return <section className="adm-card adm-tasks">
    <div className="adm-card-head"><div><h2>משימות</h2><p>{open.length} פתוחות · {done.length} הושלמו</p></div></div>
    <form className="adm-task-form" onSubmit={add}>
      <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="משימה חדשה" aria-label="כותרת משימה חדשה" maxLength={200} />
      <button type="submit" className="adm-save" disabled={pending || title.trim().length < 2}>{busy === "new" ? "מוסיף…" : "הוספה"}</button>
    </form>

    <div className={`adm-task-bar${chosen.length ? " is-active" : ""}`}>
      {chosen.length ? <>
        <span>{chosen.length === 1 ? "נבחרה משימה אחת" : `נבחרו ${chosen.length} משימות`}</span>
        <button type="button" className="adm-done-button" disabled={pending} onClick={() => save(chosen, true)}>{busy === "done" ? "שומר…" : <><span aria-hidden="true">✓</span> בוצע</>}</button>
        <button type="button" className="adm-link-button" disabled={pending} onClick={() => setSelected([])}>ניקוי הבחירה</button>
      </> : <span id="tasks-help">סמנו את המשימות שבוצעו ולחצו &quot;בוצע&quot;. הן יעברו לרשימת &quot;הושלמו&quot;. זה לא שולח הודעות ולא משנה את המלאי.</span>}
    </div>
    {error && <p className="adm-saved is-error" role="alert">{error}</p>}
    <div aria-live="polite">{notice && <p className="adm-task-notice"><span>{notice.tasks.length === 1 ? <>{notice.done ? "סומנה כבוצעה" : "הוחזרה לפתוחות"}: <b>{notice.tasks[0].title}</b></> : notice.done ? `${notice.tasks.length} משימות סומנו כבוצעו` : `${notice.tasks.length} משימות הוחזרו לפתוחות`}</span><button type="button" className="adm-link-button" disabled={pending} onClick={() => save(notice.tasks, !notice.done)}>ביטול</button></p>}</div>

    {open.length > 0 ? <ul className="adm-task-list">{open.map((task) => <li key={task.id} className={selected.includes(task.id) ? "is-picked" : undefined}>
      <label><input type="checkbox" checked={selected.includes(task.id)} disabled={pending} onChange={() => pick(task.id)} aria-describedby="tasks-help" />
        <span>{task.title || "ללא כותרת"}</span></label>
      {task.status !== "Open" && <small className="adm-task-tag">{TAG[task.status] ?? task.status}</small>}
    </li>)}</ul> : <p className="adm-empty">אין משימות פתוחות.</p>}

    {done.length > 0 && <details className="adm-done"><summary>הושלמו ({done.length})</summary>
      <div className={`adm-task-bar is-history${doneChosen.length ? " is-active" : ""}`}>
        {doneChosen.length ? <>
          <span>{confirming ? `למחוק לצמיתות ${tasksWord(doneChosen.length)}? אי אפשר לשחזר.` : doneChosen.length === 1 ? "נבחרה משימה אחת" : `נבחרו ${doneChosen.length} משימות`}</span>
          {confirming
            ? <><button type="button" className="adm-delete-button" disabled={pending} onClick={remove}>{busy === "delete" ? "מוחק…" : "כן, למחוק"}</button>
                <button type="button" className="adm-link-button" disabled={pending} onClick={() => setConfirming(false)}>ביטול</button></>
            : <><button type="button" className="adm-delete-button" disabled={pending} onClick={() => setConfirming(true)}>מחיקה</button>
                <button type="button" className="adm-link-button" disabled={pending} onClick={() => setDoneSelected(doneChosen.length === done.length ? [] : done.map((task) => task.id))}>{doneChosen.length === done.length ? "ניקוי הבחירה" : "בחירת הכול"}</button></>}
        </> : <span id="done-help">סמנו משימות שהושלמו כדי למחוק אותן מההיסטוריה. <button type="button" className="adm-link-button" disabled={pending} onClick={() => setDoneSelected(done.map((task) => task.id))}>בחירת הכול</button></span>}
      </div>
      <ul className="adm-task-list">{done.map((task) => <li key={task.id} className={`is-done${doneSelected.includes(task.id) ? " is-picked" : ""}`}>
      <label className="adm-done-title"><input type="checkbox" checked={doneSelected.includes(task.id)} disabled={pending} onChange={() => pickDone(task.id)} aria-describedby="done-help" /><span aria-hidden="true">✓</span> <span>{task.title || "ללא כותרת"}</span></label>
      <button type="button" className="adm-link-button adm-reopen" disabled={pending} onClick={() => save([task], false)}>{busy === task.id ? "שומר…" : "החזרה לפתוחות"}</button>
    </li>)}</ul></details>}
  </section>;
}
