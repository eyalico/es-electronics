import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

type ErpRecord = { id?: string; fields?: Record<string, unknown> };

async function signedInEmail(): Promise<string | null> {
  const secret = process.env.GOOGLE_SESSION_SECRET;
  const raw = (await cookies()).get("google_session")?.value;
  if (!secret || !raw) return null;
  const [payload, signature, extra] = raw.split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "base64url"); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const profile = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: unknown; email?: unknown };
    if (typeof profile.sub !== "string" || typeof profile.email !== "string") return null;
    const email = profile.email.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch { return null; }
}

async function listRecords(table: string): Promise<ErpRecord[]> {
  const endpoint = process.env.ERP_API_URL;
  if (!endpoint) throw new Error("שירות הנתונים אינו מוגדר");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "list", table }),
    cache: "no-store",
  });
  const body = await response.json() as { success?: boolean; data?: unknown };
  if (!response.ok || !body.success || !Array.isArray(body.data)) throw new Error("שירות הנתונים אינו זמין");
  return body.data as ErpRecord[];
}

const amount = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS" });

export default async function AccountPage() {
  const email = await signedInEmail();
  if (!email) return <main className="account-page" dir="rtl"><div className="account-shell">
    <a className="account-back" href="/">← חזרה לחנות</a>
    <section className="account-empty"><p className="eyebrow">האזור האישי</p><h1>ההזמנות שלכם במקום אחד</h1><p>כדי לראות הזמנות וחשבוניות, היכנסו עם חשבון Google המשויך לכתובת האימייל שבה ביצעתם את הרכישה.</p><a className="button button-primary" href="/api/auth/google">כניסה עם Google</a></section>
  </div></main>;

  let customers: ErpRecord[] = [];
  let orders: ErpRecord[] = [];
  let invoices: ErpRecord[] = [];
  let error = false;
  try {
    [customers, orders, invoices] = await Promise.all([listRecords("Customers"), listRecords("Orders"), listRecords("Invoices")]);
  } catch { error = true; }

  const customerIds = new Set(customers.filter((record) => String(record.fields?.Email ?? "").trim().toLowerCase() === email).map((record) => String(record.fields?.CustomerId ?? "")).filter(Boolean));
  const ownOrders = orders.filter((record) => customerIds.has(String(record.fields?.CustomerId ?? ""))).sort((a, b) => String(b.fields?.OrderDate ?? "").localeCompare(String(a.fields?.OrderDate ?? "")));
  const ownInvoices = invoices.filter((record) => customerIds.has(String(record.fields?.CustomerId ?? "")));
  const invoicesByNumber = new Map(ownInvoices.map((record) => [String(record.fields?.InvoiceNumber ?? ""), record]));

  return <main className="account-page" dir="rtl"><div className="account-shell">
    <a className="account-back" href="/">← חזרה לחנות</a>
    <header className="account-heading"><p className="eyebrow">ES ELECTRONICS · האזור האישי</p><h1>ההזמנות והחשבוניות שלי</h1><p>המידע מעודכן מתוך מערכת ההזמנות לפי כתובת האימייל <b dir="ltr">{email}</b>.</p></header>
    {error ? <section className="account-empty" role="alert"><h2>לא הצלחנו לטעון את ההזמנות כרגע</h2><p>בדקו ששירות החנות פעיל ונסו לרענן את הדף.</p></section> : ownOrders.length === 0 ? <section className="account-empty"><h2>אין הזמנות לכתובת הזו עדיין</h2><p>אם רכשתם כאורחים, היכנסו עם אותו חשבון Google ששימש ככתובת האימייל בהזמנה.</p><a className="button button-primary" href="/#catalog">לצפייה במוצרים</a></section> : <section aria-label="ההזמנות שלי" className="account-orders">
      {ownOrders.map((order) => {
        const fields = order.fields ?? {};
        const orderId = String(fields.OrderId ?? "");
        const invoice = invoicesByNumber.get(`INV-${orderId}`);
        const invoiceFields = invoice?.fields ?? {};
        const pdfUrl = String(invoiceFields.PdfUrl ?? "");
        const hasPdf = invoiceFields.Status === "Generated" && /^https:\/\//i.test(pdfUrl);
        const invoiceStatus = invoiceFields.Status === "Generated" ? "הופקה" : invoiceFields.PaymentStatus === "Pending" ? "ממתינה לתשלום" : invoiceFields.Status === "Ready" ? "בהפקה" : "ממתינה להפקה";
        const date = String(fields.OrderDate ?? "");
        let items: Array<{ ProductName?: string; Quantity?: number }> = [];
        try { const notes = JSON.parse(String(fields.Notes ?? "")); if (Array.isArray(notes.items)) items = notes.items; } catch { /* Older orders can have plain text notes. */ }
        return <article className="account-order" key={order.id ?? orderId}>
          <div className="account-order-top"><div><span className="account-order-label">הזמנה</span><h2 dir="ltr">{orderId}</h2></div><strong>{amount.format(Number(fields.Total ?? 0))}</strong></div>
          <p className="account-order-meta">{date ? new Date(`${date}T00:00:00`).toLocaleDateString("he-IL") : "תאריך לא זמין"} · סטטוס: {String(fields.Status ?? "לא זמין")}</p>
          {items.length > 0 && <ul className="account-items">{items.map((item, index) => <li key={index}>{String(item.ProductName ?? "מוצר")} × {Number(item.Quantity ?? 1)}</li>)}</ul>}
          <div className="account-invoice"><div><span className="account-order-label">חשבונית</span><p>{invoice ? `${String(invoiceFields.InvoiceNumber ?? "")} · ${invoiceStatus}` : "ממתינה להפקה"}</p></div>{hasPdf && <a href={pdfUrl} target="_blank" rel="noopener noreferrer">פתיחת PDF ←</a>}</div>
        </article>;
      })}
    </section>}
    <aside className="account-help"><strong>צריכים עזרה עם הזמנה?</strong><p>{ownOrders.length ? "שלחו לשירות הלקוחות בטלגרם את מספר ההזמנה המוצג כאן." : "אפשר לפנות לשירות הלקוחות שלנו בטלגרם גם לפני הרכישה."}</p><a href="/telegram">שירות לקוחות ב־Telegram ←</a></aside>
  </div></main>;
}
