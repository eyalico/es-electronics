"use client";

import { useMemo, useState } from "react";
import type { InvoiceRow } from "../data";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (value: string) => value ? new Date(value).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jerusalem" }) : "—";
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
      && words.every((word) => `${invoice.number} ${invoice.orderId} ${invoice.customer} ${invoice.email}`.toLowerCase().includes(word)));
  }, [invoices, query, payment]);

  const sum = (key: "amount" | "vat" | "total") => shown.reduce((total, invoice) => total + invoice[key], 0);

  return <>
    <section className="adm-kpis adm-kpis-3" aria-label="סיכום החשבוניות המוצגות">
      <article className="adm-kpi is-blue"><h2>סה״כ כולל מע״מ</h2><strong>{money.format(sum("total"))}</strong><dl><div><dt>חשבוניות</dt><dd>{shown.length}</dd></div></dl></article>
      <article className="adm-kpi is-green"><h2>לפני מע״מ</h2><strong>{money.format(sum("amount"))}</strong><dl><div><dt>ממוצע לחשבונית</dt><dd>{shown.length ? money.format(sum("amount") / shown.length) : "—"}</dd></div></dl></article>
      <article className="adm-kpi is-violet"><h2>מע״מ</h2><strong>{money.format(sum("vat"))}</strong><dl><div><dt>שיעור</dt><dd>18%</dd></div></dl></article>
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
        <tbody>{shown.map((invoice) => <tr key={invoice.number}>
          <td><span dir="ltr" className="adm-mono adm-cell-main">{invoice.number}</span>{invoice.orderId && <small className="adm-cell-sub">הזמנה <span dir="ltr">{invoice.orderId}</span></small>}</td>
          <td><b className="adm-cell-main">{invoice.customer || "לקוח"}</b><small className="adm-cell-sub" dir="ltr">{invoice.email}</small></td>
          <td>{day(invoice.created)}</td>
          <td><span className={`adm-pill ${PAYMENT[invoice.payment]?.tone ?? ""}`}>{PAYMENT[invoice.payment]?.label ?? invoice.payment}</span></td>
          <td className="adm-num adm-light">{money.format(invoice.amount)}</td>
          <td className="adm-num adm-light">{money.format(invoice.vat)}</td>
          <td className="adm-num">{money.format(invoice.total)}</td>
          <td>{invoice.hasPdf ? <a className="adm-pdf" href={`/api/invoices/pdf?number=${encodeURIComponent(invoice.number)}`} target="_blank" rel="noopener noreferrer" aria-label={`פתיחת חשבונית ${invoice.number}`}>PDF ↗</a> : <span className="adm-cell-sub">{STATUS[invoice.status] ?? invoice.status ?? "—"}</span>}</td>
        </tr>)}</tbody>
      </table>}
    </section>
  </>;
}
