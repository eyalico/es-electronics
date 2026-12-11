# תבניות חשבוניות

| קובץ | תוכן |
|---|---|
| [invoice-template.js](invoice-template.js) | התבנית עצמה: הפונקציה שבונה את החשבונית, כפי שהיא רצה באוטומציה [WF8](../workflows/WF8%20-%20Invoice%20PDF%20and%20Email.json) |
| [invoice-example.html](invoice-example.html) | חשבונית לדוגמה שנבנתה מהתבנית, עם פרטים מומצאים |
| [invoice-example.pdf](invoice-example.pdf) | אותה חשבונית כ-PDF |

## איך זה עובד

1. האוטומציה WF8 מוצאת חשבונית חדשה ב-Airtable, ואת הלקוח וההזמנה שלה.
2. התבנית בונה מהם מסמך HTML בעברית, מימין לשמאל, בגודל A4.
3. השירות Gotenberg ממיר את המסמך ל-PDF.
4. ה-PDF נשמר ב-Google Drive ונשלח ללקוח במייל.

## דוגמה

![חשבונית לדוגמה](invoice-example.png)
