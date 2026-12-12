import { loadOrders, type OrderRow } from "../data";
import OrdersTable from "./OrdersTable";

export default async function OrdersPage() {
  let orders: OrderRow[] | null = null;
  try { orders = await loadOrders(); } catch { orders = null; }

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">ניהול</p><h1>הזמנות</h1><p className="adm-lead">כל ההזמנות מהאתר, עם פרטי הלקוח והחשבונית</p></div>
      <div className={`adm-live${orders ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{orders ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {orders ? <OrdersTable orders={orders} /> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון הזמנות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
