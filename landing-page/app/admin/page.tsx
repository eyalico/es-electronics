import { loadDashboard, type Dashboard } from "./data";
import SalesChart from "./SalesChart";
import { Icon } from "./Icon";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("he-IL");
const dayLabel = (date: string) => date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short" }) : "";

const ORDER_STATUS: Record<string, string> = { "Pending Payment": "ממתינה לתשלום", Paid: "שולמה", "Stock Deducted": "נשלחה למלאי" };
const LEAD_STATUS: Record<string, string> = { New: "חדש", Ready: "מוכן לפנייה", Contacted: "נוצר קשר", Replied: "השיב" };

export default async function AdminPage() {
  let data: Dashboard | null = null;
  try { data = await loadDashboard(); } catch { data = null; }

  return <>
      <header className="adm-head">
        <div><p className="adm-eyebrow">{new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" })}</p><h1>לוח בקרה</h1><p className="adm-lead">תמונת מצב בזמן אמת</p></div>
        <div className={`adm-live${data ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{data ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
      </header>

      {!data ? <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון נתונים</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section> : <>
        <section className="adm-kpis" aria-label="מדדים עיקריים">
          <Kpi tone="blue" label="סך מכירות" value={money.format(data.sales.total)} parts={[["חשבוניות ששולמו", count.format(data.sales.invoices)], ["ממוצע לחשבונית", money.format(data.sales.average)]]} />
          <Kpi tone="coral" label="הזמנות פתוחות" value={count.format(data.orders.open)} parts={[["סה״כ הזמנות", count.format(data.orders.total)], ["שולמו", count.format(data.orders.paid)]]} />
          <Kpi tone="green" label="לידים פעילים" value={count.format(data.leads.active)} parts={[["סה״כ לידים", count.format(data.leads.total)], ["חדשים", count.format(data.leads.fresh)]]} />
          <Kpi tone="violet" label="משימות פתוחות" value={count.format(data.tasks.open)} parts={[["סה״כ משימות", count.format(data.tasks.total)], ["הושלמו", count.format(data.tasks.done)]]} />
        </section>

        <div className="adm-grid">
          <section className="adm-card adm-span2">
            <div className="adm-card-head"><div><h2>מכירות לפי יום</h2><p>חשבוניות ששולמו, 14 הימים האחרונים</p></div><b>{money.format(data.sales.days.reduce((sum, day) => sum + day.total, 0))}</b></div>
            <SalesChart days={data.sales.days} />
          </section>

          <section className="adm-card">
            <div className="adm-card-head"><div><h2>מלאי</h2><p>{count.format(data.stock.inStock)} מתוך {count.format(data.stock.products)} מוצרים במלאי</p></div><a className="adm-more" href="/admin/products">לניהול המלאי ←</a></div>
            {data.stock.out.length + data.stock.low.length === 0 ? <p className="adm-empty">✓ כל המוצרים במלאי תקין</p> : <ul className="adm-stock">
              {data.stock.out.map((item) => <li key={`out-${item.name}`}><span className="adm-status is-critical"><Icon d="M12 8v5m0 3h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0" />אזל</span><div><b>{item.name}</b><small>{item.category}</small></div><em>0</em></li>)}
              {data.stock.low.map((item) => <li key={`low-${item.name}`}><span className="adm-status is-warning"><Icon d="M12 9v4m0 3h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18" />נמוך</span><div><b>{item.name}</b><small>{item.category}</small></div><em>{item.quantity}</em></li>)}
            </ul>}
          </section>

          <section className="adm-card adm-span2">
            <div className="adm-card-head"><div><h2>הזמנות אחרונות</h2><p>6 ההזמנות האחרונות מהאתר</p></div><a className="adm-more" href="/admin/orders">לכל ההזמנות ←</a></div>
            <table className="adm-table"><thead><tr><th>הזמנה</th><th>לקוח</th><th>תאריך</th><th>סטטוס</th><th className="adm-num">סכום</th></tr></thead>
              <tbody>{data.recentOrders.map((order) => <tr key={order.id}><td dir="ltr" className="adm-mono">{order.id}</td><td>{order.customer}</td><td>{dayLabel(order.date)}</td><td><span className={`adm-pill${order.status === "Pending Payment" ? " is-pending" : ""}`}>{ORDER_STATUS[order.status] ?? order.status}</span></td><td className="adm-num">{money.format(order.total)}</td></tr>)}</tbody>
            </table>
          </section>

          <section className="adm-card">
            <div className="adm-card-head"><div><h2>לידים אחרונים</h2><p>פניות פעילות מהאתר</p></div><a className="adm-more" href="/admin/leads">לכל הלידים ←</a></div>
            {data.leads.latest.length === 0 ? <p className="adm-empty">אין לידים פעילים</p> : <ul className="adm-leads">{data.leads.latest.map((lead, index) => <li key={`${lead.name}-${index}`}><span aria-hidden="true">{lead.name.slice(0, 1)}</span><div><b>{lead.name || "ללא שם"}</b><small>{lead.product || "ללא מוצר"} · {dayLabel(lead.created)}</small></div><em>{LEAD_STATUS[lead.status] ?? lead.status}</em></li>)}</ul>}
          </section>
        </div>
      </>}
</>;
}

function Kpi({ tone, label, value, parts }: { tone: string; label: string; value: string; parts: [string, string][] }) {
  return <article className={`adm-kpi is-${tone}`}><h2>{label}</h2><strong>{value}</strong><dl>{parts.map(([name, part]) => <div key={name}><dt>{name}</dt><dd>{part}</dd></div>)}</dl></article>;
}

