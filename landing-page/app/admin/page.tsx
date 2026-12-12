import type { Metadata } from "next";
import { signedInEmail } from "../account/data";
import { adminEmails, isAdminEmail, loadDashboard, type Dashboard } from "./data";
import SalesChart from "./SalesChart";
import "./admin.css";

export const metadata: Metadata = { title: "ניהול | ES Electronics", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("he-IL");
const dayLabel = (date: string) => date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "short" }) : "";

const ORDER_STATUS: Record<string, string> = { "Pending Payment": "ממתינה לתשלום", Paid: "שולמה", "Stock Deducted": "נשלחה למלאי" };
const LEAD_STATUS: Record<string, string> = { New: "חדש", Ready: "מוכן לפנייה", Contacted: "נוצר קשר", Replied: "השיב" };

export default async function AdminPage() {
  const email = await signedInEmail();
  if (!email) return <Gate title="כניסה לניהול" text="הכניסה מיועדת למנהלי ES Electronics. התחברו עם חשבון Google המורשה." action={<a className="adm-button" href="/api/auth/google?next=/admin">כניסה עם Google</a>} />;
  if (!isAdminEmail(email)) return <Gate title="אין הרשאת ניהול" text={adminEmails().length === 0 ? `רשימת המנהלים (ADMIN_EMAILS) לא מוגדרת בשרת, ולכן אף חשבון עוד לא יכול להיכנס. החשבון המחובר: ${email}.` : `החשבון ${email} אינו ברשימת המנהלים. אפשר להתחבר עם חשבון אחר.`} action={<a className="adm-button" href="/api/auth/google?next=/admin">החלפת חשבון</a>} />;

  let data: Dashboard | null = null;
  try { data = await loadDashboard(); } catch { data = null; }

  return <div className="adm" dir="rtl">
    <aside className="adm-side" aria-label="ניווט ניהול">
      <a className="adm-brand" href="/admin"><span>ES</span><div><b>ES Electronics</b><small>מרכז ניהול</small></div></a>
      <nav>
        <a className="is-current" href="/admin" aria-current="page"><Icon d="M4 13h6V4H4zm0 7h6v-5H4zm10 0h6v-9h-6zm0-16v5h6V4z" />לוח בקרה</a>
        {[["הזמנות", "M6 6h15l-2 8H8L6 3H3m5 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2m10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2"], ["מוצרים ומלאי", "M12 3 3 7.5 12 12l9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"], ["חשבוניות", "M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zm3 5h4m-4 4h4"], ["לידים ומשימות", "M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0"]].map(([label, d]) =>
          <span key={label} className="adm-soon"><Icon d={d} />{label}<em>בקרוב</em></span>)}
      </nav>
      <div className="adm-user"><span>{email.slice(0, 1).toUpperCase()}</span><div><small>מחובר כ־</small><b dir="ltr">{email}</b></div></div>
      <div className="adm-side-links"><a href="/">לאתר החנות ←</a><form action="/api/auth/logout" method="post"><button type="submit">התנתקות</button></form></div>
    </aside>

    <main className="adm-main">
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
            <div className="adm-card-head"><div><h2>מלאי</h2><p>{count.format(data.stock.inStock)} מתוך {count.format(data.stock.products)} מוצרים במלאי</p></div></div>
            {data.stock.out.length + data.stock.low.length === 0 ? <p className="adm-empty">✓ כל המוצרים במלאי תקין</p> : <ul className="adm-stock">
              {data.stock.out.map((item) => <li key={`out-${item.name}`}><span className="adm-status is-critical"><Icon d="M12 8v5m0 3h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0" />אזל</span><div><b>{item.name}</b><small>{item.category}</small></div><em>0</em></li>)}
              {data.stock.low.map((item) => <li key={`low-${item.name}`}><span className="adm-status is-warning"><Icon d="M12 9v4m0 3h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18" />נמוך</span><div><b>{item.name}</b><small>{item.category}</small></div><em>{item.quantity}</em></li>)}
            </ul>}
          </section>

          <section className="adm-card adm-span2">
            <div className="adm-card-head"><div><h2>הזמנות אחרונות</h2><p>6 ההזמנות האחרונות מהאתר</p></div></div>
            <table className="adm-table"><thead><tr><th>הזמנה</th><th>לקוח</th><th>תאריך</th><th>סטטוס</th><th className="adm-num">סכום</th></tr></thead>
              <tbody>{data.recentOrders.map((order) => <tr key={order.id}><td dir="ltr" className="adm-mono">{order.id}</td><td>{order.customer}</td><td>{dayLabel(order.date)}</td><td><span className={`adm-pill${order.status === "Pending Payment" ? " is-pending" : ""}`}>{ORDER_STATUS[order.status] ?? order.status}</span></td><td className="adm-num">{money.format(order.total)}</td></tr>)}</tbody>
            </table>
          </section>

          <section className="adm-card">
            <div className="adm-card-head"><div><h2>לידים אחרונים</h2><p>פניות פעילות מהאתר</p></div></div>
            {data.leads.latest.length === 0 ? <p className="adm-empty">אין לידים פעילים</p> : <ul className="adm-leads">{data.leads.latest.map((lead, index) => <li key={`${lead.name}-${index}`}><span aria-hidden="true">{lead.name.slice(0, 1)}</span><div><b>{lead.name || "ללא שם"}</b><small>{lead.product || "ללא מוצר"} · {dayLabel(lead.created)}</small></div><em>{LEAD_STATUS[lead.status] ?? lead.status}</em></li>)}</ul>}
          </section>
        </div>
      </>}
    </main>
  </div>;
}

function Kpi({ tone, label, value, parts }: { tone: string; label: string; value: string; parts: [string, string][] }) {
  return <article className={`adm-kpi is-${tone}`}><h2>{label}</h2><strong>{value}</strong><dl>{parts.map(([name, part]) => <div key={name}><dt>{name}</dt><dd>{part}</dd></div>)}</dl></article>;
}

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

function Gate({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return <main className="adm-gate" dir="rtl"><section><span className="adm-gate-mark">ES</span><p className="adm-eyebrow">מרכז הניהול</p><h1>{title}</h1><p>{text}</p>{action}<a className="adm-gate-back" href="/">← חזרה לאתר</a></section></main>;
}
