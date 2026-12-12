"use client";

import { Fragment, useMemo, useState } from "react";
import type { OrderRow } from "../data";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const todayKey = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
function dayGroup(date: string): string {
  if (!date) return "ללא תאריך";
  const today = todayKey();
  const yesterday = new Date(Date.now() - 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  if (date === today) return "היום";
  if (date === yesterday) return "אתמול";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
}
const STEPS = ["התקבלה", "שולמה", "ירדה מהמלאי", "חשבונית הופקה"];
function stepOf(order: OrderRow): number {
  if (order.invoice?.status === "Generated") return 4;
  if (order.status === "Stock Deducted") return 3;
  if (order.status === "Paid") return 2;
  return 1;
}
const day = (date: string) => date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" }) : "—";

const STATUS: Record<string, { label: string; tone: string }> = {
  "Pending Payment": { label: "ממתינה לתשלום", tone: "is-pending" },
  Paid: { label: "שולמה", tone: "is-paid" },
  "Stock Deducted": { label: "נשלחה למלאי", tone: "" },
};
const INVOICE_STATUS: Record<string, string> = { Generated: "הופקה", Ready: "בהפקה", Pending: "ממתינה" };

export default function OrdersTable({ orders }: { orders: OrderRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState<"all" | "lead" | "direct">("all");
  const [open, setOpen] = useState<string | null>(null);

  const statuses = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    return [...counts.entries()];
  }, [orders]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return orders.filter((order) => {
      if (status !== "all" && order.status !== status) return false;
      if (source !== "all" && order.source !== source) return false;
      const haystack = [order.id, order.customer.name, order.customer.email, order.customer.phone, order.invoice?.number, ...order.items.map((item) => item.name)].join(" ").toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [orders, query, status, source]);
  const leadCount = orders.filter((order) => order.source === "lead").length;

  return <section className="adm-card adm-orders">
    <div className="adm-toolbar">
      <label className="adm-search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="חיפוש לפי מספר הזמנה, לקוח, מוצר או חשבונית" aria-label="חיפוש הזמנות" /></label>
      <div className="adm-filters" role="group" aria-label="סינון לפי סטטוס">
        <button type="button" className={status === "all" ? "is-on" : undefined} aria-pressed={status === "all"} onClick={() => setStatus("all")}>הכול <b>{orders.length}</b></button>
        {statuses.map(([value, total]) => <button type="button" key={value} className={status === value ? "is-on" : undefined} aria-pressed={status === value} onClick={() => setStatus(value)}>{STATUS[value]?.label ?? value} <b>{total}</b></button>)}
      </div>
      <div className="adm-filters" role="group" aria-label="סינון לפי מקור ההזמנה">
        {([["all", "כל המקורות", orders.length], ["lead", "מליד", leadCount], ["direct", "ישירה", orders.length - leadCount]] as const).map(([value, label, total]) => <button type="button" key={value} className={source === value ? "is-on" : undefined} aria-pressed={source === value} onClick={() => setSource(value)}>{label} <b>{total}</b></button>)}
      </div>
    </div>
    <p className="adm-summary" aria-live="polite">{shown.length} הזמנות · סה״כ {money.format(shown.reduce((sum, order) => sum + order.total, 0))}</p>

    {shown.length === 0 ? <p className="adm-empty">לא נמצאו הזמנות שמתאימות לחיפוש.</p> : <table className="adm-table adm-orders-table">
      <thead><tr><th>הזמנה</th><th>לקוח</th><th>מוצרים</th><th>תאריך</th><th>סטטוס</th><th className="adm-num">סכום</th><th><span className="adm-sr-only">פרטים</span></th></tr></thead>
      <tbody>{shown.map((order, index) => {
        const expanded = open === order.id;
        const group = dayGroup(order.date);
        const newGroup = index === 0 || dayGroup(shown[index - 1].date) !== group;
        const groupRows = newGroup ? shown.filter((other) => dayGroup(other.date) === group) : [];
        const step = stepOf(order);
        const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
        return <Fragment key={order.id}>
          {newGroup && <tr className="adm-day"><th colSpan={7} scope="rowgroup"><span>{group}</span><small>{groupRows.length} הזמנות · {money.format(groupRows.reduce((sum, other) => sum + other.total, 0))}</small></th></tr>}
          <tr className={`adm-row${expanded ? " is-open" : ""}${order.status === "Pending Payment" ? " is-waiting" : ""}`} onClick={() => setOpen(expanded ? null : order.id)}>
            <td dir="ltr" className="adm-mono">{order.id}</td>
            <td><div className="adm-who"><span aria-hidden="true">{(order.customer.name || "ל").slice(0, 1)}</span><div><b className="adm-cell-main">{order.customer.name || "לקוח"}{order.source === "lead" && <span className="adm-source-tag" title={order.leadName ? `השאיר פרטים בטופס בשם ${order.leadName}` : "השאיר פרטים בטופס"}>מליד</span>}</b><small className="adm-cell-sub" dir="ltr">{order.customer.email}</small></div></div></td>
            <td><span className="adm-cell-main">{order.items[0]?.name ?? "—"}</span>{order.items.length > 1 && <small className="adm-cell-sub">ועוד {order.items.length - 1}</small>}{order.items.length === 1 && units > 1 && <small className="adm-cell-sub">{units} יחידות</small>}</td>
            <td>{day(order.date)}</td>
            <td><span className={`adm-pill ${STATUS[order.status]?.tone ?? ""}`}>{STATUS[order.status]?.label ?? order.status}</span></td>
            <td className="adm-num">{money.format(order.total)}</td>
            <td><button type="button" className="adm-expand" aria-expanded={expanded} aria-label={`${expanded ? "סגירת" : "פתיחת"} פרטי הזמנה ${order.id}`} onClick={(event) => { event.stopPropagation(); setOpen(expanded ? null : order.id); }}>⌄</button></td>
          </tr>
          {expanded && <tr className="adm-detail"><td colSpan={7}>
            <ol className="adm-steps" aria-label="מצב ההזמנה">{STEPS.map((label, stepIndex) => <li key={label} className={stepIndex < step ? "is-done" : undefined} aria-current={stepIndex === step - 1 ? "step" : undefined}><i aria-hidden="true">{stepIndex < step ? "✓" : stepIndex + 1}</i>{label}</li>)}</ol>
            <div className="adm-detail-grid">
            <div><h3>פריטים</h3><ul className="adm-lines">{order.items.map((item, index) => <li key={index}><span>{item.name} × {item.quantity}</span>{item.unitPrice > 0 && <b>{money.format(item.unitPrice * item.quantity)}</b>}</li>)}</ul>
              <p className="adm-lines-total"><span>סה״כ להזמנה</span><b>{money.format(order.total)}</b></p></div>
            <div><h3>לקוח ומשלוח</h3><dl className="adm-facts">
              <div><dt>שם</dt><dd>{order.customer.name || "—"}</dd></div>
              <div><dt>אימייל</dt><dd dir="ltr">{order.customer.email ? <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a> : "—"}</dd></div>
              <div><dt>טלפון</dt><dd dir="ltr">{order.customer.phone ? <a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a> : "—"}</dd></div>
              <div><dt>כתובת</dt><dd>{order.delivery || "—"}</dd></div>
            </dl></div>
            <div><h3>תשלום וחשבונית</h3><dl className="adm-facts">
              <div><dt>אמצעי תשלום</dt><dd>{order.payment || "—"}</dd></div>
              <div><dt>חשבונית</dt><dd>{order.invoice ? <><span dir="ltr">{order.invoice.number}</span> · {INVOICE_STATUS[order.invoice.status] ?? order.invoice.status}</> : "טרם הופקה"}</dd></div>
            </dl>{order.invoice?.hasPdf && <a className="adm-button adm-button-small" href={`/api/invoices/pdf?number=${encodeURIComponent(order.invoice.number)}`} target="_blank" rel="noopener noreferrer">פתיחת החשבונית (PDF)</a>}</div>
          </div></td></tr>}
        </Fragment>;
      })}</tbody>
    </table>}
  </section>;
}
