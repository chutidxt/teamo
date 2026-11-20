"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/my-projects", label: "My Projects" },
  { href: "/applications", label: "My Applications" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** ลิงก์ My Account ใน Navbar: มีพื้นสีพีชเมื่ออยู่ที่หน้า /account */
export function AccountLink({ displayName, avatarUrl }: { displayName: string; avatarUrl?: string | null }) {
  const active = isActive(usePathname(), "/account");
  return (
    <Link
      href="/account"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-navy focus-visible:outline-2 focus-visible:outline-primary",
        active ? "bg-soft-peach" : "hover:bg-gray-bg",
      )}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="size-9 rounded-full object-cover" />
      ) : (
        <span className="flex size-9 items-center justify-center rounded-full bg-gray-bg text-xs font-semibold text-gray-text">
          {displayName.slice(0, 1).toUpperCase()}
        </span>
      )}
      My Account
    </Link>
  );
}

export function NavLinks({ vertical = false }: { vertical?: boolean }) {
  const pathname = usePathname();
  return (
    <ul className={cn("flex gap-1", vertical && "flex-col")}>
      {NAV_ITEMS.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-navy hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-primary",
              isActive(pathname, item.href) && "text-primary",
            )}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
