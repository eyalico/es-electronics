import { loadPurchaseOrders, type PurchaseOrder } from "./data";
import PurchasingBoard from "./PurchasingBoard";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const ordersWord = (count: number) => count === 1 ? "הזמנה אחת" : `${count} הזמנות`;

export default async function PurchasingPage() {
  let orders: PurchaseOrder[] | null = null;
  try { orders = await loadPurchaseOrders(); } catch { orders = null; }

  const of = (status: string) => orders?.filter((order) => order.status === status) ?? [];
  const drafts = of("Draft"), approved = of("Approved"), sent = of("Sent");
  const late = sent.filter((order) => order.late);
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 7);
  const monthSpend = orders?.filter((order) => ["Sent", "Partially Received", "Received"].includes(order.status) && order.orderDate.startsWith(month)).reduce((sum, order) => sum + order.total, 0) ?? 0;
  const open = drafts.length + approved.length + sent.length;

  const lead = !orders ? "הזמנות מלאי מספקים" : drafts.length
    ? `${drafts.length === 1 ? "טיוטה אחת מחכה" : `${drafts.length} טיוטות מחכות`} לאישור שלך.${late.length ? ` ${ordersWord(late.length)} באיחור אצל הספק.` : ""}`
    : approved.length ? `${ordersWord(approved.length)} אושרו ועוד לא נשלחו לספק.` : late.length ? `${ordersWord(late.length)} באיחור אצל הספק.` : "אין הזמנה שמחכה לך.";

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">רכש</p><h1>{orders ? (open === 0 ? "אין הזמנות רכש פתוחות" : open === 1 ? "הזמנת רכש פתוחה אחת" : `${open} הזמנות רכש פתוחות`) : "רכש"}</h1>
        <p className="adm-lead">{lead}</p></div>
      <div className={`adm-live${orders ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{orders ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {orders ? <>
      <section className="adm-stats" aria-label="סיכום רכש">
        <div className={`adm-stat is-main${drafts.length ? " is-warn" : ""}`}><span>טיוטות לאישור</span><b>{drafts.length}</b><small>{drafts.length ? `${money.format(drafts.reduce((sum, order) => sum + order.total, 0))} כולל מע״מ` : "אין טיוטות"}</small></div>
        <div className="adm-stat"><span>אושרו, טרם נשלחו</span><b>{approved.length}</b><small>{approved.length ? "לשליחה לספק" : "אין"}</small></div>
        <div className={`adm-stat${late.length ? " is-alert" : ""}`}><span>אצל הספק</span><b>{sent.length}</b><small>{late.length ? `${ordersWord(late.length)} באיחור` : "אין איחורים"}</small></div>
        <div className="adm-stat"><span>רכש החודש</span><b>{money.format(monthSpend)}</b><small>הזמנות שנשלחו, כולל מע״מ</small></div>
      </section>
      <PurchasingBoard orders={orders} />
    </> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון את הזמנות הרכש</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
