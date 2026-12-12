import { loadLeadsAndTasks } from "../data";
import LeadsBoard from "./LeadsBoard";
import { STALE_DAYS, ageInDays } from "./age";
import TasksPanel from "./TasksPanel";

const ACTIVE = ["New", "Ready", "Contacted", "Replied"];

export default async function LeadsPage() {
  let data: Awaited<ReturnType<typeof loadLeadsAndTasks>> | null = null;
  try { data = await loadLeadsAndTasks(); } catch { data = null; }

  const active = data?.leads.filter((lead) => ACTIVE.includes(lead.status)) ?? [];
  const replied = active.filter((lead) => lead.status === "Replied").length;
  const emailed = data?.leads.filter((lead) => lead.status === "Contacted" || lead.status === "Replied").length ?? 0;
  const stale = active.filter((lead) => lead.status !== "Replied" && ageInDays(lead.created) >= STALE_DAYS).length;
  const openTasks = data?.tasks.filter((task) => task.status !== "Done").length ?? 0;

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">לידים ומשימות</p><h1>{data ? `${active.length} לידים בתהליך` : "לידים ומשימות"}</h1>
        <p className="adm-lead">{!data ? "פניות מהאתר ומשימות הצוות" : replied ? `${replied === 1 ? "ליד אחד השיב ומחכה" : `${replied} לידים השיבו ומחכים`} לשיחה ממך.` : stale ? `${stale} לידים מחכים יותר מ־${STALE_DAYS} ימים.` : "אין ליד שמחכה לך כרגע."}</p></div>
      <div className={`adm-live${data ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{data ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {data ? <>
      <section className="adm-stats" aria-label="סיכום לידים">
        <div className="adm-stat is-main"><span>שיעור מענה</span><b>{emailed ? `${Math.round((replied / emailed) * 100)}%` : "—"}</b><small>{replied} השיבו מתוך {emailed} שקיבלו מייל</small></div>
        <div className="adm-stat"><span>לידים בתהליך</span><b>{active.length}</b><small>מתוך {data.leads.length} פניות</small></div>
        <div className={`adm-stat${stale ? " is-warn" : ""}`}><span>מחכים מעל {STALE_DAYS} ימים</span><b>{stale}</b><small>{stale ? "מסומנים בכתום בלוח" : "אין עיכובים"}</small></div>
        <div className="adm-stat"><span>משימות פתוחות</span><b>{openTasks}</b><small>{data.tasks.length - openTasks} הושלמו</small></div>
      </section>
      <LeadsBoard leads={data.leads} />
      <TasksPanel tasks={data.tasks} />
    </> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון לידים ומשימות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
