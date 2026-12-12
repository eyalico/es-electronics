import { loadInvoices, type InvoiceRow } from "../data";
import InvoicesTable from "./InvoicesTable";

export default async function InvoicesPage() {
  let invoices: InvoiceRow[] | null = null;
  try { invoices = await loadInvoices(); } catch { invoices = null; }

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">ניהול</p><h1>חשבוניות</h1><p className="adm-lead">כל החשבוניות שהופקו, עם פירוט מע״מ וקובץ PDF</p></div>
      <div className={`adm-live${invoices ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{invoices ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {invoices ? <InvoicesTable invoices={invoices} /> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון חשבוניות</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}
