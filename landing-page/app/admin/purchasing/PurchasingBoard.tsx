"use client";

import { useState, useTransition } from "react";
import type { PurchaseOrder } from "./data";
import { setLineQuantity, setPurchaseStatus } from "./actions";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const day = (value: string) => value ? new Date(`${value}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short" }) : "—";
const STATUS: Record<string, { label: string; tone: string }> = {
  Draft: { label: "טיוטה", tone: "is-draft" }, Approved: { label: "אושרה", tone: "is-paid" }, Sent: { label: "נשלחה לספק", tone: "is-sent" },
  "Partially Received": { label: "התקבלה חלקית", tone: "is-pending" }, Received: { label: "התקבלה", tone: "" }, Cancelled: { label: "בוטלה", tone: "is-cancelled" },
};
const FILTERS = [["open", "פתוחות"], ["Draft", "טיוטות"], ["Approved", "אושרו"], ["Sent", "נשלחו"], ["closed", "הסתיימו"]] as const;
const isOpen = (status: string) => ["Draft", "Approved", "Sent"].includes(status);

// Draft -> approved -> sent. Sending adds the quantities to stock, so it takes a second click.
export default function PurchasingBoard({ orders: initial }: { orders: PurchaseOrder[] }) {
  const [orders, setOrders] = useState(initial);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("open");
  const [expanded, setExpanded] = useState<string | null>(initial.find((order) => order.status === "Draft")?.id ?? null);
  const [confirm, setConfirm] = useState<{ id: string; next: string } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  const shown = orders.filter((order) => filter === "open" ? isOpen(order.status) : filter === "closed" ? !isOpen(order.status) : order.status === filter);
  const countOf = (value: string) => orders.filter((order) => value === "open" ? isOpen(order.status) : value === "closed" ? !isOpen(order.status) : order.status === value).length;

  const move = (order: PurchaseOrder, next: string) => startTransition(async () => {
    setError(""); setNotice("");
    const result = await setPurchaseStatus(order.id, next);
    if (!result.ok) { setError(result.error); setConfirm(null); return; }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: result.status, expectedDate: result.expectedDate ?? item.expectedDate, orderDate: next === "Sent" ? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }) : item.orderDate } : item));
    setNotice(next === "Approved" ? `${order.number} אושרה.` : next === "Sent" ? `${order.number} סומנה כנשלחה. המלאי של המוצרים גדל תוך דקה.` : `${order.number} בוטלה.`);
    setConfirm(null);
  });

  const changeQuantity = (order: PurchaseOrder, lineId: string, value: string) => {
    const quantity = Number(value);
    startTransition(async () => {
      setError("");
      const result = await setLineQuantity(lineId, quantity);
      if (!result.ok) { setError(result.error); return; }
      setOrders((current) => current.map((item) => {
        if (item.id !== order.id) return item;
        const lines = item.lines.map((line) => line.id === lineId ? { ...line, quantity: result.quantity, total: result.quantity * line.unitCost } : line);
        const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
        return { ...item, lines, subtotal, vat: Math.round(subtotal * 0.18 * 100) / 100, total: Math.round(subtotal * 1.18 * 100) / 100 };
      }));
    });
  };

  return <section className="adm-card adm-purchasing">
    <div className="adm-toolbar">
      <div className="adm-filters" role="group" aria-label="סינון לפי סטטוס">
        {FILTERS.map(([value, label]) => <button type="button" key={value} className={filter === value ? "is-on" : undefined} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label} <b>{countOf(value)}</b></button>)}
      </div>
    </div>
    {error && <p className="adm-saved is-error" role="alert">{error}</p>}
    <div aria-live="polite">{notice && <p className="adm-task-notice"><span>{notice}</span></p>}</div>

    {shown.length === 0 ? <p className="adm-empty">אין הזמנות רכש בסינון הזה.</p> : <ul className="adm-po-list">{shown.map((order) => {
      const open = expanded === order.id;
      const status = STATUS[order.status] ?? { label: order.status, tone: "" };
      const asking = confirm?.id === order.id ? confirm.next : null;
      return <li key={order.id} className={`adm-po is-${order.status.toLowerCase().replace(/\s+/g, "-")}${open ? " is-open" : ""}`}>
        <button type="button" className="adm-po-head" aria-expanded={open} onClick={() => setExpanded(open ? null : order.id)}>
          <span className="adm-po-id"><b dir="ltr">{order.number}</b><small>{order.createdBy === "Auto (WF16)" ? "נוצרה אוטומטית" : "נוצרה ידנית"}</small></span>
          <span className="adm-po-supplier"><b>{order.supplier.name || "ספק"}</b><small>{order.lines.length === 1 ? "מוצר אחד" : `${order.lines.length} מוצרים`} · {order.supplier.code}</small></span>
          <span className="adm-po-date">{order.status === "Sent" ? <>צפויה {day(order.expectedDate)}{order.late && <em className="adm-chip is-stale">באיחור</em>}</> : order.status === "Received" ? `התקבלה ${day(order.receivedDate)}` : day(order.orderDate)}</span>
          <span><span className={`adm-pill ${status.tone}`}>{status.label}</span></span>
          <span className="adm-num">{money.format(order.total)}</span>
          <span className="adm-expand" aria-hidden="true">⌄</span>
        </button>
        {open && <div className="adm-po-body">
          <table className="adm-table adm-po-lines">
            <thead><tr><th>מוצר</th><th className="adm-num">כמות</th><th className="adm-num">מחיר קנייה</th><th className="adm-num">סה״כ</th><th className="adm-num">במלאי עכשיו</th></tr></thead>
            <tbody>{order.lines.map((line) => <tr key={line.id}>
              <td>{line.product}</td>
              <td className="adm-num">{order.status === "Draft"
                ? <input className="adm-qty" type="number" min={1} max={999} defaultValue={line.quantity} disabled={pending} aria-label={`כמות של ${line.product}`} onBlur={(event) => { if (Number(event.target.value) !== line.quantity) changeQuantity(order, line.id, event.target.value); }} />
                : line.quantity}</td>
              <td className="adm-num">{money.format(line.unitCost)}</td>
              <td className="adm-num">{money.format(line.total)}</td>
              <td className="adm-num">{line.stock}{line.stockAdded && <small className="adm-cell-sub">נוסף למלאי</small>}</td>
            </tr>)}</tbody>
          </table>
          <div className="adm-po-foot">
            <dl className="adm-po-sum"><div><dt>לפני מע״מ</dt><dd>{money.format(order.subtotal)}</dd></div><div><dt>מע״מ 18%</dt><dd>{money.format(order.vat)}</dd></div><div><dt>סה״כ</dt><dd><b>{money.format(order.total)}</b></dd></div></dl>
            <dl className="adm-po-sum"><div><dt>איש קשר</dt><dd>{order.supplier.contact || "—"}{order.supplier.phone && <> · <a href={`tel:${order.supplier.phone}`} dir="ltr">{order.supplier.phone}</a></>}</dd></div><div><dt>תנאי תשלום</dt><dd>{order.supplier.terms || "—"}</dd></div><div><dt>זמן אספקה</dt><dd>{order.supplier.leadDays ? `${order.supplier.leadDays} ימים` : "—"}</dd></div></dl>
          </div>
          {(order.status === "Draft" || order.status === "Approved") && <div className="adm-po-actions">
            {asking ? <>
              <span>{asking === "Sent" ? "לסמן כנשלחה? המלאי של המוצרים יגדל מיד בכמויות שהוזמנו." : "לבטל את ההזמנה?"}</span>
              <button type="button" className={asking === "Cancelled" ? "adm-delete-button" : "adm-done-button"} disabled={pending} onClick={() => move(order, asking)}>{pending ? "שומר…" : asking === "Sent" ? "כן, נשלחה" : "כן, לבטל"}</button>
              <button type="button" className="adm-link-button" disabled={pending} onClick={() => setConfirm(null)}>חזרה</button>
            </> : <>
              {order.status === "Draft"
                ? <button type="button" className="adm-done-button" disabled={pending} onClick={() => move(order, "Approved")}>{pending ? "שומר…" : <><span aria-hidden="true">✓</span> אישור ההזמנה</>}</button>
                : <button type="button" className="adm-done-button" disabled={pending} onClick={() => setConfirm({ id: order.id, next: "Sent" })}>סימון כנשלחה לספק</button>}
              <button type="button" className="adm-link-button" disabled={pending} onClick={() => setConfirm({ id: order.id, next: "Cancelled" })}>ביטול ההזמנה</button>
              {order.status === "Draft" && <small className="adm-po-hint">אפשר לשנות כמויות לפני האישור.</small>}
            </>}
          </div>}
          {order.approvedBy && <p className="adm-po-note">אושרה על ידי <bdi dir="ltr">{order.approvedBy}</bdi></p>}
        </div>}
      </li>;
    })}</ul>}
  </section>;
}
