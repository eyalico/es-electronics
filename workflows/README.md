# אוטומציות n8n

ייצוא של 12 האוטומציות של המערכת, מעודכן ל-10.12.2026: 10 שפועלות בשרת, ועוד WF6 ו-WF7 שמופעלות ידנית לטעינת מאגר הידע.

לכל אוטומציה יש קובץ JSON לייבוא ל-n8n ותמונה שלה כפי שהיא נראית בעורך.

| אוטומציה | מה היא עושה | תמונה |
|---|---|---|
| [WF1](WF1%20-%20Validate%20New%20Invoice.json) | בודקת חשבונית חדשה ומחשבת מע״מ | [תמונה](#wf1) |
| [WF3](WF3%20-%20Lead%20Intake%20and%20Deduplication.json) | קולטת לידים ומונעת כפילויות | [תמונה](#wf3) |
| [WF4a](WF4a%20-%20Sales%20Email%20Draft.json) | שולחת מייל אישי אוטומטי לכל ליד חדש | [תמונה](#wf4a) |
| [WF4b](WF4b%20-%20Detect%20Sales%20Replies.json) | מזהה תשובות של לידים במייל ועונה להן בעזרת AI | [תמונה](#wf4b) |
| [WF5](WF5%20-%20Telegram%20Customer%20Service%20RAG.json) | בוט שירות הלקוחות בטלגרם | [תמונה](#wf5) |
| [WF6](WF6%20-%20Load%20Policy%20to%20Qdrant.json) | טוענת את מדיניות החנות למאגר הידע (ידני) | [תמונה](#wf6) |
| [WF7](WF7%20-%20Load%20Products%20to%20Qdrant.json) | טוענת את קטלוג המוצרים למאגר הידע (ידני) | [תמונה](#wf7) |
| [WF8](WF8%20-%20Invoice%20PDF%20and%20Email.json) | מפיקה חשבונית PDF, שומרת ב-Drive ושולחת במייל | [תמונה](#wf8) |
| [WF9](WF9%20-%20Manager%20Authorization.json) | בוט המנהלים בטלגרם, למורשים בלבד | [תמונה](#wf9) |
| [WF13](WF13%20-%20Central%20API.json) | ה-API שמחבר את האתר והאפליקציה לנתונים | [תמונה](#wf13) |
| [WF14](WF14%20-%20Order%20Stock%20Deduction.json) | מעדכנת את המלאי אחרי הזמנה | [תמונה](#wf14) |
| [WF15](WF15%20-%20Invoice%20PDF%20for%20Customers.json) | מביאה מ-Drive את החשבונית להצגה באזור האישי | [תמונה](#wf15) |

## מה הוסר מהקבצים

כדי שאפשר יהיה לפרסם אותם, פרטים רגישים הוחלפו בסימונים, גם בקבצים וגם בתמונות:

| סימון | מה היה שם |
|---|---|
| `<secret>` | החלק הסודי בכתובת ה-webhook |
| `<n8n-host>` | כתובת השרת |
| `<qdrant-cluster>` | כתובת מאגר הידע |
| `<email>` | כתובות מייל |
| `<telegram-chat-id>` / `<chat-id>` | מספר הטלגרם של המנהל המורשה |

סיסמאות ומפתחות גישה לא נכללים בייצוא. הם נשמרים מוצפנים ב-n8n, והקבצים מפנים אליהם רק לפי שם.

## ייבוא

ב-n8n: **Workflows → Import from File**. אחרי הייבוא יש לחבר מחדש את פרטי הגישה (Airtable, Gmail, Google Drive, OpenAI, Qdrant, Telegram) ולהחליף את הסימונים בערכים אמיתיים.

## תמונות

לחיצה על תמונה פותחת אותה בגודל מלא.

### WF1
![WF1 - Validate New Invoice](images/WF1.png)

### WF3
![WF3 - Lead Intake and Deduplication](images/WF3.png)

### WF4a
![WF4a - Sales Email Draft](images/WF4a.png)

### WF4b
![WF4b - Detect Sales Replies](images/WF4b.png)

### WF5
![WF5 - Telegram Customer Service RAG](images/WF5.png)

### WF6
![WF6 - Load Policy to Qdrant](images/WF6.png)

### WF7
![WF7 - Load Products to Qdrant](images/WF7.png)

### WF8
![WF8 - Invoice PDF and Email](images/WF8.png)

### WF9
![WF9 - Manager Authorization](images/WF9.png)

### WF13
![WF13 - Central API](images/WF13.png)

### WF14
![WF14 - Order Stock Deduction](images/WF14.png)

### WF15
![WF15 - Invoice PDF for Customers](images/WF15.png)
