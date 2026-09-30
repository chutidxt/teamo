import Link from "next/link";
import { redirect } from "next/navigation";
import { Sprout } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { isConfigured } from "@/lib/env";
import { login, signup } from "@/app/actions";
import { ActionForm } from "./action-form";
import { Field, Input } from "./ui/field";
import { SubmitButton } from "./ui/submit-button";
import { Notice } from "./ui/notice";
import { safeNext } from "@/lib/validation";
export async function AuthScreen({
  register,
  next,
  error,
}: {
  register?: boolean;
  next?: string;
  error?: string;
}) {
  if (!isConfigured()) redirect("/setup");
  if (await currentUser()) redirect("/projects");
  return (
    <main
      id="main"
      className="mx-auto grid max-w-5xl gap-12 px-5 py-14 md:grid-cols-2 lg:py-20"
    >
      <section className="bg-secondary/70 hidden rounded-xl p-10 md:block">
        <Sprout className="text-primary mb-12 size-10" />
        <p className="text-primary text-xs font-bold tracking-widest">
          BETTER TOGETHER
        </p>
        <h2 className="mt-4 text-4xl leading-snug font-bold">
          คนละความถนัด
          <br />
          ความตั้งใจเดียวกัน
        </h2>
        <p className="text-muted-foreground mt-6 text-sm leading-8">
          ไม่ว่าคุณจะชอบเขียนโค้ด ออกแบบ หรืออยากลองสิ่งใหม่
          มีตำแหน่งที่เหมาะกับคุณในทีมสักทีมเสมอ
        </p>
      </section>
      <section className="py-3">
        <h1 className="text-3xl font-bold">
          {register ? "เริ่มต้นเส้นทางใหม่" : "ยินดีที่ได้เจอกันอีก"}
        </h1>
        <p className="text-muted-foreground mt-3 mb-8 text-sm">
          {register
            ? "สร้างบัญชีด้วยอีเมลมหาวิทยาลัย KMUTT"
            : "เข้าสู่ระบบเพื่อไปต่อกับทีมของคุณ"}
        </p>
        <Notice
          error={
            error === "confirmation"
              ? "ลิงก์ยืนยันไม่ถูกต้องหรือหมดอายุ กรุณาเข้าสู่ระบบหรือลองสมัครอีกครั้ง"
              : undefined
          }
        />
        <ActionForm action={register ? signup : login}>
          <input type="hidden" name="next" value={safeNext(next)} />
          <Field
            htmlFor="email"
            label="อีเมลมหาวิทยาลัย"
            help="@kmutt.ac.th หรือ @mail.kmutt.ac.th"
          >
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="name.surname@mail.kmutt.ac.th"
            />
          </Field>
          <Field
            htmlFor="password"
            label="รหัสผ่าน"
            help="อย่างน้อย 10 ตัวอักษร ใช้รหัสผ่านเฉพาะสำหรับ Teamo"
          >
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={10}
              maxLength={128}
              required
            />
          </Field>
          {register && (
            <p className="text-muted-foreground text-xs leading-6">
              หลังสมัคร กรุณายืนยันอีเมลก่อนสร้างโปรไฟล์
              ใช้ข้อมูลสมมติเท่านั้นระหว่างทดสอบตัวอย่าง
            </p>
          )}
          <SubmitButton>{register ? "สร้างบัญชี" : "เข้าสู่ระบบ"}</SubmitButton>
        </ActionForm>
        <p className="text-muted-foreground mt-7 text-sm">
          {register ? "มีบัญชีแล้ว?" : "ยังไม่มีบัญชี?"}{" "}
          <Link
            className="text-primary inline-flex min-h-11 items-center font-semibold"
            href={register ? "/login" : "/signup"}
          >
            {register ? "เข้าสู่ระบบ" : "สร้างบัญชี"}
          </Link>
        </p>
      </section>
    </main>
  );
}
