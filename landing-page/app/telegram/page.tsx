"use client";

import { useState } from "react";

const botUsername = "EyalERPCustomerServiceBot";

export default function TelegramPage() {
  const [copied, setCopied] = useState(false);

  async function copyUsername() {
    try {
      await navigator.clipboard.writeText(`@${botUsername}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return <main className="telegram-page">
    <div className="telegram-page-shell">
      <a className="telegram-back" href="/">← חזרה לאתר ES Electronics</a>
      <div className="telegram-page-card">
        <span className="telegram-page-mark" aria-hidden="true">ES</span>
        <p className="eyebrow">שירות הלקוחות שלנו</p>
        <h1>בואו נדבר ב־Telegram</h1>
        <p className="telegram-page-intro">בחרו איך לפתוח את השיחה עם הבוט שלנו. אם הדפדפן לא מצליח לפתוח את Telegram, אפשר להשתמש באפליקציה או לחפש בה את שם הבוט.</p>
        <div className="telegram-page-actions">
          <a className="button button-primary" href={`tg://resolve?domain=${botUsername}`}>פתיחת הבוט באפליקציה</a>
          <a className="button telegram-browser-button" href={`https://t.me/${botUsername}`} target="_blank" rel="noopener noreferrer">פתיחה בדפדפן</a>
        </div>
        <div className="telegram-copy-row">
          <span dir="ltr">@{botUsername}</span>
          <button type="button" onClick={copyUsername}>{copied ? "הועתק" : "העתקת שם הבוט"}</button>
        </div>
        <p className="telegram-page-hint" role="status">{copied ? "שם הבוט הועתק. חפשו אותו באפליקציית Telegram." : "אפשר גם לחפש את שם הבוט ישירות באפליקציית Telegram."}</p>
      </div>
    </div>
  </main>;
}
