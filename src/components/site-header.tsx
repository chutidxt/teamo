import Link from "next/link";
import { ArrowUpRight, Sprout } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { signout } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
export async function SiteHeader() {
  const account = await currentUser();
  return (
    <header className="bg-background/95 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-3 sm:gap-x-6 lg:px-8">
        <Link
          href="/"
          aria-label="Teamo หน้าแรก"
          className="text-primary font-display flex min-h-11 items-center gap-2 text-2xl font-extrabold tracking-tight"
        >
          <Sprout className="hidden size-6 sm:block" />
          teamo<span className="text-accent">.</span>
        </Link>
        <nav
          aria-label="เมนูหลัก"
          className="order-3 flex w-full gap-1 overflow-x-auto text-sm md:order-2 md:w-auto"
        >
          <Link
            href="/projects"
            className={buttonVariants({
              variant: "ghost",
              className: "shrink-0",
            })}
          >
            ค้นหาโปรเจกต์
          </Link>
          {account && (
            <>
              <Link
                href="/my-projects"
                className={buttonVariants({
                  variant: "ghost",
                  className: "shrink-0",
                })}
              >
                โปรเจกต์ของฉัน
              </Link>
              <Link
                href="/applications"
                className={buttonVariants({
                  variant: "ghost",
                  className: "shrink-0",
                })}
              >
                ใบสมัคร
              </Link>
            </>
          )}
        </nav>
        <div className="order-2 flex items-center gap-2 md:order-3">
          {account ? (
            <>
              <Link
                href="/profile"
                className={buttonVariants({ variant: "secondary" })}
              >
                {account.profile?.first_name || "สร้างโปรไฟล์"}
              </Link>
              <form action={signout}>
                <Button type="submit" variant="ghost">
                  ออกจากระบบ
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost" })}
              >
                เข้าสู่ระบบ
              </Link>
              <Link href="/signup" className={buttonVariants()}>
                เริ่มต้น <ArrowUpRight className="size-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
