revoke all on table
  public.departments, public.project_types, public.positions, public.skills,
  public.users, public.user_skills, public.projects, public.project_positions,
  public.project_position_skills, public.applications
from anon, authenticated;

alter table public.departments             enable row level security;
alter table public.project_types           enable row level security;
alter table public.positions               enable row level security;
alter table public.skills                  enable row level security;
alter table public.users                   enable row level security;
alter table public.user_skills             enable row level security;
alter table public.projects                enable row level security;
alter table public.project_positions       enable row level security;
alter table public.project_position_skills enable row level security;
alter table public.applications            enable row level security;

create function public.is_project_owner(p_project_id uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects
    where project_id = p_project_id and created_by = auth.uid()
  );
$$;

create function public.is_project_position_owner(p_project_position_id uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_positions pp
    join public.projects p on p.project_id = pp.project_id
    where pp.project_position_id = p_project_position_id
      and p.created_by = auth.uid()
  );
$$;

create function public.has_applied_to_my_project(p_user_id uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications a
    join public.projects p on p.project_id = a.project_id
    where a.user_id = p_user_id
      and p.created_by = auth.uid()
  );
$$;

grant select on public.departments, public.project_types, public.positions, public.skills
  to authenticated;

create policy "logged-in users can read departments"
  on public.departments for select to authenticated using (true);
create policy "logged-in users can read project types"
  on public.project_types for select to authenticated using (true);
create policy "logged-in users can read positions"
  on public.positions for select to authenticated using (true);
create policy "logged-in users can read skills"
  on public.skills for select to authenticated using (true);

grant select on public.users to authenticated;
grant insert (user_id, profile_image_url, first_name, last_name, student_id,
              bio, contact_info, department_id)
  on public.users to authenticated;
grant update (profile_image_url, first_name, last_name, student_id,
              bio, contact_info, department_id)
  on public.users to authenticated;

create policy "users read own profile or applicants to own projects"
  on public.users for select to authenticated
  using (user_id = auth.uid() or public.has_applied_to_my_project(user_id));

create policy "users create own profile"
  on public.users for insert to authenticated
  with check (user_id = auth.uid());

create policy "users update own profile"
  on public.users for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, delete on public.user_skills to authenticated;
grant update (skill_level) on public.user_skills to authenticated;

create policy "logged-in users can read user skills"
  on public.user_skills for select to authenticated using (true);
create policy "users add own skills"
  on public.user_skills for insert to authenticated
  with check (user_id = auth.uid());
create policy "users update own skills"
  on public.user_skills for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "users delete own skills"
  on public.user_skills for delete to authenticated
  using (user_id = auth.uid());

grant select on public.projects to authenticated;
grant update (image_url, title, description, project_type_id,
              event_name, event_description, organizer, event_date,
              event_location, prize, event_url,
              max_members, deadline, project_status)
  on public.projects to authenticated;

create policy "logged-in users can read projects"
  on public.projects for select to authenticated using (true);
create policy "owners update own projects"
  on public.projects for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());

grant select, delete on public.project_positions to authenticated;
grant insert (project_id, position_id, required_count, position_status)
  on public.project_positions to authenticated;
grant update (required_count, position_status)
  on public.project_positions to authenticated;

create policy "logged-in users can read project positions"
  on public.project_positions for select to authenticated using (true);
create policy "owners add positions"
  on public.project_positions for insert to authenticated
  with check (public.is_project_owner(project_id));
create policy "owners update positions"
  on public.project_positions for update to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));
create policy "owners delete positions"
  on public.project_positions for delete to authenticated
  using (public.is_project_owner(project_id));

grant select, insert, delete on public.project_position_skills to authenticated;

create policy "logged-in users can read position skills"
  on public.project_position_skills for select to authenticated using (true);
create policy "owners add position skills"
  on public.project_position_skills for insert to authenticated
  with check (public.is_project_position_owner(project_position_id));
create policy "owners delete position skills"
  on public.project_position_skills for delete to authenticated
  using (public.is_project_position_owner(project_position_id));

grant select on public.applications to authenticated;

create policy "read own applications or applications to own projects"
  on public.applications for select to authenticated
  using (user_id = auth.uid() or public.is_project_owner(project_id));

create view public.public_profiles
with (security_invoker = false) as
select
  u.user_id,
  u.first_name,
  u.last_name,
  u.profile_image_url,
  u.department_id,
  d.department_name,
  d.faculty_name
from public.users u
join public.departments d on d.department_id = u.department_id;

create view public.project_members
with (security_invoker = false) as
select
  a.application_id,
  a.project_id,
  a.project_position_id,
  pp.position_id,
  pos.position_name,
  a.user_id,
  (a.user_id = p.created_by) as is_owner,
  a.accepted_at
from public.applications a
join public.projects p           on p.project_id = a.project_id
join public.project_positions pp on pp.project_position_id = a.project_position_id
join public.positions pos        on pos.position_id = pp.position_id
where a.application_status = 'ACCEPTED';

create view public.position_availability
with (security_invoker = false) as
select
  pp.project_position_id,
  pp.project_id,
  pp.position_id,
  pos.position_name,
  pp.position_status,
  pp.required_count,
  count(a.application_id)::integer                     as accepted_count,
  (pp.required_count - count(a.application_id))::integer as remaining_count
from public.project_positions pp
join public.positions pos on pos.position_id = pp.position_id
left join public.applications a
  on a.project_position_id = pp.project_position_id
 and a.application_status = 'ACCEPTED'
group by pp.project_position_id, pos.position_name;

create view public.project_summaries
with (security_invoker = false) as
select
  p.*,
  pt.type_name,
  public.is_past_deadline(p.deadline) as is_past_deadline
from public.projects p
join public.project_types pt on pt.project_type_id = p.project_type_id;

revoke all on public.public_profiles, public.project_members,
              public.position_availability, public.project_summaries
  from anon, authenticated;
grant select on public.public_profiles, public.project_members,
                public.position_availability, public.project_summaries
  to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.bangkok_today(),
  public.is_past_deadline(date),
  public.is_project_owner(uuid),
  public.is_project_position_owner(uuid),
  public.has_applied_to_my_project(uuid)
to authenticated;
