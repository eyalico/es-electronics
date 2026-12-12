"use client";

import { Fragment, useMemo, useState } from "react";
import type { InvoiceRow } from "../data";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (value: string) => value ? new Date(value).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jerusalem" }) : "—";
const whole = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const monthKey = (value: string) => value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 7) : "";
const monthLabel = (key: string) => key ? new Date(`${key}-15T12:00:00Z`).toLocaleDateString("he-IL", { month: "long", year: "numeric" }) : "ללא תאריך";
const STATUS: Record<string, string> = { Generated: "הופקה", Ready: "בהפקה", Draft: "טיוטה" };
const PAYMENT: Record<string, { label: string; tone: string }> = { Paid: { label: "שולמה", tone: "" }, Pending: { label: "ממתינה לתשלום", tone: "is-pending" } };

export default function InvoicesTable({ invoices }: { invoices: InvoiceRow[] }) {
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState("all");

  const payments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const invoice of invoices) counts.set(invoice.payment, (counts.get(invoice.payment) ?? 0) + 1);
    return [...counts.entries()];
  }, [invoices]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return invoices.filter((invoice) => (payment === "all" || invoice.payment === payment)
      && words.every((word) => `${invoice.number} ${invoice.orderId} ${invoice.customer} ${invoice.email}`.toLowerCase().includes(word)))
      // Unpaid invoices first, then newest first.
      .sort((a, b) => Number(a.payment === "Paid") - Number(b.payment === "Paid") || b.created.localeCompare(a.created));
  }, [invoices, query, payment]);

  const sum = (key: "amount" | "vat" | "total") => shown.reduce((total, invoice) => total + invoice[key], 0);
  const unpaid = shown.filter((invoice) => invoice.payment !== "Paid");
  const noPdf = shown.filter((invoice) => !invoice.hasPdf).length;
  const groupOf = (invoice: InvoiceRow) => invoice.payment !== "Paid" ? "unpaid" : monthKey(invoice.created);

  return <>
    <section className="adm-stats adm-stats-invoices" aria-label="סיכום החשבוניות המוצגות">
      <div className="adm-stat is-main adm-split">
        <span>סך הכול כולל מע״מ</span><b>{money.format(sum("total"))}</b>
        <div className="adm-split-bar" aria-hidden="true"><i style={{ flexGrow: sum("amount") || 1 }} /><i style={{ flexGrow: sum("vat") }} /></div>
        <dl><div><dt><em className="is-net" />לפני מע״מ</dt><dd>{money.format(sum("amount"))}</dd></div><div><dt><em className="is-vat" />מע״מ 18%</dt><dd>{money.format(sum("vat"))}</dd></div></dl>
      </div>
      <div className="adm-stat"><span>ממוצע לחשבונית</span><b>{shown.length ? whole.format(sum("total") / shown.length) : "—"}</b><small>{shown.length} חשבוניות</small></div>
      <div className={`adm-stat${unpaid.length ? " is-warn" : ""}`}><span>ממתינות לתשלום</span><b>{unpaid.length}</b><small>{unpaid.length ? whole.format(unpaid.reduce((total, invoice) => total + invoice.total, 0)) : "הכול שולם"}</small></div>
      <div className={`adm-stat${noPdf ? " is-alert" : ""}`}><span>בלי קובץ PDF</span><b>{noPdf}</b><small>{noPdf ? "כדאי לבדוק את ההפקה" : "לכל חשבונית יש קובץ"}</small></div>
    </section>

    <section className="adm-card">
      <div className="adm-toolbar">
        <label className="adm-search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="חיפוש לפי מספר חשבונית, הזמנה או לקוח" aria-label="חיפוש חשבוניות" /></label>
        <div className="adm-filters" role="group" aria-label="סינון לפי מצב תשלום">
          <button type="button" className={payment === "all" ? "is-on" : undefined} aria-pressed={payment === "all"} onClick={() => setPayment("all")}>הכול <b>{invoices.length}</b></button>
          {payments.map(([value, total]) => <button type="button" key={value} className={payment === value ? "is-on" : undefined} aria-pressed={payment === value} onClick={() => setPayment(value)}>{PAYMENT[value]?.label ?? (value || "ללא")} <b>{total}</b></button>)}
        </div>
      </div>

      {shown.length === 0 ? <p className="adm-empty">לא נמצאו חשבוניות שמתאימות לחיפוש.</p> : <table className="adm-table adm-invoices-table">
        <thead><tr><th>חשבונית</th><th>לקוח</th><th>תאריך</th><th>תשלום</th><th className="adm-num">לפני מע״מ</th><th className="adm-num">מע״מ</th><th className="adm-num">סה״כ</th><th>קובץ</th></tr></thead>
        <tbody>{shown.map((invoice, index) => {
          const group = groupOf(invoice);
          const first = index === 0 || groupOf(shown[index - 1]) !== group;
          const rows = first ? shown.filter((other) => groupOf(other) === group) : [];
          return <Fragment key={invoice.number}>
          {first && <tr className="adm-day"><th colSpan={8} scope="rowgroup"><span>{group === "unpaid" ? "ממתינות לתשלום" : monthLabel(group)}</span><small>{rows.length} חשבוניות · {whole.format(rows.reduce((total, other) => total + other.total, 0))}</small></th></tr>}
          <tr className={invoice.payment !== "Paid" ? "adm-row is-waiting" : "adm-row"}>
          <td><span dir="ltr" className="adm-mono adm-cell-main">{invoice.number}</span>{invoice.orderId && <small className="adm-cell-sub">הזמנה <span dir="ltr">{invoice.orderId}</span></small>}</td>
          <td><div className="adm-who"><span aria-hidden="true">{(invoice.customer || "ל").slice(0, 1)}</span><div><b className="adm-cell-main">{invoice.customer || "לקוח"}</b><small className="adm-cell-sub" dir="ltr">{invoice.email}</small></div></div></td>
          <td>{day(invoice.created)}</td>
          <td><span className={`adm-pill ${PAYMENT[invoice.payment]?.tone ?? ""}`}>{PAYMENT[invoice.payment]?.label ?? invoice.payment}</span></td>
          <td className="adm-num adm-light">{money.format(invoice.amount)}</td>
          <td className="adm-num adm-light">{money.format(invoice.vat)}</td>
          <td className="adm-num">{money.format(invoice.total)}</td>
          <td>{invoice.hasPdf ? <a className="adm-pdf" href={`/api/invoices/pdf?number=${encodeURIComponent(invoice.number)}`} target="_blank" rel="noopener noreferrer" aria-label={`פתיחת חשבונית ${invoice.number}`}>PDF ↗</a> : <span className="adm-cell-sub">{STATUS[invoice.status] ?? invoice.status ?? "—"}</span>}</td>
        </tr></Fragment>;
        })}</tbody>
      </table>}
    </section>
  </>;
}
