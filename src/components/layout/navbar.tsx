import Link from "next/link";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function Navbar({ displayName, avatarUrl }: { displayName: string; avatarUrl?: string | null }) {
  const account = (
    <Link href="/account" className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-navy hover:bg-gray-bg">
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

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-pure-white">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4">
        <div className="flex items-center gap-8">
          <Logo />
          <div className="hidden md:block">
            <NavLinks />
          </div>
        </div>
        <div className="hidden md:block">{account}</div>

        <details className="relative md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg px-3 text-xl text-navy hover:bg-gray-bg" aria-label="เปิดเมนู">
            ☰
          </summary>
          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-pure-white p-2 shadow-lg">
            <NavLinks vertical />
            <div className="mt-2 border-t border-border pt-2">{account}</div>
          </div>
        </details>
      </nav>
    </header>
  );
}
