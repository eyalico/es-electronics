import { loadPurchaseOrders, type PurchaseOrder } from "./data";
import PurchasingBoard from "./PurchasingBoard";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const ordersWord = (count: number) => count === 1 ? "הזמנה אחת" : `${count} הזמנות`;

export default async function PurchasingPage() {
  let orders: PurchaseOrder[] | null = null;
  try { orders = await loadPurchaseOrders(); } catch { orders = null; }

  // Two stages: waiting for approval (drafts, and any approved before the screen was simplified), then sent.
  const waiting = orders?.filter((order) => ["Draft", "Approved"].includes(order.status)) ?? [];
  const sent = orders?.filter((order) => !["Draft", "Approved", "Cancelled"].includes(order.status)) ?? [];
  const late = sent.filter((order) => order.status === "Sent" && order.late);
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 7);
  const sentThisMonth = sent.filter((order) => order.orderDate.startsWith(month));
  const monthSpend = sentThisMonth.reduce((sum, order) => sum + order.total, 0);

  const title = !orders ? "רכש" : waiting.length === 0 ? "אין הזמנות שמחכות לאישור" : waiting.length === 1 ? "הזמנה אחת מחכה לאישור" : `${waiting.length} הזמנות מחכות לאישור`;
  const lead = !orders ? "הזמנות מלאי מספקים" : waiting.length
    ? `המערכת פתחה אותן כי המלאי ירד. אשרו כדי לשלוח לספק.${late.length ? ` ${ordersWord(late.length)} באיחור אצל הספק.` : ""}`
    : late.length ? `${ordersWord(late.length)} באיחור אצל הספק.` : "כשמלאי של מוצר יורד ל־4 יחידות, המערכת פותחת כאן הזמנה.";

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">רכש</p><h1>{title}</h1>
        <p className="adm-lead">{lead}</p></div>
      <div className={`adm-live${orders ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{orders ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {orders ? <>
      <section className="adm-stats" aria-label="סיכום רכש">
        <div className={`adm-stat is-main${waiting.length ? " is-warn" : ""}`}><span>מחכות לאישור</span><b>{waiting.length}</b><small>{waiting.length ? `${money.format(waiting.reduce((sum, order) => sum + order.total, 0))} כולל מע״מ` : "אין"}</small></div>
        <div className="adm-stat"><span>נשלחו החודש</span><b>{sentThisMonth.length}</b><small>הזמנות לספקים</small></div>
        <div className={`adm-stat${late.length ? " is-alert" : ""}`}><span>באיחור</span><b>{late.length}</b><small>{late.length ? "עבר מועד האספקה" : "הכול בזמן"}</small></div>
        <div className="adm-stat"><span>רכש החודש</span><b>{money.format(monthSpend)}</b><small>כולל מע״מ</small></div>
      </section>
      <PurchasingBoard orders={orders} />
    </> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון את הזמנות הרכש</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
