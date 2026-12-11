import type { Metadata } from "next";
import "./globals.css";

const title = "ES Electronics | פתרונות אלקטרוניקה לבית";
const description = "ייעוץ אישי, מוצרי חשמל ואלקטרוניקה ושירות שאפשר לסמוך עליו.";

// Icons and the share image come from app/icon.png, app/apple-icon.png and app/opengraph-image.png.
export const metadata: Metadata = {
  metadataBase: new URL("https://es-electronics-erp.vercel.app"),
  title,
  description,
  applicationName: "ES Electronics",
  openGraph: { type: "website", url: "/", siteName: "ES Electronics", locale: "he_IL", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
