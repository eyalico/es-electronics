import { loadLeadsAndTasks } from "../data";
import LeadsBoard from "./LeadsBoard";
import { STALE_DAYS, ageInDays, stageOf } from "./age";

const ACTIVE = ["New", "Ready", "Contacted", "Replied"];

export default async function LeadsPage() {
  let data: Awaited<ReturnType<typeof loadLeadsAndTasks>> | null = null;
  try { data = await loadLeadsAndTasks(); } catch { data = null; }

  const active = data?.leads.filter((lead) => ACTIVE.includes(stageOf(lead))) ?? [];
  const won = data?.leads.filter((lead) => stageOf(lead) === "Won").length ?? 0;
  const replied = active.filter((lead) => lead.status === "Replied").length;
  const emailed = data?.leads.filter((lead) => ["Contacted", "Replied", "Won"].includes(lead.status)).length ?? 0;
  const repliedAll = data?.leads.filter((lead) => lead.status === "Replied").length ?? 0;
  const stale = active.filter((lead) => lead.status !== "Replied" && ageInDays(lead.created) >= STALE_DAYS).length;
  const offPath = data?.leads.filter((lead) => lead.status === "Duplicate" || lead.status === "Missing Data").length ?? 0;

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">לידים</p><h1>{data ? (active.length === 1 ? "ליד אחד בתהליך" : `${active.length} לידים בתהליך`) : "לידים"}</h1>
        <p className="adm-lead">{!data ? "פניות מהאתר, משלב לשלב" : summary(stale, replied, won)}</p></div>
      <div className={`adm-live${data ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{data ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {data ? <>
      <section className="adm-stats" aria-label="סיכום לידים">
        <div className="adm-stat is-main"><span>שיעור המרה</span><b>{active.length + won ? `${Math.round((won / (active.length + won)) * 100)}%` : "—"}</b><small>{won} מתוך {active.length + won} לידים הזמינו מהחנות</small></div>
        <div className="adm-stat"><span>שיעור מענה</span><b>{emailed ? `${Math.round((repliedAll / emailed) * 100)}%` : "—"}</b><small>{repliedAll} השיבו מתוך {emailed} שקיבלו מייל</small></div>
        <div className={`adm-stat${stale ? " is-warn" : ""}`}><span>מחכים מעל {STALE_DAYS} ימים</span><b>{stale}</b><small>{stale ? "מסומנים בכתום בלוח" : "אין עיכובים"}</small></div>
        <div className="adm-stat"><span>מחוץ למסלול</span><b>{offPath}</b><small>כפולים או חסרי פרטים</small></div>
      </section>
      <LeadsBoard leads={data.leads} />
    </> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון לידים</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}

// The AI already answers every reply (WF4b), so a reply is good news, not a job for the manager.
function summary(stale: number, replied: number, won: number): string {
  const wonText = won ? ` ${won === 1 ? "ליד אחד כבר הזמין" : `${won} לידים כבר הזמינו`} מהחנות.` : "";
  return (base(stale, replied) + wonText).trim();
}

function base(stale: number, replied: number): string {
  const repliedText = replied === 1 ? "ליד אחד ענה למייל, וה-AI כבר השיב לו" : `${replied} לידים ענו למייל, וה-AI כבר השיב להם`;
  if (stale) return `${stale === 1 ? "ליד אחד מחכה" : `${stale} לידים מחכים`} יותר מ־${STALE_DAYS} ימים בלי מענה.${replied ? ` ${repliedText}.` : ""}`;
  if (replied) return `${repliedText}.`;
  return "אין ליד שמחכה כרגע.";
}
