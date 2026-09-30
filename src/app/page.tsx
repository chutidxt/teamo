import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Palette,
  Sprout,
  UsersRound,
  Check,
  Sparkles,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { browseProjects, counts } from "@/lib/data";
import { ProjectCard } from "@/components/project-card";
import { isConfigured } from "@/lib/env";
import { EmptyState } from "@/components/ui/empty-state";
export default async function Home() {
  const [{ projects }, accepted] = await Promise.all([
    browseProjects({ status: "OPEN" }),
    counts(),
  ]);
  return (
    <main id="main">
      <section className="surface-grid overflow-hidden border-b">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-24">
          <div>
            <Badge>
              <Sprout className="mr-1 size-3.5" /> BUILT FOR KMUTT STUDENTS
            </Badge>
            <h1 className="mt-6 text-5xl leading-[1.18] font-extrabold tracking-tight sm:text-6xl">
              ไอเดียดี ๆ<br />
              เริ่มที่<span className="text-primary">ทีมที่ใช่</span>
              <span className="text-accent">.</span>
            </h1>
            <p className="text-muted-foreground mt-6 max-w-lg text-base leading-8">
              หาคนที่อยากสร้างสิ่งเดียวกันกับคุณ
              <br />
              เลือกโปรเจกต์ที่สนใจ สมัครตำแหน่งที่ถนัด แล้วเริ่มต้นไปด้วยกัน
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/projects" className={buttonVariants({ size: "lg" })}>
                ค้นหาโปรเจกต์ <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/projects/new"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                ชวนคนมาทำโปรเจกต์
              </Link>
            </div>
            <p className="text-muted-foreground mt-6 flex items-center gap-2 text-xs">
              <Check className="text-primary size-4" />
              สำหรับนักศึกษา KMUTT · สมัครผ่านตำแหน่ง · เจ้าของเลือกทีม
            </p>
          </div>
          <div
            aria-label="ตัวอย่างกระบวนการหาเพื่อนร่วมทีม"
            className="relative mx-auto w-full max-w-sm"
          >
            <div className="bg-secondary absolute inset-5 rotate-6 rounded-xl" />
            <div className="bg-card relative space-y-6 rounded-xl border p-7 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-primary font-display text-xs font-bold tracking-widest">
                  YOUR NEXT CHAPTER
                </span>
                <Sparkles className="text-accent size-5" />
              </div>
              <div className="bg-primary text-primary-foreground rounded-lg p-5">
                <p className="text-xs opacity-75">จากไอเดียเล็ก ๆ</p>
                <p className="mt-3 text-2xl font-bold">สู่โปรเจกต์ของเรา</p>
                <p className="mt-2 text-sm opacity-80">
                  มีคุณ มีทีม มีความเป็นไปได้
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    icon: Code2,
                    label: "Developer",
                    text: "สร้างให้ใช้งานได้จริง",
                  },
                  {
                    icon: Palette,
                    label: "Designer",
                    text: "ทำให้ทุกอย่างใช้ง่าย",
                  },
                  {
                    icon: UsersRound,
                    label: "คุณ + เพื่อนร่วมทีม",
                    text: "เก่งคนละอย่าง ไปได้ไกลด้วยกัน",
                  },
                ].map(({ icon: Icon, label, text }) => (
                  <div
                    className="flex items-center gap-3 rounded-lg border p-3"
                    key={label}
                  >
                    <span className="bg-secondary text-primary grid size-11 shrink-0 place-items-center rounded-lg">
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{label}</p>
                      <p className="text-muted-foreground text-xs">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                ภาพประกอบแนวคิด · ทุกทีมเริ่มจากการสมัครตำแหน่ง
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-primary mb-2 text-xs font-bold tracking-widest">
              FIND YOUR PEOPLE
            </p>
            <h2 className="text-2xl font-bold">โปรเจกต์ที่กำลังหาเพื่อน</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              โอกาสเริ่มต้นสิ่งใหม่ รอคุณอยู่
            </p>
          </div>
          <Link
            href="/projects"
            className="text-primary flex min-h-11 items-center gap-2 text-sm font-semibold"
          >
            ดูทั้งหมด <ArrowUpRight className="size-4" />
          </Link>
        </div>
        {projects.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((p) => (
              <ProjectCard key={p.project_id} project={p} accepted={accepted} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={
              isConfigured() ? "ทีมแรกอาจเริ่มจากคุณ" : "พร้อมเริ่มต้น Teamo"
            }
          >
            <p>
              {isConfigured()
                ? "ยังไม่มีโปรเจกต์เปิดรับ ลองสร้างไอเดียของคุณแล้วชวนเพื่อนเข้าทีม"
                : "เชื่อมต่อ Supabase เพื่อเริ่มสร้างโปรไฟล์และโปรเจกต์"}
            </p>
            <Link
              href={isConfigured() ? "/projects/new" : "/setup"}
              className="text-primary mt-3 inline-flex min-h-11 items-center font-semibold"
            >
              {isConfigured() ? "สร้างโปรเจกต์ →" : "ดูวิธีเริ่มต้น →"}
            </Link>
          </EmptyState>
        )}
      </section>
      <section className="bg-secondary/60 border-y">
        <div className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
          <h2 className="mb-8 text-2xl font-bold">
            จากคนที่ยังไม่รู้จัก สู่ทีมเดียวกัน
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              [
                "01",
                "บอกให้รู้จักคุณ",
                "สร้างโปรไฟล์ เลือก Skill และบอกสิ่งที่อยากทำ",
              ],
              [
                "02",
                "เลือกโอกาสที่ใช่",
                "ค้นหาโปรเจกต์ เลือกตำแหน่ง และส่งข้อความแนะนำตัว",
              ],
              [
                "03",
                "เริ่มไปด้วยกัน",
                "เจ้าของพิจารณาใบสมัคร เมื่อได้รับเลือกก็เป็นส่วนหนึ่งของทีม",
              ],
            ].map(([n, t, d]) => (
              <div key={n}>
                <span className="text-primary font-display text-3xl font-bold">
                  {n}
                  <span className="text-accent">.</span>
                </span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-7">
                  {d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
