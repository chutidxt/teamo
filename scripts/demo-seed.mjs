import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const status = spawnSync(
  process.execPath,
  [
    resolve(root, "node_modules/supabase/dist/supabase.js"),
    "status",
    "--workdir",
    resolve(root, "work/demo"),
    "-o",
    "json",
  ],
  { encoding: "utf8" },
);
if (status.status !== 0)
  throw new Error("Start the isolated Supabase demo first.");
const env = JSON.parse(status.stdout);
if (env.API_URL !== "http://127.0.0.1:47321")
  throw new Error("Refusing to seed a non-demo database.");
const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = "TeamoDemo!2026";
const accounts = [
  {
    email: "demo.teamo.owner@mail.kmutt.ac.th",
    first_name: "เมล็ด",
    last_name: "ตัวอย่าง",
    student_id: "99999999001",
  },
  {
    email: "demo.teamo.applicant@mail.kmutt.ac.th",
    first_name: "ใบไม้",
    last_name: "ตัวอย่าง",
    student_id: "99999999002",
  },
  {
    email: "demo.teamo.other@mail.kmutt.ac.th",
    first_name: "ต้นกล้า",
    last_name: "ตัวอย่าง",
    student_id: "99999999003",
  },
];
const { data: existing, error: listError } = await admin.auth.admin.listUsers();
if (listError) throw listError;
const { data: skills, error: skillError } = await admin
  .from("skills")
  .select("*");
if (skillError) throw skillError;
for (const [i, account] of accounts.entries()) {
  let user = existing.users.find((u) => u.email === account.email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
  }
  const { error } = await admin.from("users").upsert({
    user_id: user.id,
    email: account.email,
    first_name: account.first_name,
    last_name: account.last_name,
    student_id: account.student_id,
    department_id: "10000000-0000-4000-8000-000000000001",
    bio: "ข้อมูลสมมติสำหรับแสดงตัวอย่าง Teamo ไม่มีข้อมูลนักศึกษาจริง",
    contact_info: "ช่องทางสมมติสำหรับ Demo",
  });
  if (error) throw error;
  const { error: skillWriteError } = await admin.from("user_skills").upsert({
    user_id: user.id,
    skill_id: skills[i % skills.length].skill_id,
    skill_level: "INTERMEDIATE",
  });
  if (skillWriteError) throw skillWriteError;
}
const ownerClient = createClient(env.API_URL, env.PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { error: loginError } = await ownerClient.auth.signInWithPassword({
  email: accounts[0].email,
  password,
});
if (loginError) throw loginError;
const { data: refs, error: roleError } = await admin
  .from("positions")
  .select("*");
const { data: types, error: typeError } = await admin
  .from("project_types")
  .select("*");
if (roleError || typeError) throw roleError ?? typeError;
for (const sample of [
  {
    title: "KMUTT Campus Companion (Demo)",
    description:
      "ตัวอย่างโปรเจกต์: สร้างเว็บที่ช่วยให้ชีวิตในมหาวิทยาลัยง่ายขึ้น ตั้งแต่ค้นหาพื้นที่อ่านหนังสือ ไปจนถึงรวบรวมกิจกรรมของนักศึกษา ทีมกำลังหาเพื่อนที่อยากลอง React และออกแบบประสบการณ์ผู้ใช้ ข้อมูลทั้งหมดเป็นข้อมูลสมมติ",
    roles: ["Frontend Developer", "UI/UX Designer"],
    skills: ["React", "TypeScript", "Figma"],
    type: "GENERAL",
  },
  {
    title: "Green Campus Lab (Demo)",
    description:
      "ตัวอย่างโปรเจกต์: ทดลองสร้าง dashboard เล่าเรื่องการใช้พลังงานในมหาวิทยาลัยด้วยชุดข้อมูลสมมติ เรียนรู้การออกแบบฐานข้อมูลและนำเสนอข้อมูลให้เข้าใจง่าย เหมาะกับคนที่อยากทำงานร่วมกันตั้งแต่ไอเดียจนถึงต้นแบบ",
    roles: ["Backend Developer", "Frontend Developer"],
    skills: ["Node.js", "PostgreSQL", "TypeScript"],
    type: "COMPETITION",
  },
  {
    title: "Student Wellness Hub (Demo)",
    description:
      "ตัวอย่างโปรเจกต์: ออกแบบพื้นที่ที่ช่วยให้นักศึกษาหากิจกรรมพักใจและเชื่อมต่อกับเพื่อน เริ่มจาก user research และสร้างต้นแบบเว็บที่ใช้งานง่าย ทุกข้อมูลและช่องทางติดต่อในตัวอย่างเป็นข้อมูลสมมติ",
    roles: ["UI/UX Designer", "Full-stack Developer"],
    skills: ["Figma", "UX Research", "React"],
    type: "GENERAL",
  },
]) {
  const existingProject = await ownerClient
    .from("projects")
    .select("project_id")
    .eq("title", sample.title)
    .limit(1);
  if (existingProject.error) throw existingProject.error;
  if (existingProject.data.length) continue;
  const { error } = await ownerClient.rpc("create_project", {
    project_data: {
      title: sample.title,
      description: sample.description,
      project_type_id: types.find((t) => t.type_name === sample.type)
        .project_type_id,
      max_members: 4,
      deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      project_status: "OPEN",
    },
    position_data: sample.roles.map((name) => ({
      position_id: refs.find((r) => r.position_name === name).position_id,
      required_count: 1,
      position_status: "OPEN",
      skills: skills
        .filter((s) => sample.skills.includes(s.skill_name))
        .map((s) => s.skill_id),
    })),
  });
  if (error) throw error;
}
const publicEnv = `NEXT_PUBLIC_SUPABASE_URL=${env.API_URL}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${env.PUBLISHABLE_KEY}\nNEXT_PUBLIC_POSITION_SKILL_MODE=preferred\n`;
let existingEnv = "";
try {
  existingEnv = await readFile(resolve(root, ".env.local"), "utf8");
} catch {
  /* No existing app environment. */
}
if (existingEnv && !existingEnv.includes("http://127.0.0.1:47321"))
  throw new Error(
    "Existing .env.local is not the demo; preserve it and configure manually.",
  );
await writeFile(resolve(root, ".env.local"), publicEnv);
// Local admin test key stays in an ignored file and never reaches the browser or git.
await writeFile(
  resolve(root, ".env.e2e.local"),
  `${publicEnv}SUPABASE_TEST_SERVICE_ROLE_KEY=${env.SERVICE_ROLE_KEY}\n`,
);
console.log(
  "Isolated demo seeded with three fictional users. App environment configured; no keys printed.",
);
