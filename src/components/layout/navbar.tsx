import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { AccountLink, NavLinks } from "./nav-links";

export function Navbar({ displayName, avatarUrl }: { displayName: string; avatarUrl?: string | null }) {
  const account = <AccountLink displayName={displayName} avatarUrl={avatarUrl} />;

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

        <MobileMenu>
          <NavLinks vertical />
          <div className="mt-2 border-t border-border pt-2">{account}</div>
        </MobileMenu>
      </nav>
    </header>
  );
}
