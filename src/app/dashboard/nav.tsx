"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/requests", label: "Requests" },
  { href: "/dashboard/reviews", label: "Reviews" },
  { href: "/dashboard/feedback", label: "Private feedback" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/billing", label: "Billing" },
];

export function Nav({ feedbackCount }: { feedbackCount: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map((i) => {
        const active = i.href === "/dashboard" ? path === i.href : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center justify-between whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
              active ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {i.label}
            {i.label === "Private feedback" && feedbackCount > 0 && (
              <span className="ml-2 rounded-full bg-rose-500 px-1.5 text-xs text-white">{feedbackCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
