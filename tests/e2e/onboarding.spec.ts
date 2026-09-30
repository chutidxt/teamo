import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database";
const env = Object.fromEntries(
  readFileSync(".env.e2e.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
if (env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:47321")
  throw new Error("Use isolated demo only");
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const owner = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = "TeamoDemo!2026";
const admin = createClient<Database>(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_TEST_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
let cancelProjectId = "";
test.afterAll(async () => {
  if (!cancelProjectId) return;
  const positions = await admin
    .from("project_positions")
    .select("project_position_id")
    .eq("project_id", cancelProjectId);
  if (positions.error) throw positions.error;
  const cleared = await admin
    .from("applications")
    .delete()
    .in(
      "project_position_id",
      positions.data.map((p) => p.project_position_id),
    );
  if (cleared.error) throw cleared.error;
  const removed = await admin
    .from("projects")
    .delete()
    .eq("project_id", cancelProjectId);
  if (removed.error) throw removed.error;
});

test("signup verifies local email, creates profile and signs out", async ({
  page,
}) => {
  const suffix = randomUUID().slice(0, 8);
  const email = `demo.verify.${suffix}@mail.kmutt.ac.th`;
  await page.goto("/signup");
  await page.getByLabel("อีเมลมหาวิทยาลัย", { exact: true }).fill(email);
  await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
  await page.getByRole("button", { name: "สร้างบัญชี", exact: true }).click();
  await expect(page.getByText(/ตรวจกล่องอีเมลมหาวิทยาลัย/)).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
  type Message = { ID: string; To: { Address: string }[] };
  let id = "";
  await expect
    .poll(async () => {
      const messages = (await (
        await fetch("http://127.0.0.1:47324/api/v1/messages")
      ).json()) as { messages: Message[] };
      id =
        messages.messages.find((message) =>
          message.To.some((recipient) => recipient.Address === email),
        )?.ID ?? "";
      return Boolean(id);
    })
    .toBe(true);
  const mail = (await (
    await fetch(`http://127.0.0.1:47324/api/v1/message/${id}`)
  ).json()) as { HTML: string };
  const link = [...mail.HTML.matchAll(/href="([^"]+)"/g)]
    .map((m) => m[1].replaceAll("&amp;", "&"))
    .find((url) => url.startsWith("http://127.0.0.1:47321/auth/v1/verify"));
  if (!link)
    throw new Error(
      "Local confirmation email is missing its verification link",
    );
  await page.goto(link);
  await expect(page).toHaveURL(/\/profile\/edit$/);
  await page.getByLabel("ชื่อ", { exact: true }).fill("ผู้ใช้สมมติ");
  await page.getByLabel("นามสกุล", { exact: true }).fill(suffix);
  await page
    .getByLabel("รหัสนักศึกษา", { exact: true })
    .fill(`99${String(parseInt(suffix, 16) % 1000000000).padStart(9, "0")}`);
  await page
    .getByLabel("ภาควิชา / คณะ", { exact: true })
    .selectOption("10000000-0000-4000-8000-000000000001");
  await page
    .getByRole("button", { name: "บันทึกโปรไฟล์", exact: true })
    .click();
  await expect(
    page.getByText("บันทึกโปรไฟล์แล้ว", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ออกจากระบบ", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }),
  ).toBeVisible();
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("applicant cancels a pending application through the UI", async ({
  page,
}) => {
  const auth = await owner.auth.signInWithPassword({
    email: "demo.teamo.owner@mail.kmutt.ac.th",
    password,
  });
  if (auth.error) throw auth.error;
  const type = await owner
    .from("project_types")
    .select("*")
    .eq("type_name", "GENERAL")
    .single();
  const role = await owner
    .from("positions")
    .select("*")
    .eq("position_name", "Backend Developer")
    .single();
  if (type.error || role.error) throw type.error ?? role.error;
  const title = `Cancel demo ${randomUUID().slice(0, 8)}`;
  const project = await owner.rpc("create_project", {
    project_data: {
      title,
      description: "Fictional project for cancellation test",
      project_type_id: type.data.project_type_id,
      max_members: 2,
      deadline: "2099-01-01T00:00:00Z",
      project_status: "OPEN",
    },
    position_data: [
      {
        position_id: role.data.position_id,
        required_count: 1,
        position_status: "OPEN",
        skills: [],
      },
    ],
  });
  if (project.error) throw project.error;
  cancelProjectId = project.data;
  await page.goto("/login");
  await page
    .getByLabel("อีเมลมหาวิทยาลัย", { exact: true })
    .fill("demo.teamo.other@mail.kmutt.ac.th");
  await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
  await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto(`/projects/${project.data}`);
  await page
    .getByLabel("แนะนำตัวให้ทีมรู้จัก", { exact: true })
    .fill("ข้อมูลสมมติสำหรับทดสอบยกเลิกใบสมัคร");
  await page
    .getByRole("button", { name: "ส่งใบสมัครตำแหน่งนี้", exact: true })
    .click();
  const article = page.locator("article").filter({ hasText: title });
  await article
    .getByRole("button", { name: "ยกเลิกใบสมัคร", exact: true })
    .click();
  await expect(article.getByText("ยกเลิกแล้ว", { exact: true })).toBeVisible();
  await page.goto(`/projects/${project.data}/team`);
  await expect(
    page.getByRole("heading", { name: "ไม่พบหน้านี้", exact: true }),
  ).toBeVisible();
});
