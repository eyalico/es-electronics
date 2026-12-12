"use client";

import { useMemo, useState } from "react";
import type { LeadRow } from "../data";

// The n8n flow moves each lead along this path; the manager only watches it here.
const PIPELINE = [
  { key: "New", label: "חדש", hint: "נקלט מהאתר" },
  { key: "Ready", label: "מוכן לפנייה", hint: "עבר בדיקת כפילויות" },
  { key: "Contacted", label: "נשלח מייל", hint: "AI ניסח ושלח הצעה" },
  { key: "Replied", label: "השיב", hint: "הלקוח ענה למייל" },
];
const SIDE = [{ key: "Duplicate", label: "כפול" }, { key: "Missing Data", label: "חסרים פרטים" }];
const LABEL: Record<string, string> = Object.fromEntries([...PIPELINE, ...SIDE].map((stage) => [stage.key, stage.label]));
const TYPE: Record<string, string> = { Private: "פרטי", Business: "עסקי", B2C: "פרטי", B2B: "עסקי" };
const day = (value: string) => value ? new Date(value).toLocaleDateString("he-IL", { day: "numeric", month: "short", timeZone: "Asia/Jerusalem" }) : "";

export default function LeadsBoard({ leads }: { leads: LeadRow[] }) {
  const [stage, setStage] = useState("all");
  const count = (key: string) => leads.filter((lead) => lead.status === key).length;
  const shown = useMemo(() => stage === "all" ? leads : leads.filter((lead) => lead.status === stage), [leads, stage]);

  return <section className="adm-card">
    <div className="adm-card-head"><div><h2>לידים</h2><p>הסטטוס מתעדכן אוטומטית על ידי האוטומציות ב־n8n</p></div>
      {stage !== "all" && <button type="button" className="adm-more adm-link-button" onClick={() => setStage("all")}>הצגת כל הלידים ({leads.length})</button>}</div>

    <ol className="adm-pipeline" aria-label="שלבי הטיפול בליד">
      {PIPELINE.map((item) => <li key={item.key}><button type="button" className={stage === item.key ? "is-on" : undefined} aria-pressed={stage === item.key} onClick={() => setStage(stage === item.key ? "all" : item.key)}>
        <strong>{count(item.key)}</strong><span>{item.label}</span><small>{item.hint}</small></button></li>)}
    </ol>
    <div className="adm-filters adm-side-stages" role="group" aria-label="לידים מחוץ לתהליך">
      {SIDE.map((item) => <button type="button" key={item.key} className={stage === item.key ? "is-on" : undefined} aria-pressed={stage === item.key} onClick={() => setStage(stage === item.key ? "all" : item.key)}>{item.label} <b>{count(item.key)}</b></button>)}
    </div>

    {shown.length === 0 ? <p className="adm-empty">אין לידים בשלב הזה.</p> : <ul className="adm-lead-list">
      {shown.map((lead) => <li key={lead.id || lead.email}>
        <span className="adm-avatar" aria-hidden="true">{(lead.name || "?").slice(0, 1)}</span>
        <div className="adm-lead-main">
          <b>{lead.name || "ללא שם"}{lead.company && <small> · {lead.company}</small>}</b>
          <span><span className="adm-ltr">{lead.product || "ללא מוצר"}</span>{lead.type && ` · ${TYPE[lead.type] ?? lead.type}`}</span>
          {lead.email && <a href={`mailto:${lead.email}`} dir="ltr">{lead.email}</a>}
        </div>
        <div className="adm-lead-side"><span className={`adm-pill adm-stage-${lead.status.replace(/\s+/g, "-").toLowerCase()}`}>{LABEL[lead.status] ?? lead.status}</span><small>{day(lead.created)}</small></div>
      </li>)}
    </ul>}
  </section>;
}
