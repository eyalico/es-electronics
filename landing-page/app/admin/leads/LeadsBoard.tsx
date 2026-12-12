import type { LeadRow } from "../data";
import { STALE_DAYS, ageInDays, stageOf } from "./age";

// The n8n flow moves each lead along this path; the manager only watches it here.
// Changing a status by hand would fire those flows and email the customer, so the board is read-only.
const PIPELINE = [
  { key: "New", label: "חדש", hint: "נקלט מהאתר" },
  { key: "Ready", label: "מוכן לפנייה", hint: "עבר בדיקת כפילויות" },
  { key: "Contacted", label: "נשלח מייל", hint: "AI ניסח ושלח הצעה" },
  { key: "Replied", label: "השיב", hint: "ענה למייל, וה-AI השיב לו" },
  { key: "Won", label: "רכש", hint: "הזמין מהחנות אחרי הפנייה" },
];
const SIDE = [{ key: "Duplicate", label: "כפולים" }, { key: "Missing Data", label: "חסרים פרטים" }, { key: "Closed", label: "נסגרו בלי מענה" }];
const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const shortDay = (value: string) => value ? new Date(`${value}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short" }) : "";
const TYPE: Record<string, string> = { Private: "פרטי", Business: "עסקי", B2C: "פרטי", B2B: "עסקי" };
const ageLabel = (days: number) => days === 0 ? "היום" : days === 1 ? "אתמול" : `לפני ${days} ימים`;

export default function LeadsBoard({ leads }: { leads: LeadRow[] }) {
  const side = SIDE.map((stage) => ({ ...stage, leads: leads.filter((lead) => stageOf(lead) === stage.key) })).filter((stage) => stage.leads.length);

  return <section className="adm-card adm-board-card">
    <div className="adm-card-head"><div><h2>מסלול הלידים</h2><p>האוטומציות ב־n8n מעבירות כל ליד משלב לשלב. כאן רק צופים.</p></div></div>
    <div className="adm-board">
      {PIPELINE.map((stage) => {
        const column = leads.filter((lead) => stageOf(lead) === stage.key).sort((a, b) => a.created.localeCompare(b.created));
        return <section key={stage.key} className={`adm-column is-${stage.key.toLowerCase()}`} aria-label={`${stage.label}: ${column.length} לידים`}>
          <header><b>{stage.label}</b><span>{column.length}</span><small>{stage.hint}</small></header>
          {column.length === 0 ? <p className="adm-column-empty">אין לידים בשלב הזה</p> : <ul>{column.map((lead) => <LeadCard key={lead.id || lead.email} lead={lead} waiting={stage.key !== "Replied" && stage.key !== "Won"} />)}</ul>}
        </section>;
      })}
    </div>
    {side.length > 0 && <details className="adm-side-leads"><summary>מחוץ למסלול: {side.map((stage) => `${stage.leads.length} ${stage.label}`).join(" · ")}</summary>
      <ul>{side.flatMap((stage) => stage.leads.map((lead) => <LeadCard key={lead.id || lead.email} lead={lead} tag={stage.label} />))}</ul>
    </details>}
  </section>;
}

function LeadCard({ lead, waiting = false, tag }: { lead: LeadRow; waiting?: boolean; tag?: string }) {
  const days = ageInDays(lead.created);
  const stale = waiting && days >= STALE_DAYS;
  return <li className={`adm-lead-card${stale ? " is-stale" : ""}`}>
    <div className="adm-lead-top"><span className="adm-avatar" aria-hidden="true">{(lead.name || "?").slice(0, 1)}</span>
      <div><b>{lead.name || "ללא שם"}</b>{lead.company && <small>{lead.company}</small>}</div></div>
    <p className="adm-ltr">{lead.product || "ללא מוצר"}</p>
    <div className="adm-lead-meta">
      {tag ? <span className="adm-chip">{tag}</span> : lead.type && <span className="adm-chip">{TYPE[lead.type] ?? lead.type}</span>}
      {lead.status === "Followed Up" && !lead.purchase && <span className="adm-chip is-reminded">נשלחה תזכורת</span>}
      <span className={stale ? "adm-chip is-stale" : "adm-age"}>{stale ? `ממתין ${days} ימים` : ageLabel(days)}</span>
    </div>
    {lead.purchase && <p className="adm-lead-won"><span aria-hidden="true">✓</span> הזמנה <a href="/admin/orders" dir="ltr">{lead.purchase.orderId}</a> · {money.format(lead.purchase.total)} · {shortDay(lead.purchase.date)}</p>}
    {lead.email && <a href={`mailto:${lead.email}`} dir="ltr">{lead.email}</a>}
  </li>;
}
