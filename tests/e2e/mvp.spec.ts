import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import type { Database } from "../../src/types/database";

const env = Object.fromEntries(
  readFileSync(".env.e2e.local", "utf8")
    .split(/\r?\n/)
    .filter((v) => v.includes("="))
    .map((v) => {
      const i = v.indexOf("=");
      return [v.slice(0, i), v.slice(i + 1)];
    }),
);
if (env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:47321")
  throw new Error("E2E must use the disposable local demo database.");
const admin = createClient<Database>(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_TEST_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const password = "TeamoDemo!2026";
const owner = "demo.teamo.owner@mail.kmutt.ac.th";
const applicant = "demo.teamo.applicant@mail.kmutt.ac.th";
const other = "demo.teamo.other@mail.kmutt.ac.th";
const title = `Campus garden ${randomUUID().slice(0, 8)}`;
let projectId = "";
let positionId = "";

test.afterAll(async () => {
  if (!projectId) return;
  const positions = await admin
    .from("project_positions")
    .select("project_position_id")
    .eq("project_id", projectId);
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
    .eq("project_id", projectId);
  if (removed.error) throw removed.error;
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("อีเมลมหาวิทยาลัย", { exact: true }).fill(email);
  await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
  await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
}
async function client(email: string) {
  const db = createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return db;
}
test.describe.serial("Teamo complete MVP", () => {
  test("owner creates a project with positions; applicant finds and applies", async ({
    browser,
  }) => {
    const ownerContext = await browser.newContext();
    const page = await ownerContext.newPage();
    await login(page, owner);
    await page.goto("/projects/new");
    await page.getByLabel("ชื่อโปรเจกต์", { exact: true }).fill(title);
    await page
      .getByLabel("อยากทำอะไร และกำลังหาใคร", { exact: true })
      .fill(
        "โปรเจกต์สมมติสำหรับทดสอบการหาเพื่อนร่วมทีม ไม่ใช่ข้อมูลนักศึกษาจริง",
      );
    await page
      .getByLabel("ขนาดทีมสูงสุด (รวมเจ้าของ)", { exact: true })
      .fill("2");
    await page
      .getByLabel("ปิดรับสมัคร", { exact: true })
      .fill("2099-01-01T12:00");
    await page
      .getByLabel("ชื่อตำแหน่ง", { exact: true })
      .selectOption({ label: "Frontend Developer" });
    await page.getByText("TypeScript", { exact: true }).click();
    await page
      .getByRole("button", { name: "สร้างโปรเจกต์", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    projectId = page.url().match(/projects\/([\w-]+)/)![1];
    const positions = await admin
      .from("project_positions")
      .select("*")
      .eq("project_id", projectId);
    if (positions.error) throw positions.error;
    positionId = positions.data[0].project_position_id;
    await page.screenshot({
      path: "work/screenshots/project-desktop.png",
      fullPage: true,
    });
    const applicantContext = await browser.newContext();
    const ap = await applicantContext.newPage();
    await login(ap, applicant);
    await ap.getByLabel("ค้นหาโปรเจกต์", { exact: true }).fill(title);
    await ap
      .getByLabel("ตำแหน่ง", { exact: true })
      .selectOption({ label: "Frontend Developer" });
    await ap.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await ap
      .getByRole("heading", { name: title, exact: true })
      .getByRole("link")
      .click();
    await ap
      .getByLabel("แนะนำตัวให้ทีมรู้จัก", { exact: true })
      .fill("อยากช่วยเขียนหน้าเว็บและเรียนรู้การทำงานกับทีม");
    await ap
      .getByRole("button", { name: "ส่งใบสมัครตำแหน่งนี้", exact: true })
      .click();
    await expect(ap).toHaveURL(/\/applications\?submitted=1$/);
    await expect(
      ap
        .locator("article")
        .filter({ hasText: title })
        .getByText("รอพิจารณา", { exact: true }),
    ).toBeVisible();
    await ap.setViewportSize({ width: 375, height: 812 });
    await ap.screenshot({
      path: "work/screenshots/applications-mobile.png",
      fullPage: true,
    });
    await ownerContext.close();
    await applicantContext.close();
  });
  test("concurrent owner decisions never overbook and only accepted users see team", async ({
    browser,
  }) => {
    const ownerDb = await client(owner);
    const otherDb = await client(other);
    const applicantDb = await client(applicant);
    const { error: applyError } = await otherDb.from("applications").insert({
      user_id: (await otherDb.auth.getUser()).data.user!.id,
      project_position_id: positionId,
      message: "Another fictional applicant",
    });
    expect(applyError).toBeNull();
    const { data: apps, error } = await ownerDb
      .from("applications")
      .select("*")
      .eq("project_position_id", positionId);
    if (error) throw error;
    expect(apps).toHaveLength(2);
    const outsiderAttempt = await otherDb.rpc("decide_application", {
      target_application_id: apps[0].application_id,
      decision: "ACCEPTED",
    });
    expect(outsiderAttempt.error).not.toBeNull();
    const decisions = await Promise.all(
      apps.map((a) =>
        ownerDb.rpc("decide_application", {
          target_application_id: a.application_id,
          decision: "ACCEPTED",
        }),
      ),
    );
    expect(decisions.filter((r) => !r.error)).toHaveLength(1);
    expect(decisions.filter((r) => r.error)).toHaveLength(1);
    const final = await ownerDb
      .from("applications")
      .select("*")
      .eq("project_position_id", positionId);
    if (final.error) throw final.error;
    const accepted = final.data.find(
      (a) => a.application_status === "ACCEPTED",
    )!;
    const winner =
      accepted.user_id === (await applicantDb.auth.getUser()).data.user!.id
        ? applicantDb
        : otherDb;
    const loser = winner === applicantDb ? otherDb : applicantDb;
    expect(
      (await winner.rpc("team_members", { target_project_id: projectId })).data,
    ).toHaveLength(2);
    expect(
      (await loser.rpc("team_members", { target_project_id: projectId })).error,
    ).not.toBeNull();
    const remaining = final.data.find(
      (a) => a.application_status === "PENDING",
    )!;
    const page = await browser.newPage();
    await login(page, owner);
    await page.goto(`/projects/${projectId}/applicants`);
    await expect(
      page.locator("article").getByText("ได้รับเลือก", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "ปฏิเสธใบสมัคร", exact: true })
      .click();
    await expect(
      page.locator("article").getByText("ไม่ได้รับเลือก", { exact: true }),
    ).toBeVisible();
    expect(
      (
        await admin
          .from("applications")
          .select("application_status")
          .eq("application_id", remaining.application_id)
          .single()
      ).data?.application_status,
    ).toBe("REJECTED");
    await page.screenshot({
      path: "work/screenshots/applicant-board-desktop.png",
      fullPage: true,
    });
    await page.close();
  });
  test("profile edit and project edit persist; non-owner edits are denied", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, owner);
    await page.goto("/profile/edit");
    await page
      .getByLabel("เกี่ยวกับคุณ", { exact: true })
      .fill("โปรไฟล์สมมติที่แก้ไขผ่านหน้าเว็บ เพื่อทดสอบการบันทึก");
    await page
      .getByRole("button", { name: "บันทึกโปรไฟล์", exact: true })
      .click();
    await expect(
      page.getByText("บันทึกโปรไฟล์แล้ว", { exact: true }),
    ).toBeVisible();
    await page.goto(`/projects/${projectId}/edit`);
    await page
      .getByLabel("ชื่อโปรเจกต์", { exact: true })
      .fill(`${title} updated`);
    await page
      .getByRole("button", { name: "บันทึกการเปลี่ยนแปลง", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: `${title} updated`, exact: true }),
    ).toBeVisible();
    const outsider = await browser.newPage();
    await login(outsider, other);
    await outsider.goto(`/projects/${projectId}/edit`);
    await expect(
      outsider.getByRole("heading", { name: "ไม่พบหน้านี้", exact: true }),
    ).toBeVisible();
    await outsider.close();
    await context.close();
  });
});
test("public screens stay usable at mobile, tablet and desktop widths", async ({
  page,
}) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /ไอเดียดี/ })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `work/screenshots/home-${width}.png`,
      fullPage: true,
    });
  }
  await page.goto("/signup");
  await page
    .getByLabel("อีเมลมหาวิทยาลัย", { exact: true })
    .fill("not-a-student@example.com");
  await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
  await page.getByRole("button", { name: "สร้างบัญชี", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "ใช้อีเมล" }),
  ).toBeVisible();
});
