"use client";

import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const LINKS = [
  { href: "/admin", label: "לוח בקרה", icon: "M4 13h6V4H4zm0 7h6v-5H4zm10 0h6v-9h-6zm0-16v5h6V4z" },
  { href: "/admin/orders", label: "הזמנות", icon: "M6 6h15l-2 8H8L6 3H3m5 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2m10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2" },
  { href: "/admin/products", label: "מוצרים ומלאי", icon: "M12 3 3 7.5 12 12l9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" },
  { href: "/admin/purchasing", label: "רכש", icon: "M3 7h11v9H3zm11 3h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01" },
  { href: "/admin/invoices", label: "חשבוניות", icon: "M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zm3 5h4m-4 4h4" },
  { href: "/admin/leads", label: "לידים", icon: "M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0" },
  { href: "/admin/tasks", label: "משימות", icon: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return <nav>
    {LINKS.map((link) => {
      const current = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
      return <a key={link.href} href={link.href} className={current ? "is-current" : undefined} aria-current={current ? "page" : undefined}><Icon d={link.icon} />{link.label}</a>;
    })}
  </nav>;
}
