# אוטומציות n8n

ייצוא של 10 האוטומציות הפעילות בשרת, מעודכן ל-10.12.2026.

| קובץ | מה הוא עושה |
|---|---|
| [WF1](WF1%20-%20Validate%20New%20Invoice.json) | בודק חשבונית חדשה ומחשב מע״מ |
| [WF3](WF3%20-%20Lead%20Intake%20and%20Deduplication.json) | קולט לידים ומונע כפילויות |
| [WF4a](WF4a%20-%20Sales%20Email%20Draft.json) | שולח מייל אישי אוטומטי לכל ליד חדש |
| [WF4b](WF4b%20-%20Detect%20Sales%20Replies.json) | מזהה תשובות של לידים במייל ועונה להן בעזרת AI |
| [WF5](WF5%20-%20Telegram%20Customer%20Service%20RAG.json) | בוט שירות הלקוחות בטלגרם |
| [WF8](WF8%20-%20Invoice%20PDF%20and%20Email.json) | מפיק חשבונית PDF, שומר ב-Drive ושולח במייל |
| [WF9](WF9%20-%20Manager%20Authorization.json) | בוט המנהלים בטלגרם, למורשים בלבד |
| [WF13](WF13%20-%20Central%20API.json) | ה-API שמחבר את האתר והאפליקציה לנתונים |
| [WF14](WF14%20-%20Order%20Stock%20Deduction.json) | מעדכן את המלאי אחרי הזמנה |
| [WF15](WF15%20-%20Invoice%20PDF%20for%20Customers.json) | מביא מ-Drive את החשבונית להצגה באזור האישי |

## מה הוסר מהקבצים

כדי שאפשר יהיה לפרסם אותם, פרטים רגישים הוחלפו בסימונים:

| סימון | מה היה שם |
|---|---|
| `<secret>` | החלק הסודי בכתובת ה-webhook |
| `<n8n-host>` | כתובת השרת |
| `<qdrant-cluster>` | כתובת מאגר הידע |
| `<email>` | כתובות מייל |
| `<telegram-chat-id>` | מספר הטלגרם של המנהל המורשה |

סיסמאות ומפתחות גישה לא נכללים בייצוא. הם נשמרים מוצפנים ב-n8n, והקבצים מפנים אליהם רק לפי שם.

## ייבוא

ב-n8n: **Workflows → Import from File**. אחרי הייבוא יש לחבר מחדש את פרטי הגישה (Airtable, Gmail, Google Drive, OpenAI, Qdrant, Telegram) ולהחליף את הסימונים בערכים אמיתיים.
