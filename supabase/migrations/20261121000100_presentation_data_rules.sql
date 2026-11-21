create or replace view public.project_applicant_counts
with (security_invoker = false) as
select
  a.project_id,
  count(*)::integer as applicant_count
from public.applications a
where a.application_status = 'PENDING'
group by a.project_id;

create or replace function public.has_applied_to_my_project(p_user_id uuid)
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
      and a.application_status in ('PENDING', 'ACCEPTED')
  );
$$;

alter function public.set_my_skills(jsonb) security definer;

revoke insert, update, delete on public.user_skills from authenticated;

create function public.tg_require_full_team_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_project uuid := case when tg_op = 'DELETE' then old.project_id else new.project_id end;
  v_max     integer;
  v_sum     integer;
begin
  select max_members into v_max
  from public.projects
  where project_id = v_project and project_status in ('OPEN', 'CLOSED');
  if not found then
    return null;
  end if;

  select coalesce(sum(required_count), 0) into v_sum
  from public.project_positions
  where project_id = v_project;

  if v_sum <> v_max then
    raise exception using message = 'VALIDATION_ERROR', detail = 'the openings of all positions must add up to max_members';
  end if;
  return null;
end;
$$;

revoke all on function public.tg_require_full_team_plan() from public, anon, authenticated;

create constraint trigger require_full_team_plan
  after insert or update of max_members on public.projects
  deferrable initially deferred
  for each row execute function public.tg_require_full_team_plan();

create constraint trigger require_full_team_plan
  after insert or update of required_count or delete on public.project_positions
  deferrable initially deferred
  for each row execute function public.tg_require_full_team_plan();
