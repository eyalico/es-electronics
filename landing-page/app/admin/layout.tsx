import type { Metadata } from "next";
import { signedInEmail } from "../account/data";
import { adminEmails, isAdminEmail } from "./data";
import AdminNav from "./AdminNav";
import "./admin.css";

export const metadata: Metadata = { title: "ניהול | ES Electronics", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Every admin page passes through here, so the manager check lives in one place.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const email = await signedInEmail();
  if (!email) return <Gate title="כניסה לניהול" text="הכניסה מיועדת למנהלי ES Electronics. התחברו עם חשבון Google המורשה." />;
  if (!isAdminEmail(email)) return <Gate title="אין הרשאת ניהול" text={adminEmails().length === 0 ? `רשימת המנהלים (ADMIN_EMAILS) לא מוגדרת בשרת, ולכן אף חשבון עוד לא יכול להיכנס. החשבון המחובר: ${email}.` : `החשבון ${email} אינו ברשימת המנהלים. אפשר להתחבר עם חשבון אחר.`} switchAccount />;

  return <div className="adm" dir="rtl">
    <aside className="adm-side" aria-label="ניווט ניהול">
      <a className="adm-brand" href="/admin"><span>ES</span><div><b>ES Electronics</b><small>מרכז ניהול</small></div></a>
      <AdminNav />
      <div className="adm-user"><span>{email.slice(0, 1).toUpperCase()}</span><div><small>מחובר כ־</small><b dir="ltr">{email}</b></div></div>
      <div className="adm-side-links"><a href="/">לאתר החנות ←</a><form action="/api/auth/logout" method="post"><button type="submit">התנתקות</button></form></div>
    </aside>
    <main className="adm-main">{children}</main>
  </div>;
}

function Gate({ title, text, switchAccount }: { title: string; text: string; switchAccount?: boolean }) {
  return <main className="adm-gate" dir="rtl"><section><span className="adm-gate-mark">ES</span><p className="adm-eyebrow">מרכז הניהול</p><h1>{title}</h1><p>{text}</p>
    <a className="adm-button" href="/api/auth/google?next=/admin">{switchAccount ? "החלפת חשבון" : "כניסה עם Google"}</a>
    <a className="adm-gate-back" href="/">← חזרה לאתר</a></section></main>;
}
