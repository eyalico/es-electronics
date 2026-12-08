import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ES Electronics | פתרונות אלקטרוניקה לבית",
  description: "ייעוץ אישי, מוצרי חשמל ואלקטרוניקה ושירות שאפשר לסמוך עליו.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
