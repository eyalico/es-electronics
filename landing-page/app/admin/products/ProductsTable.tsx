"use client";

import { useMemo, useState, useTransition } from "react";
import type { ProductRow } from "../data";
import { setStock } from "./actions";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const CATEGORY: Record<string, string> = {
  "Kitchen Appliances": "מטבח", "Home Entertainment": "בידור ביתי", "Climate Control": "אקלים", "Major Appliances": "מוצרי חשמל גדולים",
  "Laundry Appliances": "כביסה", "Cleaning Appliances": "ניקיון", "Smart Home": "בית חכם", "Cooking Appliances": "בישול",
  "Coffee Appliances": "קפה", "Home Appliances": "מוצרי בית", "Garment Care": "טיפול בבגדים",
};
type StockFilter = "all" | "ok" | "low" | "out";
// A full shelf for the bar under each quantity: 20 units or more.
const FULL_SHELF = 20;
const URGENCY = { out: 0, low: 1, ok: 2 } as const;

export default function ProductsTable({ products, lowLimit }: { products: ProductRow[]; lowLimit: number }) {
  const [rows, setRows] = useState(products);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [stock, setStockFilter] = useState<StockFilter>("all");

  const level = (quantity: number): Exclude<StockFilter, "all"> => quantity <= 0 ? "out" : quantity <= lowLimit ? "low" : "ok";
  const categories = useMemo(() => [...new Set(rows.map((row) => row.category).filter(Boolean))].sort((a, b) => (CATEGORY[a] ?? a).localeCompare(CATEGORY[b] ?? b, "he")), [rows]);
  const counts = useMemo(() => ({ all: rows.length, ok: rows.filter((row) => level(row.quantity) === "ok").length, low: rows.filter((row) => level(row.quantity) === "low").length, out: rows.filter((row) => level(row.quantity) === "out").length }), [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((row) => (category === "all" || row.category === category) && (stock === "all" || level(row.quantity) === stock)
      && words.every((word) => `${row.name} ${row.category} ${CATEGORY[row.category] ?? ""}`.toLowerCase().includes(word)))
      .sort((a, b) => URGENCY[level(a.quantity)] - URGENCY[level(b.quantity)] || a.name.localeCompare(b.name));
  }, [rows, query, category, stock]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = shown.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const units = shown.reduce((sum, row) => sum + row.quantity, 0);

  const totalValue = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const totalUnits = rows.reduce((sum, row) => sum + row.quantity, 0);

  return <>
  <section className="adm-stats" aria-label="סיכום מלאי">
    <div className="adm-stat is-main"><span>שווי המלאי</span><b>{money.format(totalValue)}</b><small>לפי מחיר המכירה</small></div>
    <div className="adm-stat"><span>יחידות במלאי</span><b>{totalUnits.toLocaleString("he-IL")}</b><small>ב־{counts.all - counts.out} מוצרים</small></div>
    <button type="button" className={`adm-stat${counts.low ? " is-warn" : ""}`} onClick={() => setStockFilter("low")}><span>מלאי נמוך</span><b>{counts.low}</b><small>{lowLimit} יחידות או פחות</small></button>
    <button type="button" className={`adm-stat${counts.out ? " is-alert" : ""}`} onClick={() => setStockFilter("out")}><span>אזלו</span><b>{counts.out}</b><small>{counts.out ? "להצגת המוצרים ←" : "אין מוצר שאזל"}</small></button>
  </section>
  <section className="adm-card">
    <div className="adm-toolbar">
      <label className="adm-search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="חיפוש מוצר" aria-label="חיפוש מוצרים" /></label>
      <select className="adm-select" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="סינון לפי קטגוריה">
        <option value="all">כל הקטגוריות</option>
        {categories.map((value) => <option key={value} value={value}>{CATEGORY[value] ?? value}</option>)}
      </select>
    </div>
    <div className="adm-filters adm-filters-row" role="group" aria-label="סינון לפי מצב מלאי">
      {([["all", "הכול"], ["ok", "במלאי"], ["low", "מלאי נמוך"], ["out", "אזל"]] as [StockFilter, string][]).map(([key, label]) =>
        <button type="button" key={key} className={stock === key ? "is-on" : undefined} aria-pressed={stock === key} onClick={() => setStockFilter(key)}>{label} <b>{counts[key]}</b></button>)}
    </div>
    <p className="adm-summary" aria-live="polite">{shown.length} מוצרים · {units.toLocaleString("he-IL")} יחידות במלאי · שווי מלאי {money.format(value)}</p>

    {shown.length === 0 ? <p className="adm-empty">לא נמצאו מוצרים שמתאימים לחיפוש.</p> : <table className="adm-table adm-products-table">
      <thead><tr><th>מוצר</th><th>קטגוריה</th><th className="adm-num">מחיר</th><th>מצב המלאי</th><th>עדכון כמות</th></tr></thead>
      <tbody>{shown.map((row) => <ProductLine key={row.id} row={row} state={level(row.quantity)} onSaved={(quantity) => setRows((current) => current.map((item) => item.id === row.id ? { ...item, quantity } : item))} />)}</tbody>
    </table>}
  </section>
  </>;
}

function ProductLine({ row, state, onSaved }: { row: ProductRow; state: "ok" | "low" | "out"; onSaved: (quantity: number) => void }) {
  const [draft, setDraft] = useState(String(row.quantity));
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const parsed = Number(draft);
  const valid = /^\d{1,4}$/.test(draft);
  const changed = valid && parsed !== row.quantity;

  const save = () => startTransition(async () => {
    setMessage(null);
    const result = await setStock(row.id, parsed);
    if (result.ok) { onSaved(result.quantity); setDraft(String(result.quantity)); setMessage({ tone: "ok", text: "נשמר" }); }
    else setMessage({ tone: "error", text: result.error });
  });
  const step = (delta: number) => { setMessage(null); setDraft(String(Math.max(0, Math.min(9999, (valid ? parsed : row.quantity) + delta)))); };

  return <tr className={`adm-prow is-${state}`}>
    <td><div className="adm-product">{row.image ? <img src={row.image} alt="" loading="lazy" /> : <span aria-hidden="true" />}<b className="adm-cell-main" title={row.name}>{row.name}</b></div></td>
    <td>{CATEGORY[row.category] ?? row.category}</td>
    <td className="adm-num">{money.format(row.price)}</td>
    <td><div className={`adm-level is-${state}`}><span>{state === "out" ? "אזל" : state === "low" ? `נשארו ${row.quantity}` : `${row.quantity} יחידות`}</span><i aria-hidden="true"><em style={{ width: `${Math.min(100, (row.quantity / FULL_SHELF) * 100)}%` }} /></i></div></td>
    <td>
      <div className="adm-stepper">
        <button type="button" onClick={() => step(-1)} disabled={pending} aria-label={`הפחתת יחידה מ${row.name}`}>−</button>
        <input inputMode="numeric" value={draft} onChange={(event) => { setMessage(null); setDraft(event.target.value.replace(/\D/g, "").slice(0, 4)); }} onKeyDown={(event) => { if (event.key === "Enter" && changed) save(); }} aria-label={`כמות במלאי של ${row.name}`} aria-invalid={!valid} />
        <button type="button" onClick={() => step(1)} disabled={pending} aria-label={`הוספת יחידה ל${row.name}`}>+</button>
        {changed && <button type="button" className="adm-save" onClick={save} disabled={pending}>{pending ? "שומר…" : "שמירה"}</button>}
        {changed && !pending && <button type="button" className="adm-cancel" onClick={() => setDraft(String(row.quantity))}>ביטול</button>}
        {message && <span className={`adm-saved is-${message.tone}`} role={message.tone === "error" ? "alert" : "status"}>{message.text}</span>}
      </div>
    </td>
  </tr>;
}
