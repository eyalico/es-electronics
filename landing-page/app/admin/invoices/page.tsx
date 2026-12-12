import { loadInvoices, type InvoiceRow } from "../data";
import InvoicesTable from "./InvoicesTable";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });

function lead(invoices: InvoiceRow[]): string {
  const pending = invoices.filter((invoice) => invoice.payment !== "Paid");
  if (!pending.length) return "כל החשבוניות שולמו.";
  return `${pending.length} ממתינות לתשלום, בסך ${money.format(pending.reduce((sum, invoice) => sum + invoice.total, 0))}. הן מופיעות ראשונות.`;
}

export default async function InvoicesPage() {
  let invoices: InvoiceRow[] | null = null;
  try { invoices = await loadInvoices(); } catch { invoices = null; }

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">חשבוניות</p><h1>{invoices ? `${invoices.length} חשבוניות שהופקו` : "חשבוניות"}</h1><p className="adm-lead">{!invoices ? "כל החשבוניות שהופקו, עם פירוט מע״מ וקובץ PDF" : lead(invoices)}</p></div>
      <div className={`adm-live${invoices ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{invoices ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {invoices ? <InvoicesTable invoices={invoices} /> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון חשבוניות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
