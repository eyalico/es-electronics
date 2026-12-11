# ES Electronics — מערכת ERP עם AI ואוטומציות

פרויקט גמר: מערכת לניהול חנות מוצרי חשמל ואלקטרוניקה. הלקוח מזמין באתר או שואל את הבוט, והאוטומציות מעדכנות את ההזמנה, המלאי והחשבונית. המנהל רואה הכול באפליקציה.

**זהו פרויקט לימודי.** התשלום הוא הדגמה בלבד ואין חיוב אמיתי.

## קישורים לבדיקה

| מה | קישור | איך נכנסים |
|---|---|---|
| 🛒 **אתר החנות** | **[es-electronics-erp.vercel.app](https://es-electronics-erp.vercel.app)** | פתוח לכולם. התחברות עם Google אינה חובה |
| 📊 **אפליקציית המנהלים** | **[es-link-flow.base44.app](https://es-link-flow.base44.app)** | רק למי שהוזמן, עם המייל שאליו נשלחה ההזמנה. תומר מתחבר עם `tomer@fooks.co.il`. [איך מקבלים גישה](#גישה-לאפליקציית-המנהלים) |
| 💬 **בוט שירות לקוחות בטלגרם** | **[EyalERPCustomerServiceBot](https://t.me/EyalERPCustomerServiceBot)** | פתוח לכולם |
| 🔐 **בוט מנהלים בטלגרם** | לפי תיאום | רק למנהל מורשה |
| ⚙️ **אוטומציות n8n** | **[תיקיית workflows](workflows)** | פתוח לכולם: קובץ ותמונה לכל אוטומציה. [למה לא דרך n8n](#צפייה-באוטומציות) |

כל הכלים פועלים בענן.

### גישה לאפליקציית המנהלים

האפליקציה מכילה נתוני לקוחות, ולכן היא פתוחה רק למוזמנים. לקבלת הזמנה, פנו ל[מפתח הפרויקט](https://github.com/eyalico) וציינו את כתובת המייל שאיתה תתחברו. ההזמנה נשלחת למייל הזה, ומתחברים איתו בלבד.

תומר, המרצה, כבר מוגדר באפליקציה כמנהל (admin), עם המייל `tomer@fooks.co.il`. כדי להיכנס, מתחברים לאפליקציה עם המייל הזה.

### צפייה באוטומציות

עורך ה-n8n דורש התחברות, ובגרסה החינמית משתמש נוסף לא רואה אוטומציות של משתמש אחר. לכן כל האוטומציות מוצגות כאן במאגר, בתיקייה [workflows](workflows): לכל אחת יש קובץ לייבוא ל-n8n ותמונה שלה כפי שהיא נראית בעורך.

## מה כדאי לבדוק

### 1. הזמנה מלאה באתר

1. נכנסים ל[אתר](https://es-electronics-erp.vercel.app), מוסיפים מוצר לעגלה וממשיכים לתשלום.
2. ממלאים פרטים וכתובת מייל שאפשר לקבל אליה חשבונית.
3. בוחרים **כרטיס אשראי — סימולציה** ומזינים פרטים מומצאים. **אין להזין כרטיס אמיתי.**
4. לוחצים על **המשך לאישור ההזמנה**.

**מה אמור לקרות:** נפתח חלון אישור, ההזמנה נרשמת והמלאי יורד. תוך דקה או שתיים נוצרת חשבונית PDF, נשמרת ב-Google Drive ונשלחת במייל. מי שמתחבר עם Google, באותה כתובת מייל שבהזמנה, יכול לפתוח אותה גם מהאזור האישי.

### 2. אפליקציית המנהלים

אחרי ההזמנה, נכנסים ל[אפליקציה](https://es-link-flow.base44.app) עם המייל המורשה (לתומר: `tomer@fooks.co.il`) ורואים את ההזמנה, החשבונית והמלאי המעודכן. לחיצה על אחת הקוביות בשורה העליונה של לוח הבקרה פותחת דוח פרטני.

### 3. פנייה באתר

ממלאים את טופס הפרטים בתחתית [האתר](https://es-electronics-erp.vercel.app), עם כתובת מייל שעוד לא נרשמה במערכת.

**מה אמור לקרות:** הפנייה נרשמת, ותוך כמה דקות מגיע מייל אישי. אם משיבים למייל עם שאלה, תוך 5 דקות לכל היותר מגיעה תשובה חכמה באותה שרשרת.

### 4. בוט שירות הלקוחות

שולחים ל[בוט](https://t.me/EyalERPCustomerServiceBot) שאלה, למשל:

- אילו מוצרים יש לכם?
- מה מדיניות ההחזרה?

## איך המערכת בנויה

```mermaid
flowchart TD
    site["אתר החנות<br/>Next.js, Vercel"] --> n8n
    app["אפליקציית מנהלים<br/>Base44"] --> n8n
    bots["בוטים בטלגרם"] <--> n8n
    n8n["אוטומציות n8n<br/>Docker, Oracle Cloud"] <--> airtable["Airtable<br/>מסד הנתונים"]
    n8n <--> ai["OpenAI + Qdrant<br/>מענה חכם"]
    n8n <--> google["Gmail + Google Drive<br/>מיילים וחשבוניות"]
```

| רכיב | תפקיד |
|---|---|
| **Next.js / Vercel** | אתר החנות. כל עדכון ב-GitHub מתפרסם אוטומטית |
| **Base44** | אפליקציית המנהלים |
| **n8n** | האוטומציות וה-API המרכזי, בקונטיינר Docker על שרת Oracle Cloud |
| **Airtable** | לקוחות, לידים, הזמנות, מוצרים, חשבוניות, קבלות ומשימות |
| **OpenAI + Qdrant** | תשובות הבוט לפי מידע העסק (RAG) |

## האוטומציות

| שם | מה היא עושה |
|---|---|
| WF1 | בודקת חשבונית חדשה ומחשבת מע״מ |
| WF3 | קולטת לידים ומונעת כפילויות |
| WF4a | שולחת מייל אישי אוטומטי לכל ליד חדש |
| WF4b | מזהה תשובות של לידים במייל ועונה להן אוטומטית בעזרת AI, לפי מאגר הידע ורשימת המוצרים |
| WF5 | עונה ללקוחות בטלגרם ובצ׳אט |
| WF6, WF7 | טוענות את מדיניות העסק והמוצרים למאגר הידע של הבוט |
| WF8 | מפיקה חשבונית PDF מעוצבת (באמצעות Gotenberg), שומרת ב-Drive ושולחת במייל |
| WF9 | בוט המנהלים, למורשים בלבד: דוחות, הזמנות, מלאי, משימות וחיפוש |
| WF13 | ה-API שמחבר את האתר והאפליקציה לנתונים |
| WF14 | מעדכנת את המלאי אחרי הזמנה |
| WF15 | מביאה מ-Drive את החשבונית להצגה באזור האישי |

המספור אינו רציף: בטבלה מופיעות רק האוטומציות של המערכת, בלי בדיקות וכלי עזר. הקבצים והתמונות של כולן נמצאים בתיקייה [workflows](workflows).
### צילומי מסך של האוטומציות

כך נראית כל אוטומציה בעורך של n8n. לחיצה על תמונה פותחת אותה בגודל מלא. פרטים רגישים הוסתרו.

**WF1 – בדיקת חשבונית חדשה** ([קובץ JSON](workflows/WF1%20-%20Validate%20New%20Invoice.json))

![WF1 - Validate New Invoice](workflows/images/WF1.png)

**WF3 – קליטת לידים** ([קובץ JSON](workflows/WF3%20-%20Lead%20Intake%20and%20Deduplication.json))

![WF3 - Lead Intake and Deduplication](workflows/images/WF3.png)

**WF4a – מייל ללידים** ([קובץ JSON](workflows/WF4a%20-%20Sales%20Email%20Draft.json))

![WF4a - Sales Email Draft](workflows/images/WF4a.png)

**WF4b – תשובה חכמה ללידים** ([קובץ JSON](workflows/WF4b%20-%20Detect%20Sales%20Replies.json))

![WF4b - Detect Sales Replies](workflows/images/WF4b.png)

**WF5 – בוט שירות הלקוחות** ([קובץ JSON](workflows/WF5%20-%20Telegram%20Customer%20Service%20RAG.json))

![WF5 - Telegram Customer Service RAG](workflows/images/WF5.png)

**WF6 – טעינת המדיניות למאגר הידע** ([קובץ JSON](workflows/WF6%20-%20Load%20Policy%20to%20Qdrant.json))

![WF6 - Load Policy to Qdrant](workflows/images/WF6.png)

**WF7 – טעינת המוצרים למאגר הידע** ([קובץ JSON](workflows/WF7%20-%20Load%20Products%20to%20Qdrant.json))

![WF7 - Load Products to Qdrant](workflows/images/WF7.png)

**WF8 – חשבונית PDF ומייל** ([קובץ JSON](workflows/WF8%20-%20Invoice%20PDF%20and%20Email.json))

![WF8 - Invoice PDF and Email](workflows/images/WF8.png)

**WF9 – בוט המנהלים** ([קובץ JSON](workflows/WF9%20-%20Manager%20Authorization.json))

![WF9 - Manager Authorization](workflows/images/WF9.png)

**WF13 – ה-API המרכזי** ([קובץ JSON](workflows/WF13%20-%20Central%20API.json))

![WF13 - Central API](workflows/images/WF13.png)

**WF14 – עדכון מלאי** ([קובץ JSON](workflows/WF14%20-%20Order%20Stock%20Deduction.json))

![WF14 - Order Stock Deduction](workflows/images/WF14.png)

**WF15 – חשבונית באזור האישי** ([קובץ JSON](workflows/WF15%20-%20Invoice%20PDF%20for%20Customers.json))

![WF15 - Invoice PDF for Customers](workflows/images/WF15.png)


## אבטחה

- מפתחות וסיסמאות אינם נשמרים ב-GitHub.
- האתר פונה לנתונים רק דרך השרת, כך שמפתחות הגישה לא מגיעים לדפדפן.
- ה-API מאפשר רק פעולות וטבלאות שאושרו מראש.
- החשבוניות נשמרות פרטיות ב-Drive, וכל לקוח מחובר יכול לפתוח רק את שלו.
- אפליקציית המנהלים ובוט המנהלים פתוחים למורשים בלבד.

## מה יש במאגר

| קובץ או תיקייה | תוכן |
|---|---|
| [landing-page](landing-page) | הקוד של אתר החנות |
| [workflows](workflows) | האוטומציות עצמן בפורמט JSON (Export to JSON), עם צילום מסך של כל אחת |
| [templates](templates) | תבנית החשבונית, עם חשבונית לדוגמה ב-HTML וב-PDF |
| [docs](docs) | המסמכים שנטענו למאגר הידע (RAG): [שאלות נפוצות ומדיניות](docs/ES-electronics-faq.md) ו[קטלוג המוצרים](docs/products-catalog.md) |
| [מפת-חיבורי-המוצר.md](מפת-חיבורי-המוצר.md) | מסלול הלקוח והמנהל |
| [docs/archive](docs/archive/תוכנית-ביצוע-פרויקט-ERP.md) | ארכיון: תוכנית העבודה המקורית, מהתקופה שבה המערכת רצה מקומית |
| [design-system](design-system/es-electronics/MASTER.md) | עקרונות העיצוב |

אפליקציית המנהלים נבנתה ב-Base44 והאוטומציות ב-n8n. ייצוא מעודכן של 12 האוטומציות, עם תמונה של כל אחת, נמצא בתיקייה [workflows](workflows), בלי פרטים סודיים.

## הרצת האתר מקומית

נדרש Node.js.

```bash
cd landing-page
npm install
npm run dev
```

לפני ההרצה יש ליצור את הקובץ `landing-page/.env.local` לפי [הדוגמה](landing-page/.env.example). בלי מפתחות, האתר ייפתח ללא מוצרים והזמנות.
