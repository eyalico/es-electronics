import { loadLeadsAndTasks, type TaskRow } from "../data";
import TasksPanel from "./TasksPanel";

export default async function TasksPage() {
  let tasks: TaskRow[] | null = null;
  try { tasks = (await loadLeadsAndTasks()).tasks; } catch { tasks = null; }
  const open = tasks?.filter((task) => task.status !== "Done").length ?? 0;
  const restock = tasks?.filter((task) => task.status !== "Done" && task.title.startsWith("הזמנת מלאי")).length ?? 0;

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">משימות</p><h1>{tasks ? (open === 1 ? "משימה פתוחה אחת" : `${open} משימות פתוחות`) : "משימות"}</h1>
        <p className="adm-lead">{!tasks ? "משימות הצוות" : open === 0 ? "אין משימות פתוחות. הכול בוצע." : restock ? `${restock === 1 ? "אחת מהן" : `${restock} מהן`} להזמנת מלאי. המשימות האלה נפתחות ונסגרות לבד לפי המלאי.` : "סמנו משימות שבוצעו ולחצו \"בוצע\"."}</p></div>
      <div className={`adm-live${tasks ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{tasks ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {tasks ? <TasksPanel tasks={tasks} /> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון משימות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
