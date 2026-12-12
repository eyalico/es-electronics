import { loadLeadsAndTasks } from "../data";
import LeadsBoard from "./LeadsBoard";
import TasksPanel from "./TasksPanel";

export default async function LeadsPage() {
  let data: Awaited<ReturnType<typeof loadLeadsAndTasks>> | null = null;
  try { data = await loadLeadsAndTasks(); } catch { data = null; }

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">ניהול</p><h1>לידים ומשימות</h1><p className="adm-lead">פניות מהאתר ומשימות הצוות</p></div>
      <div className={`adm-live${data ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{data ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {data ? <div className="adm-grid">
      <div className="adm-span2"><LeadsBoard leads={data.leads} /></div>
      <TasksPanel tasks={data.tasks} />
    </div> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון לידים ומשימות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
