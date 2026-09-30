import { describe, expect, it } from "vitest";
import {
  emailSchema,
  safeNext,
  applicationSchema,
  profileSchema,
  parseBrowseFilters,
} from "./validation";
describe("untrusted input", () => {
  it("normalizes duplicate query parameters and invalid filters", () => {
    expect(
      parseBrowseFilters({
        q: ["a", "b"],
        type: "bad",
        deadline: "2026-99-99",
        status: "DROP",
        page: "-1",
      }),
    ).toEqual({
      q: undefined,
      type: undefined,
      deadline: undefined,
      status: undefined,
      page: undefined,
    });
  });
  it("allows only exact university email domains", () => {
    expect(emailSchema.safeParse("student@mail.kmutt.ac.th").success).toBe(
      true,
    );
    expect(emailSchema.safeParse("student@kmutt.ac.th").success).toBe(true);
    for (const email of [
      "student@gmail.com",
      "student@evilkmutt.ac.th",
      "student@kmutt.ac.th.evil.com",
    ])
      expect(emailSchema.safeParse(email).success).toBe(false);
  });
  it("prevents external and backslash redirects", () => {
    expect(safeNext("/projects?status=OPEN")).toBe("/projects?status=OPEN");
    for (const next of ["https://evil.com", "//evil.com", "/\\evil.com", null])
      expect(safeNext(next)).toBe("/projects");
  });
  it("rejects empty applications and malformed profile identifiers", () => {
    expect(
      applicationSchema.safeParse({ project_position_id: "bad", message: " " })
        .success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({
        first_name: "A",
        last_name: "B",
        student_id: "123",
        department_id: "bad",
        bio: "",
        contact_info: "",
      }).success,
    ).toBe(false);
  });
});
