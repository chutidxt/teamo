import { z } from "zod";
import { PROJECT_STATUSES, POSITION_STATUSES } from "./project-rules";

const browseFilterSchema = z.object({
  q: z.string().trim().max(120).optional().catch(undefined),
  type: z.uuid().optional().catch(undefined),
  role: z.uuid().optional().catch(undefined),
  skill: z.uuid().optional().catch(undefined),
  status: z.enum(PROJECT_STATUSES).optional().catch(undefined),
  deadline: z.iso.date().optional().catch(undefined),
  page: z.string().regex(/^\d+$/).optional().catch(undefined),
});
export function parseBrowseFilters(value: unknown) {
  return browseFilterSchema.parse(value);
}

export const emailSchema = z
  .email()
  .trim()
  .toLowerCase()
  .refine(
    (email) => /@(mail\.)?kmutt\.ac\.th$/.test(email),
    "ใช้อีเมล @kmutt.ac.th หรือ @mail.kmutt.ac.th",
  );
export const passwordSchema = z
  .string()
  .min(10, "รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร")
  .max(128);
export const profileSchema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  student_id: z
    .string()
    .regex(/^\d{11}$/, "รหัสนักศึกษาต้องเป็นตัวเลข 11 หลัก"),
  department_id: z.uuid(),
  bio: z.string().trim().max(1000),
  contact_info: z.string().trim().max(500),
});
export const projectSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(10000),
  project_type_id: z.uuid(),
  max_members: z.coerce.number().int().min(2).max(50),
  deadline: z.iso.datetime({ offset: true }),
  project_status: z.enum(PROJECT_STATUSES),
});
export const positionSchema = z.object({
  project_position_id: z.uuid().optional(),
  position_id: z.uuid(),
  required_count: z.coerce.number().int().min(1).max(49),
  position_status: z.enum(POSITION_STATUSES),
  skills: z.array(z.uuid()).max(30),
});
export const skillSchema = z.object({
  skill_id: z.uuid(),
  skill_level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
});
export const applicationSchema = z.object({
  project_position_id: z.uuid(),
  message: z.string().trim().min(1).max(2000),
});
export function safeNext(value: unknown) {
  return typeof value === "string" &&
    /^\/(?!\/)/.test(value) &&
    !/[\\\r\n]/.test(value)
    ? value
    : "/projects";
}
