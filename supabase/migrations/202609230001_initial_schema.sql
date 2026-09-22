create extension if not exists "pgcrypto";

create type public.project_status as enum (
  'DRAFT', 'OPEN', 'FULL', 'CLOSED', 'COMPLETED', 'CANCELLED'
);
create type public.position_status as enum ('OPEN', 'FULL', 'CLOSED');
create type public.application_status as enum (
  'PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'
);
create type public.skill_level as enum ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

create table public.departments (
  department_id uuid primary key default gen_random_uuid(),
  department_name text not null,
  faculty_name text not null,
  created_at timestamptz not null default now()
);

create unique index departments_name_faculty_unique
  on public.departments (lower(department_name), lower(faculty_name));

create table public.users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  student_id text not null unique,
  first_name text not null,
  last_name text not null,
  bio text,
  contact_info text,
  department_id uuid not null references public.departments (department_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_types (
  project_type_id uuid primary key default gen_random_uuid(),
  type_name text not null,
  created_at timestamptz not null default now()
);

create unique index project_types_name_unique
  on public.project_types (lower(type_name));

create table public.projects (
  project_id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (user_id),
  project_type_id uuid not null references public.project_types (project_type_id),
  title text not null check (char_length(trim(title)) between 3 and 120),
  description text not null,
  max_members integer not null check (max_members > 1),
  deadline timestamptz not null,
  project_status public.project_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (deadline >= created_at)
);

create table public.positions (
  position_id uuid primary key default gen_random_uuid(),
  position_name text not null,
  created_at timestamptz not null default now()
);

create unique index positions_name_unique on public.positions (lower(position_name));

create table public.project_positions (
  project_position_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (project_id) on delete cascade,
  position_id uuid not null references public.positions (position_id),
  required_count integer not null check (required_count > 0),
  position_status public.position_status not null default 'OPEN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, position_id)
);

create table public.applications (
  application_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (user_id),
  project_position_id uuid not null references public.project_positions (project_position_id),
  message text not null check (char_length(trim(message)) between 1 and 2000),
  application_status public.application_status not null default 'PENDING',
  applied_at timestamptz not null default now(),
  accepted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, project_position_id),
  check (
    (application_status = 'ACCEPTED' and accepted_at is not null)
    or (application_status <> 'ACCEPTED' and accepted_at is null)
  )
);

create table public.skills (
  skill_id uuid primary key default gen_random_uuid(),
  skill_name text not null,
  created_at timestamptz not null default now()
);

create unique index skills_name_unique on public.skills (lower(skill_name));

create table public.user_skills (
  user_id uuid not null references public.users (user_id) on delete cascade,
  skill_id uuid not null references public.skills (skill_id) on delete cascade,
  skill_level public.skill_level not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.project_position_skills (
  project_position_id uuid not null references public.project_positions (project_position_id) on delete cascade,
  skill_id uuid not null references public.skills (skill_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_position_id, skill_id)
);

create index projects_owner_id_idx on public.projects (owner_id);
create index projects_status_deadline_idx on public.projects (project_status, deadline);
create index project_positions_project_id_idx on public.project_positions (project_id);
create index applications_user_id_idx on public.applications (user_id);
create index applications_position_status_idx
  on public.applications (project_position_id, application_status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create trigger project_positions_set_updated_at
before update on public.project_positions
for each row execute function public.set_updated_at();

create trigger applications_set_updated_at
before update on public.applications
for each row execute function public.set_updated_at();

create trigger user_skills_set_updated_at
before update on public.user_skills
for each row execute function public.set_updated_at();

alter table public.departments enable row level security;
alter table public.users enable row level security;
alter table public.project_types enable row level security;
alter table public.projects enable row level security;
alter table public.positions enable row level security;
alter table public.project_positions enable row level security;
alter table public.applications enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.project_position_skills enable row level security;

create policy "Reference data is publicly readable"
on public.departments for select using (true);
create policy "Project types are publicly readable"
on public.project_types for select using (true);
create policy "Positions are publicly readable"
on public.positions for select using (true);
create policy "Skills are publicly readable"
on public.skills for select using (true);
create policy "Projects are publicly readable"
on public.projects for select using (true);
create policy "Project positions are publicly readable"
on public.project_positions for select using (true);
create policy "Project position skills are publicly readable"
on public.project_position_skills for select using (true);

create policy "Authenticated users can read profiles"
on public.users for select to authenticated using (true);
create policy "Users create their own profile"
on public.users for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their own profile"
on public.users for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Authenticated users can read user skills"
on public.user_skills for select to authenticated using (true);
create policy "Users add their own skills"
on public.user_skills for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy "Users update their own skills"
on public.user_skills for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users remove their own skills"
on public.user_skills for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Owners create projects"
on public.projects for insert to authenticated
with check ((select auth.uid()) = owner_id);
create policy "Owners update projects"
on public.projects for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);
create policy "Owners delete projects"
on public.projects for delete to authenticated
using ((select auth.uid()) = owner_id);

create policy "Owners create project positions"
on public.project_positions for insert to authenticated
with check (
  exists (
    select 1 from public.projects p
    where p.project_id = project_positions.project_id
      and p.owner_id = (select auth.uid())
  )
);
create policy "Owners update project positions"
on public.project_positions for update to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.project_id = project_positions.project_id
      and p.owner_id = (select auth.uid())
  )
);
create policy "Owners delete empty project positions"
on public.project_positions for delete to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.project_id = project_positions.project_id
      and p.owner_id = (select auth.uid())
  )
  and not exists (
    select 1 from public.applications a
    where a.project_position_id = project_positions.project_position_id
  )
);

create policy "Owners manage project position skills"
on public.project_position_skills for all to authenticated
using (
  exists (
    select 1
    from public.project_positions pp
    join public.projects p on p.project_id = pp.project_id
    where pp.project_position_id = project_position_skills.project_position_id
      and p.owner_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.project_positions pp
    join public.projects p on p.project_id = pp.project_id
    where pp.project_position_id = project_position_skills.project_position_id
      and p.owner_id = (select auth.uid())
  )
);

create policy "Applicants and owners read relevant applications"
on public.applications for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.project_positions pp
    join public.projects p on p.project_id = pp.project_id
    where pp.project_position_id = applications.project_position_id
      and p.owner_id = (select auth.uid())
  )
);

create policy "Users apply to open positions"
on public.applications for insert to authenticated
with check (
  user_id = (select auth.uid())
  and application_status = 'PENDING'
  and accepted_at is null
  and exists (
    select 1
    from public.project_positions pp
    join public.projects p on p.project_id = pp.project_id
    where pp.project_position_id = applications.project_position_id
      and pp.position_status = 'OPEN'
      and p.project_status = 'OPEN'
      and p.deadline >= now()
      and p.owner_id <> (select auth.uid())
  )
);

create or replace function public.cancel_application(target_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.applications
  set application_status = 'CANCELLED', accepted_at = null
  where application_id = target_application_id
    and user_id = auth.uid()
    and application_status = 'PENDING';

  if not found then
    raise exception 'Application cannot be cancelled';
  end if;
end;
$$;

create or replace function public.decide_application(
  target_application_id uuid,
  decision public.application_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_record record;
  accepted_count integer;
begin
  if decision not in ('ACCEPTED', 'REJECTED') then
    raise exception 'Decision must be ACCEPTED or REJECTED';
  end if;

  select
    a.application_status,
    pp.project_position_id,
    pp.required_count,
    p.owner_id
  into target_record
  from public.applications a
  join public.project_positions pp
    on pp.project_position_id = a.project_position_id
  join public.projects p on p.project_id = pp.project_id
  where a.application_id = target_application_id
  for update of pp;

  if target_record is null or target_record.owner_id <> auth.uid() then
    raise exception 'Only the project owner can decide this application';
  end if;

  if target_record.application_status <> 'PENDING' then
    raise exception 'Only pending applications can be decided';
  end if;

  if decision = 'ACCEPTED' then
    select count(*)
    into accepted_count
    from public.applications
    where project_position_id = target_record.project_position_id
      and application_status = 'ACCEPTED';

    if accepted_count >= target_record.required_count then
      raise exception 'This position is already full';
    end if;
  end if;

  update public.applications
  set
    application_status = decision,
    accepted_at = case when decision = 'ACCEPTED' then now() else null end
  where application_id = target_application_id;

  if decision = 'ACCEPTED' and accepted_count + 1 >= target_record.required_count then
    update public.project_positions
    set position_status = 'FULL'
    where project_position_id = target_record.project_position_id;
  end if;
end;
$$;

revoke all on function public.cancel_application(uuid) from public;
revoke all on function public.decide_application(uuid, public.application_status) from public;
grant execute on function public.cancel_application(uuid) to authenticated;
grant execute on function public.decide_application(uuid, public.application_status) to authenticated;
