insert into public.project_types (type_name)
values ('GENERAL'), ('COMPETITION')
on conflict do nothing;

insert into public.positions (position_name)
values
  ('Frontend Developer'),
  ('Backend Developer'),
  ('Full-stack Developer'),
  ('UI/UX Designer'),
  ('Database Developer')
on conflict do nothing;

insert into public.skills (skill_name)
values
  ('React'),
  ('TypeScript'),
  ('JavaScript'),
  ('Node.js'),
  ('PostgreSQL'),
  ('Python'),
  ('Figma'),
  ('UX Research')
on conflict do nothing;

-- Departments are intentionally not seeded until the team confirms the official
-- KMUTT department/faculty list. Track the decision in docs/open-decisions.md.
