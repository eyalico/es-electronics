import type { ReactNode } from "react";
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

  const attention = data ? needsAttention(data) : [];
  const urgent = attention.filter((item) => item.tone === "critical").length;
  const salesWeek = data ? sum(data.sales.days.slice(-7)) : 0;
  const salesPrev = data ? sum(data.sales.days.slice(0, -7)) : 0;

  return <>
      <header className="adm-head">
        <div><p className="adm-eyebrow">{new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" })}</p><h1>{greeting()}</h1><p className="adm-lead">{!data ? "תמונת מצב בזמן אמת" : attention.length === 0 ? "הכול תקין. אין כרגע משהו שמחכה לך." : `${count.format(attention.length)} נושאים מחכים לך היום${urgent ? ", אחד מהם דחוף" : ""}.`}</p></div>
        <div className={`adm-live${data ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{data ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
      </header>

      {!data ? <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון נתונים</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section> : <>
        {attention.length > 0 ? <section className="adm-attn" aria-labelledby="attn-title">
          <h2 id="attn-title"><Icon d="M12 9v4m0 3h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0" />דורש טיפול</h2>
          <ul>{attention.map((item) => <li key={item.label}><a href={item.href} className={`is-${item.tone}`}><b>{count.format(item.count)}</b><span>{item.label}</span><i aria-hidden="true">←</i></a></li>)}</ul>
        </section> : <section className="adm-attn is-clear"><h2><Icon d="M20 6 9 17l-5-5" />הכול תקין</h2><p>אין מוצרים שאזלו, הזמנות שממתינות או לידים חדשים.</p></section>}

        <section className="adm-kpis adm-kpis-hero" aria-label="מדדים עיקריים">
          <article className="adm-kpi adm-hero">
            <h2>מכירות השבוע</h2>
            <strong>{money.format(salesWeek)}</strong>
            <Delta now={salesWeek} prev={salesPrev} />
            <dl><div><dt>סך כל המכירות</dt><dd>{money.format(data.sales.total)}</dd></div><div><dt>חשבוניות ששולמו</dt><dd>{count.format(data.sales.invoices)}</dd></div><div><dt>ממוצע לחשבונית</dt><dd>{money.format(data.sales.average)}</dd></div></dl>
          </article>
          <Kpi label="הזמנות השבוע" value={count.format(data.orders.week)} delta={<Delta now={data.orders.week} prev={data.orders.prevWeek} />} note={`${count.format(data.orders.open)} ממתינות לתשלום`} href="/admin/orders" />
          <Kpi label="לידים פעילים" value={count.format(data.leads.active)} note={`${count.format(data.leads.fresh)} חדשים · ${count.format(data.leads.total)} בסך הכול`} href="/admin/leads" />
          <Kpi label="משימות פתוחות" value={count.format(data.tasks.open)} note={`${count.format(data.tasks.done)} מתוך ${count.format(data.tasks.total)} הושלמו`} href="/admin/leads" />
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

type Attention = { label: string; count: number; href: string; tone: "critical" | "warning" | "info" };

function needsAttention(data: Dashboard): Attention[] {
  const items: Attention[] = [
    { label: data.stock.out.length === 1 ? "מוצר אזל מהמלאי" : "מוצרים אזלו מהמלאי", count: data.stock.out.length, href: "/admin/products", tone: "critical" },
    { label: "מוצרים במלאי נמוך", count: data.stock.low.length, href: "/admin/products", tone: "warning" },
    { label: data.orders.open === 1 ? "הזמנה ממתינה לתשלום" : "הזמנות ממתינות לתשלום", count: data.orders.open, href: "/admin/orders", tone: "warning" },
    { label: data.leads.fresh === 1 ? "ליד חדש" : "לידים חדשים", count: data.leads.fresh, href: "/admin/leads", tone: "info" },
    { label: data.tasks.open === 1 ? "משימה פתוחה" : "משימות פתוחות", count: data.tasks.open, href: "/admin/leads", tone: "info" },
  ];
  return items.filter((item) => item.count > 0);
}

const sum = (days: { total: number }[]) => days.reduce((total, day) => total + day.total, 0);

function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jerusalem" }).format(new Date()));
  if (hour >= 5 && hour < 12) return "בוקר טוב";
  if (hour >= 12 && hour < 17) return "צהריים טובים";
  if (hour >= 17 && hour < 22) return "ערב טוב";
  return "לילה טוב";
}

// Compares this week with the week before. With nothing to compare to, it says so.
function Delta({ now, prev }: { now: number; prev: number }) {
  if (now === 0 && prev === 0) return <p className="adm-delta is-flat">ללא פעילות בשבועיים</p>;
  if (prev === 0) return <p className="adm-delta is-up"><span aria-hidden="true">▲</span> בשבוע שעבר: 0</p>;
  const change = Math.round(((now - prev) / prev) * 100);
  if (change === 0) return <p className="adm-delta is-flat">כמו בשבוע שעבר</p>;
  return <p className={`adm-delta ${change > 0 ? "is-up" : "is-down"}`}><span aria-hidden="true">{change > 0 ? "▲" : "▼"}</span> {Math.abs(change)}% {change > 0 ? "יותר" : "פחות"} מהשבוע שעבר</p>;
}

function Kpi({ label, value, delta, note, href }: { label: string; value: string; delta?: ReactNode; note: string; href: string }) {
  return <a className="adm-kpi adm-kpi-link" href={href}><h2>{label}</h2><strong>{value}</strong>{delta}<p className="adm-kpi-note">{note}</p></a>;
}
