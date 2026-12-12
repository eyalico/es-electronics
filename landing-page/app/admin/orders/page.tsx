import { loadOrders, type OrderRow } from "../data";
import OrdersTable from "./OrdersTable";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("he-IL");

export default async function OrdersPage() {
  let orders: OrderRow[] | null = null;
  try { orders = await loadOrders(); } catch { orders = null; }

  const revenue = orders?.reduce((sum, order) => sum + order.total, 0) ?? 0;
  const pending = orders?.filter((order) => order.status === "Pending Payment").length ?? 0;
  const weekStart = new Date(Date.now() - 6 * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  const thisWeek = orders?.filter((order) => order.date >= weekStart) ?? [];
  const fromLeads = orders?.filter((order) => order.source === "lead") ?? [];
  const leadRevenue = fromLeads.reduce((sum, order) => sum + order.total, 0);
  const noInvoice = orders?.filter((order) => order.status !== "Pending Payment" && !order.invoice).length ?? 0;

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">הזמנות</p><h1>{orders ? `${count.format(orders.length)} הזמנות` : "הזמנות"}</h1>
        <p className="adm-lead">{!orders ? "כל ההזמנות מהאתר, עם פרטי הלקוח והחשבונית" : pending ? `${count.format(pending)} ממתינות לתשלום. כדאי לבדוק אותן קודם.` : "כל ההזמנות שולמו. אין הזמנה שמחכה לך."}</p></div>
      <div className={`adm-live${orders ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{orders ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {orders ? <>
      <section className="adm-stats" aria-label="סיכום הזמנות">
        <div className="adm-stat is-main"><span>הכנסות מהזמנות</span><b>{money.format(revenue)}</b><small>ממוצע {money.format(orders.length ? revenue / orders.length : 0)} להזמנה · השבוע {count.format(thisWeek.length)}</small></div>
        <div className="adm-stat adm-source-stat"><span>הזמנות מלידים</span><b>{revenue ? `${Math.round((leadRevenue / revenue) * 100)}%` : "—"}</b><small>{fromLeads.length === 1 ? "הזמנה אחת" : `${count.format(fromLeads.length)} הזמנות`} · {money.format(leadRevenue)} מההכנסות</small>
          <i className="adm-source-bar" aria-hidden="true"><em style={{ width: `${revenue ? (leadRevenue / revenue) * 100 : 0}%` }} /></i></div>
        <div className={`adm-stat${pending ? " is-alert" : ""}`}><span>ממתינות לתשלום</span><b>{count.format(pending)}</b><small>{pending ? "דורש טיפול" : "הכול שולם"}</small></div>
        <div className={`adm-stat${noInvoice ? " is-alert" : ""}`}><span>שולמו בלי חשבונית</span><b>{count.format(noInvoice)}</b><small>{noInvoice ? "כדאי לבדוק את ההפקה" : "לכל הזמנה יש חשבונית"}</small></div>
      </section>
      <OrdersTable orders={orders} />
    </> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון הזמנות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
