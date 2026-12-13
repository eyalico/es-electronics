"use client";

import { useState, useTransition } from "react";
import type { PurchaseOrder } from "./data";
import { setLineQuantity, setPurchaseStatus } from "./actions";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const day = (value: string) => value ? new Date(`${value}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short" }) : "—";
// Two stages only: waiting for approval, then sent to the supplier. Cancelled orders stay out of the way.
const stageOf = (status: string) => status === "Cancelled" ? "cancelled" : ["Draft", "Approved"].includes(status) ? "waiting" : "sent";
const STAGE = { waiting: { label: "מחכה לאישור", tone: "is-draft" }, sent: { label: "נשלחה לספק", tone: "is-sent" }, cancelled: { label: "בוטלה", tone: "is-cancelled" } } as const;
type Stage = keyof typeof STAGE;

// Approving sends the order and adds the quantities to stock, so it takes a second click.
export default function PurchasingBoard({ orders: initial }: { orders: PurchaseOrder[] }) {
  const [orders, setOrders] = useState(initial);
  const [filter, setFilter] = useState<Stage>(initial.some((order) => stageOf(order.status) === "waiting") ? "waiting" : "sent");
  const [expanded, setExpanded] = useState<string | null>(initial.find((order) => stageOf(order.status) === "waiting")?.id ?? null);
  const [confirm, setConfirm] = useState<{ id: string; next: string } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  const shown = orders.filter((order) => stageOf(order.status) === filter);
  const countOf = (stage: Stage) => orders.filter((order) => stageOf(order.status) === stage).length;
  const filters = (Object.keys(STAGE) as Stage[]).filter((stage) => stage !== "cancelled" || countOf(stage) > 0 || filter === stage);

  const move = (order: PurchaseOrder, next: string) => startTransition(async () => {
    setError(""); setNotice("");
    const result = await setPurchaseStatus(order.id, next);
    if (!result.ok) { setError(result.error); setConfirm(null); return; }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: result.status, expectedDate: result.expectedDate ?? item.expectedDate, orderDate: next === "Sent" ? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }) : item.orderDate } : item));
    setNotice(next === "Sent" ? `${order.number} אושרה ונשלחה לספק. המלאי של המוצרים יגדל תוך דקה.` : `${order.number} בוטלה.`);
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
        {filters.map((stage) => <button type="button" key={stage} className={filter === stage ? "is-on" : undefined} aria-pressed={filter === stage} onClick={() => setFilter(stage)}>{stage === "waiting" ? "מחכות לאישור" : stage === "sent" ? "נשלחו" : "בוטלו"} <b>{countOf(stage)}</b></button>)}
      </div>
    </div>
    {error && <p className="adm-saved is-error" role="alert">{error}</p>}
    <div aria-live="polite">{notice && <p className="adm-task-notice"><span>{notice}</span></p>}</div>

    {shown.length === 0 ? <p className="adm-empty">{filter === "waiting" ? "אין הזמנות שמחכות לאישור. כשמלאי של מוצר יורד ל־4 יחידות, המערכת תפתח כאן הזמנה." : "אין הזמנות בסינון הזה."}</p> : <ul className="adm-po-list">{shown.map((order) => {
      const open = expanded === order.id;
      const stage = stageOf(order.status);
      const status = STAGE[stage];
      const waiting = stage === "waiting";
      const asking = confirm?.id === order.id ? confirm.next : null;
      return <li key={order.id} className={`adm-po is-${stage}${open ? " is-open" : ""}`}>
        <button type="button" className="adm-po-head" aria-expanded={open} onClick={() => setExpanded(open ? null : order.id)}>
          <span className="adm-po-id"><b dir="ltr">{order.number}</b><small>{order.createdBy === "Auto (WF16)" ? "נוצרה אוטומטית" : "נוצרה ידנית"}</small></span>
          <span className="adm-po-supplier"><b>{order.supplier.name || "ספק"}</b><small>{order.lines.length === 1 ? "מוצר אחד" : `${order.lines.length} מוצרים`} · {order.supplier.code}</small></span>
          <span className="adm-po-date">{order.status === "Sent" ? <>צפויה {day(order.expectedDate)}{order.late && <em className="adm-chip is-stale">באיחור</em>}</> : stage === "sent" ? `נשלחה ${day(order.orderDate)}` : day(order.orderDate)}</span>
          <span><span className={`adm-pill ${status.tone}`}>{status.label}</span></span>
          <span className="adm-num">{money.format(order.total)}</span>
          <span className="adm-expand" aria-hidden="true">⌄</span>
        </button>
        {open && <div className="adm-po-body">
          <table className="adm-table adm-po-lines">
            <thead><tr><th>מוצר</th><th className="adm-num">כמות</th><th className="adm-num">מחיר קנייה</th><th className="adm-num">סה״כ</th><th className="adm-num">במלאי עכשיו</th></tr></thead>
            <tbody>{order.lines.map((line) => <tr key={line.id}>
              <td>{line.product}</td>
              <td className="adm-num">{waiting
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
          {waiting && <div className="adm-po-actions">
            {asking ? <>
              <span>{asking === "Sent" ? "לאשר ולשלוח לספק? המלאי של המוצרים יגדל מיד בכמויות שבהזמנה." : "לבטל את ההזמנה?"}</span>
              <button type="button" className={asking === "Cancelled" ? "adm-delete-button" : "adm-done-button"} disabled={pending} onClick={() => move(order, asking)}>{pending ? "שומר…" : asking === "Sent" ? "כן, לאשר ולשלוח" : "כן, לבטל"}</button>
              <button type="button" className="adm-link-button" disabled={pending} onClick={() => setConfirm(null)}>חזרה</button>
            </> : <>
              <button type="button" className="adm-done-button" disabled={pending} onClick={() => setConfirm({ id: order.id, next: "Sent" })}><span aria-hidden="true">✓</span> אישור ושליחה לספק</button>
              <button type="button" className="adm-link-button" disabled={pending} onClick={() => setConfirm({ id: order.id, next: "Cancelled" })}>ביטול ההזמנה</button>
              <small className="adm-po-hint">אפשר לשנות כמויות לפני האישור.</small>
            </>}
          </div>}
          {order.approvedBy && stage === "sent" && <p className="adm-po-note">אושרה על ידי <bdi dir="ltr">{order.approvedBy}</bdi></p>}
        </div>}
      </li>;
    })}</ul>}
  </section>;
}
