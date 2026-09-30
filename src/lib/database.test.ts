import { readFile } from "node:fs/promises";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";

const owner = "20000000-0000-4000-8000-000000000001";
const applicant = "20000000-0000-4000-8000-000000000002";
const other = "20000000-0000-4000-8000-000000000003";
const outsider = "20000000-0000-4000-8000-000000000004";
const department = "10000000-0000-4000-8000-000000000001";
let db: PGlite;
let type: string;
let role: string;
let secondRole: string;
let skill: string;

async function actor<T>(
  id: string | null,
  run: (tx: Transaction) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${id ? "authenticated" : "anon"}`);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(
        id ? { sub: id, email: `${id.slice(-1)}@mail.kmutt.ac.th` } : {},
      ),
    ]);
    return run(tx);
  });
}
async function newProject(capacity = 1) {
  return actor(owner, async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      "select public.save_project(null,$1,$2) as id",
      [
        {
          title: "Test project",
          description: "A test project description",
          project_type_id: type,
          max_members: 4,
          deadline: "2099-01-01T00:00:00Z",
          project_status: "OPEN",
        },
        [
          {
            position_id: role,
            required_count: capacity,
            position_status: "OPEN",
            skills: [skill],
          },
        ],
      ],
    );
    const result = await tx.query<{ id: string }>(
      "select project_position_id as id from public.project_positions where project_id=$1",
      [rows[0].id],
    );
    return { project: rows[0].id, position: result.rows[0].id };
  });
}
async function apply(id: string, position: string) {
  return actor(id, async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      "insert into public.applications(user_id,project_position_id,message) values($1,$2,'I would like to join this position') returning application_id as id",
      [id, position],
    );
    return rows[0].id;
  });
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to anon,authenticated; grant execute on all functions in schema auth to anon,authenticated;`);
  for (const file of [
    "202609230001_initial_schema.sql",
    "202610010001_mvp_workflows.sql",
    "202610010002_create_project_contract.sql",
  ]) {
    const sql = await readFile(
      new URL(`../../supabase/migrations/${file}`, import.meta.url),
      "utf8",
    );
    // PGlite has built-in gen_random_uuid; pgcrypto extension installation is Supabase-specific.
    await db.exec(
      sql.replace('create extension if not exists "pgcrypto";', ""),
    );
  }
  await db.exec(
    "grant usage on schema public to anon,authenticated; grant select,insert,update,delete on all tables in schema public to anon,authenticated;",
  );
  await db.exec(
    await readFile(new URL("../../supabase/seed.sql", import.meta.url), "utf8"),
  );
  await db.exec(
    await readFile(
      new URL("../../supabase/fixtures/demo-departments.sql", import.meta.url),
      "utf8",
    ),
  );
  for (const [i, id] of [owner, applicant, other, outsider].entries()) {
    await db.query("insert into auth.users values($1,$2,now())", [
      id,
      `${i + 1}@mail.kmutt.ac.th`,
    ]);
    await actor(id, (tx) =>
      tx.query("select public.save_profile($1,$2)", [
        {
          first_name: `Demo ${i + 1}`,
          last_name: "Test",
          student_id: `9999999990${i + 1}`,
          department_id: department,
          bio: "Fictional profile",
          contact_info: "Demo only",
        },
        [],
      ]),
    );
  }
  type = (
    await db.query<{ id: string }>(
      "select project_type_id as id from public.project_types limit 1",
    )
  ).rows[0].id;
  const roles = (
    await db.query<{ id: string }>(
      "select position_id as id from public.positions order by position_name limit 2",
    )
  ).rows;
  role = roles[0].id;
  secondRole = roles[1].id;
  skill = (
    await db.query<{ id: string }>(
      "select skill_id as id from public.skills limit 1",
    )
  ).rows[0].id;
}, 30000);
afterAll(async () => {
  await db?.close();
});
beforeEach(async () => {
  await db.exec(
    "truncate public.applications,public.project_positions,public.project_position_skills,public.projects cascade",
  );
});

describe("PostgreSQL migrations and RLS", () => {
  it("rejects spoofed email and rolls back profile updates when a skill is invalid", async () => {
    await expect(
      actor(owner, (tx) =>
        tx.query(
          "update public.users set email='spoof@example.com' where user_id=$1",
          [owner],
        ),
      ),
    ).rejects.toThrow("Email must match");
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.save_profile($1,$2)", [
          {
            first_name: "Should roll back",
            last_name: "Test",
            student_id: "99999999901",
            department_id: department,
            bio: "",
            contact_info: "",
          },
          [
            {
              skill_id: "90000000-0000-4000-8000-000000000001",
              skill_level: "BEGINNER",
            },
          ],
        ]),
      ),
    ).rejects.toThrow();
    expect(
      (
        await db.query<{ first_name: string }>(
          "select first_name from public.users where user_id=$1",
          [owner],
        )
      ).rows[0].first_name,
    ).toBe("Demo 1");
  });
  it("requires email confirmation and a university domain even on direct profile inserts", async () => {
    const unverified = "20000000-0000-4000-8000-000000000005";
    const external = "20000000-0000-4000-8000-000000000006";
    await db.query(
      "insert into auth.users values($1,'5@mail.kmutt.ac.th',null),($2,'6@example.com',now())",
      [unverified, external],
    );
    const sql =
      "insert into public.users(user_id,email,student_id,first_name,last_name,department_id) values($1,$2,$3,'Demo','Test',$4)";
    await expect(
      actor(unverified, (tx) =>
        tx.query(sql, [
          unverified,
          "5@mail.kmutt.ac.th",
          "99999999905",
          department,
        ]),
      ),
    ).rejects.toThrow("Confirm your university email");
    await expect(
      actor(external, (tx) =>
        tx.query(sql, [external, "6@example.com", "99999999906", department]),
      ),
    ).rejects.toThrow("A KMUTT email is required");
  });
  it("preserves exactly ten public tables and enables RLS on every table", async () => {
    const { rows } = await db.query<{ relrowsecurity: boolean }>(
      "select relrowsecurity from pg_class join pg_namespace n on n.oid=relnamespace where n.nspname='public' and relkind='r'",
    );
    expect(rows).toHaveLength(10);
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });
  it("creates project, positions and preferred skills atomically", async () => {
    const p = await newProject();
    expect(
      (
        await db.query(
          "select * from public.project_position_skills where project_position_id=$1",
          [p.position],
        )
      ).rows,
    ).toHaveLength(1);
    expect(
      (await actor(null, (tx) => tx.query("select * from public.projects")))
        .rows,
    ).toHaveLength(1);
    expect(
      (await actor(null, (tx) => tx.query("select * from public.users"))).rows,
    ).toHaveLength(0);
  });
  it("rolls back a project that exceeds capacity including its owner", async () => {
    await expect(newProject(4)).rejects.toThrow("exceed max_members");
    expect((await db.query("select * from public.projects")).rows).toHaveLength(
      0,
    );
  });
  it("allows applicants without matching skills but rejects owners and duplicates", async () => {
    const p = await newProject();
    await expect(apply(owner, p.position)).rejects.toThrow();
    await apply(applicant, p.position);
    await expect(apply(applicant, p.position)).rejects.toThrow();
  });
  it("only owner can decide, and full positions cannot accept more people", async () => {
    const p = await newProject();
    const a = await apply(applicant, p.position);
    const b = await apply(other, p.position);
    await expect(
      actor(outsider, (tx) =>
        tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
      ),
    ).rejects.toThrow("Only the project owner");
    await actor(owner, (tx) =>
      tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
    );
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.decide_application($1,'ACCEPTED')", [b]),
      ),
    ).rejects.toThrow("already full");
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.decide_application($1,'REJECTED')", [a]),
      ),
    ).rejects.toThrow("Only pending");
    expect(
      (
        await db.query<{ position_status: string }>(
          "select position_status from public.project_positions where project_position_id=$1",
          [p.position],
        )
      ).rows[0].position_status,
    ).toBe("FULL");
    expect(
      (
        await actor(null, (tx) =>
          tx.query<{ accepted_count: number }>(
            "select * from public.position_counts()",
          ),
        )
      ).rows[0].accepted_count,
    ).toBe(1);
    await expect(apply(outsider, p.position)).rejects.toThrow();
  });
  it("derives members from accepted applications and protects team access", async () => {
    const p = await newProject();
    const a = await apply(applicant, p.position);
    await expect(
      actor(applicant, (tx) =>
        tx.query("select * from public.team_members($1)", [p.project]),
      ),
    ).rejects.toThrow("Only team members");
    await actor(owner, (tx) =>
      tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
    );
    expect(
      (
        await actor(applicant, (tx) =>
          tx.query("select * from public.team_members($1)", [p.project]),
        )
      ).rows,
    ).toHaveLength(2);
    await expect(
      actor(outsider, (tx) =>
        tx.query("select * from public.team_members($1)", [p.project]),
      ),
    ).rejects.toThrow();
  });
  it("supports several pending positions but prevents two memberships in a project", async () => {
    const p = await newProject();
    const second = (
      await actor(owner, (tx) =>
        tx.query<{ id: string }>(
          "insert into public.project_positions(project_id,position_id,required_count) values($1,$2,1) returning project_position_id as id",
          [p.project, secondRole],
        ),
      )
    ).rows[0].id;
    const a = await apply(applicant, p.position);
    const b = await apply(applicant, second);
    await actor(owner, (tx) =>
      tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
    );
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.decide_application($1,'ACCEPTED')", [b]),
      ),
    ).rejects.toThrow("already a member");
    expect(
      (
        await db.query<{ application_status: string }>(
          "select application_status from public.applications where application_id=$1",
          [b],
        )
      ).rows[0].application_status,
    ).toBe("PENDING");
  });
  it("permits only applicants to cancel pending applications", async () => {
    const p = await newProject();
    const a = await apply(applicant, p.position);
    await expect(
      actor(other, (tx) =>
        tx.query("select public.cancel_application($1)", [a]),
      ),
    ).rejects.toThrow();
    await actor(applicant, (tx) =>
      tx.query("select public.cancel_application($1)", [a]),
    );
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
      ),
    ).rejects.toThrow("Only pending");
  });
  it("enforces authorization against direct table writes and applicant privacy", async () => {
    const p = await newProject();
    await apply(applicant, p.position);
    expect(
      (
        await actor(outsider, (tx) =>
          tx.query("select * from public.applications"),
        )
      ).rows,
    ).toHaveLength(0);
    await actor(outsider, (tx) =>
      tx.query(
        "update public.projects set title='Hacked title' where project_id=$1",
        [p.project],
      ),
    );
    expect(
      (
        await db.query<{ title: string }>(
          "select title from public.projects where project_id=$1",
          [p.project],
        )
      ).rows[0].title,
    ).toBe("Test project");
    await expect(
      actor(outsider, (tx) =>
        tx.query(
          "insert into public.project_positions(project_id,position_id,required_count) values($1,$2,1)",
          [p.project, secondRole],
        ),
      ),
    ).rejects.toThrow();
    await expect(
      actor(owner, (tx) =>
        tx.query("update public.projects set owner_id=$1 where project_id=$2", [
          other,
          p.project,
        ]),
      ),
    ).rejects.toThrow("Cannot transfer");
  });
  it("prevents deletion of positions with applications and shrinking accepted capacity", async () => {
    const p = await newProject(2);
    const a = await apply(applicant, p.position);
    const b = await apply(other, p.position);
    expect(
      (
        await actor(owner, (tx) =>
          tx.query(
            "delete from public.project_positions where project_position_id=$1",
            [p.position],
          ),
        )
      ).affectedRows,
    ).toBe(0);
    await expect(
      actor(owner, (tx) =>
        tx.query("select public.save_project($1,$2,$3)", [
          p.project,
          {
            title: "Test project",
            description: "A test project description",
            project_type_id: type,
            max_members: 4,
            deadline: "2099-01-01T00:00:00Z",
            project_status: "OPEN",
          },
          [
            {
              position_id: secondRole,
              required_count: 1,
              position_status: "OPEN",
              skills: [],
            },
          ],
        ]),
      ),
    ).rejects.toThrow("cannot be removed");
    await actor(owner, (tx) =>
      tx.query("select public.decide_application($1,'ACCEPTED')", [a]),
    );
    await actor(owner, (tx) =>
      tx.query("select public.decide_application($1,'ACCEPTED')", [b]),
    );
    await expect(
      actor(owner, (tx) =>
        tx.query(
          "update public.project_positions set required_count=1 where project_position_id=$1",
          [p.position],
        ),
      ),
    ).rejects.toThrow("Invalid position capacity");
    await expect(
      actor(owner, (tx) =>
        tx.query(
          "update public.projects set max_members=2 where project_id=$1",
          [p.project],
        ),
      ),
    ).rejects.toThrow("exceed max_members");
  });
  it("blocks applications after deadline without automatically changing project status", async () => {
    const p = await newProject();
    await db.query(
      "update public.projects set created_at='2020-01-01',deadline='2021-01-01' where project_id=$1",
      [p.project],
    );
    await expect(apply(applicant, p.position)).rejects.toThrow();
    expect(
      (
        await db.query<{ project_status: string }>(
          "select project_status from public.projects where project_id=$1",
          [p.project],
        )
      ).rows[0].project_status,
    ).toBe("OPEN");
  });
});
