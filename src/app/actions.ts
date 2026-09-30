"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import {
  applicationSchema,
  emailSchema,
  passwordSchema,
  profileSchema,
  projectSchema,
  positionSchema,
  skillSchema,
  safeNext,
} from "@/lib/validation";
import { isMemberLimitValid } from "@/lib/project-rules";

function errorText(error: { message: string; code?: string }) {
  if (error.code === "23505")
    return "ข้อมูลซ้ำ: รหัสนักศึกษา ตำแหน่ง หรือใบสมัครนี้มีอยู่แล้ว";
  const messages: [string, string][] = [
    ["Only the", "คุณไม่มีสิทธิ์ดำเนินการนี้"],
    ["pending", "ใบสมัครนี้ถูกตัดสินหรือยกเลิกไปแล้ว"],
    ["already full", "ตำแหน่งนี้รับคนครบแล้ว"],
    ["already a member", "ผู้สมัครเป็นสมาชิกโปรเจกต์นี้แล้ว"],
    ["exceed max_members", "จำนวนตำแหน่งรวมเจ้าของเกินขนาดทีม"],
    ["with applications", "ลบตำแหน่งที่มีใบสมัครแล้วไม่ได้ ให้ปิดรับแทน"],
    [
      "Invalid position capacity",
      "จำนวนรับต้องไม่น้อยกว่าคนที่ได้รับเลือกแล้ว",
    ],
    ["not accepting", "ตำแหน่งนี้ปิดรับหรือเลยกำหนดสมัครแล้ว"],
    ["Invalid login", "อีเมลหรือรหัสผ่านไม่ถูกต้อง"],
    ["Email not confirmed", "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"],
    ["rate limit", "ส่งคำขอบ่อยเกินไป กรุณารอสักครู่"],
    ["Confirm your", "กรุณายืนยันอีเมลมหาวิทยาลัยก่อน"],
  ];
  return (
    messages.find(([match]) =>
      error.message.toLowerCase().includes(match.toLowerCase()),
    )?.[1] ?? "ดำเนินการไม่สำเร็จ กรุณาตรวจข้อมูลและลองอีกครั้ง"
  );
}
const credentials = z.object({ email: emailSchema, password: passwordSchema });
export async function login(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return { error: errorText(error) };
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}
export async function signup(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const origin = (await headers()).get("origin");
  if (!origin) return { error: "ไม่สามารถระบุที่อยู่เว็บได้" };
  const db = await createClient();
  const { data, error } = await db.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: errorText(error) };
  if (data.session) redirect("/profile/edit");
  return {
    success:
      "ตรวจกล่องอีเมลมหาวิทยาลัย แล้วกดลิงก์ยืนยันเพื่อสร้างโปรไฟล์ หากมีบัญชีแล้วให้เข้าสู่ระบบ",
  };
}
export async function signout() {
  const db = await createClient();
  await db.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
export async function saveProfile(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireUser("/profile/edit", false);
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  const skills = z
    .array(skillSchema)
    .max(30)
    .safeParse(
      form
        .getAll("skill_id")
        .map((id) => ({ skill_id: id, skill_level: form.get(`level_${id}`) })),
    );
  if (!parsed.success || !skills.success)
    return {
      error: "ตรวจชื่อ รหัสนักศึกษา 11 หลัก ภาควิชา และระดับ Skill อีกครั้ง",
    };
  const db = await createClient();
  const { error } = await db.rpc("save_profile", {
    profile_data: parsed.data,
    skill_data: skills.data,
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}
export async function saveProject(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireUser("/projects/new");
  const raw = Object.fromEntries(form);
  const deadline =
    typeof raw.deadline === "string" ? `${raw.deadline}:00+07:00` : "";
  const parsed = projectSchema.safeParse({ ...raw, deadline });
  const rowKeys = form.getAll("row_key");
  const positions = z
    .array(positionSchema)
    .min(1)
    .max(20)
    .safeParse(
      rowKeys.map((key) => ({
        project_position_id: form.get(`id_${key}`) || undefined,
        position_id: form.get(`position_${key}`),
        required_count: form.get(`count_${key}`),
        position_status: form.get(`status_${key}`),
        skills: form.getAll(`skills_${key}`),
      })),
    );
  if (!parsed.success || !positions.success)
    return { error: "ตรวจชื่อ คำอธิบาย วันปิดรับ และตำแหน่งที่เปิดรับให้ครบ" };
  if (
    !isMemberLimitValid(
      parsed.data.max_members,
      positions.data.map((p) => p.required_count),
    )
  )
    return { error: "จำนวนที่เปิดรับรวมเจ้าของต้องไม่เกินขนาดทีม" };
  if (
    new Set(positions.data.map((p) => p.position_id)).size !==
    positions.data.length
  )
    return { error: "แต่ละตำแหน่งเพิ่มได้ครั้งเดียวต่อโปรเจกต์" };
  const id = form.get("project_id");
  if (id && !z.uuid().safeParse(id).success)
    return { error: "โปรเจกต์ไม่ถูกต้อง" };
  const db = await createClient();
  const args = { project_data: parsed.data, position_data: positions.data };
  const { data, error } = id
    ? await db.rpc("save_project", { ...args, target_project_id: String(id) })
    : await db.rpc("create_project", args);
  if (error) return { error: errorText(error) };
  revalidatePath("/projects");
  revalidatePath(`/projects/${data}`);
  redirect(`/projects/${data}?saved=1`);
}
export async function applyForPosition(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const { user } = await requireUser("/projects");
  const parsed = applicationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "เขียนข้อความแนะนำตัวไม่เกิน 2,000 ตัวอักษร" };
  const db = await createClient();
  const { error } = await db
    .from("applications")
    .insert({ ...parsed.data, user_id: user.id });
  if (error) return { error: errorText(error) };
  revalidatePath("/", "layout");
  redirect("/applications?submitted=1");
}
export async function decideApplication(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireUser();
  const id = z.uuid().safeParse(form.get("application_id"));
  const decision = z
    .enum(["ACCEPTED", "REJECTED"])
    .safeParse(form.get("decision"));
  if (!id.success || !decision.success) return { error: "ใบสมัครไม่ถูกต้อง" };
  const db = await createClient();
  const { error } = await db.rpc("decide_application", {
    target_application_id: id.data,
    decision: decision.data,
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/", "layout");
  return {
    success:
      decision.data === "ACCEPTED"
        ? "รับผู้สมัครเข้าทีมแล้ว"
        : "ปฏิเสธใบสมัครแล้ว",
  };
}
export async function cancelApplication(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireUser("/applications");
  const id = z.uuid().safeParse(form.get("application_id"));
  if (!id.success) return { error: "ใบสมัครไม่ถูกต้อง" };
  const db = await createClient();
  const { error } = await db.rpc("cancel_application", {
    target_application_id: id.data,
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/", "layout");
  return { success: "ยกเลิกใบสมัครแล้ว" };
}
