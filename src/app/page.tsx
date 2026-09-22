import {
  ArrowRight,
  BriefcaseBusiness,
  Code2,
  Palette,
  Search,
  UsersRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const roles = [
  {
    icon: Code2,
    title: "Frontend Developer",
    project: "KMUTT Campus Companion",
    skills: ["React", "TypeScript"],
    remaining: 1,
  },
  {
    icon: BriefcaseBusiness,
    title: "Backend Developer",
    project: "Smart Canteen Queue",
    skills: ["Node.js", "PostgreSQL"],
    remaining: 2,
  },
  {
    icon: Palette,
    title: "UI/UX Designer",
    project: "Student Wellness Hub",
    skills: ["Figma", "UX Research"],
    remaining: 1,
  },
];

export default function Home() {
  return (
    <main>
      <header className="bg-background/90 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <a
            className="font-display text-primary text-xl font-extrabold tracking-[-0.04em]"
            href="#"
          >
            teamo<span className="text-accent">.</span>
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            <a className="text-primary" href="#projects">
              ค้นหาโปรเจกต์
            </a>
            <a
              className="text-muted-foreground hover:text-foreground"
              href="#how"
            >
              วิธีใช้งาน
            </a>
            <a
              className="text-muted-foreground hover:text-foreground"
              href="#about"
            >
              เกี่ยวกับเรา
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button className="hidden sm:inline-flex" variant="ghost">
              เข้าสู่ระบบ
            </Button>
            <Button>สร้างโปรไฟล์</Button>
          </div>
        </div>
      </header>

      <section className="surface-grid relative overflow-hidden border-b">
        <div className="bg-secondary/80 absolute top-20 -left-20 size-64 rounded-full blur-3xl" />
        <div className="bg-accent/20 absolute top-0 -right-24 size-72 rounded-full blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <Badge>สำหรับนักศึกษา KMUTT</Badge>
            <h1 className="font-display mt-6 text-5xl leading-[1.08] font-extrabold tracking-[-0.05em] sm:text-6xl">
              เจอทีมที่ใช่
              <br />
              ให้โปรเจกต์ไปได้ไกล
            </h1>
            <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-8">
              ค้นหาโปรเจกต์ที่ตรงกับความสนใจ เลือกตำแหน่งที่เข้ากับทักษะ
              และสมัครร่วมทีมอย่างเป็นระบบ
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg">
                สำรวจโปรเจกต์ <ArrowRight className="size-4" />
              </Button>
              <Button size="lg" variant="outline">
                <UsersRound className="size-4" /> สร้างโปรเจกต์ของคุณ
              </Button>
            </div>
          </div>

          <Card className="border-primary/10 relative self-end overflow-hidden">
            <div className="bg-primary text-primary-foreground border-b p-6">
              <p className="text-primary-foreground/70 text-sm font-medium">
                ตำแหน่งที่กำลังเปิดรับ
              </p>
              <p className="font-display mt-2 text-3xl font-bold">24 ตำแหน่ง</p>
            </div>
            <CardContent className="grid gap-3 p-5">
              {[
                ["Frontend Developer", "8 โปรเจกต์"],
                ["Backend Developer", "7 โปรเจกต์"],
                ["UI/UX Designer", "5 โปรเจกต์"],
              ].map(([name, count]) => (
                <div
                  className="bg-muted/70 flex items-center justify-between rounded-lg px-4 py-3"
                  key={name}
                >
                  <span className="font-semibold">{name}</span>
                  <span className="text-muted-foreground text-sm">{count}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8" id="projects">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-primary text-sm font-bold tracking-[0.18em] uppercase">
              Open roles
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">
              ตำแหน่งที่น่าสนใจ
            </h2>
            <p className="text-muted-foreground mt-2">
              ตัวอย่างหน้าตา UI เริ่มต้น ข้อมูลจริงจะมาจาก Supabase
            </p>
          </div>
          <Button variant="outline">
            <Search className="size-4" /> ดูทั้งหมด
          </Button>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {roles.map((role) => (
            <Card
              className="group transition hover:-translate-y-1"
              key={role.title}
            >
              <CardHeader>
                <div className="bg-secondary text-primary mb-3 flex size-11 items-center justify-center rounded-lg">
                  <role.icon className="size-5" />
                </div>
                <CardTitle>{role.title}</CardTitle>
                <CardDescription>{role.project}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {role.skills.map((skill) => (
                    <Badge className="bg-muted text-foreground" key={skill}>
                      {skill}
                    </Badge>
                  ))}
                </div>
                <div className="mt-6 flex items-center justify-between border-t pt-4 text-sm">
                  <span className="text-muted-foreground">
                    ต้องการอีก {role.remaining} คน
                  </span>
                  <span className="text-primary font-semibold group-hover:underline">
                    ดูรายละเอียด
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="bg-card border-t" id="about">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span className="font-display text-primary font-bold">teamo.</span>
          <span>สร้างทีมที่ดี เริ่มจากการเจอคนที่เหมาะ</span>
        </div>
      </footer>
    </main>
  );
}
