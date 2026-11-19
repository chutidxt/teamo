-- Owner-only status changes from the Manage Project page.
-- OPEN/CLOSED mirror the rules of the Edit page; COMPLETED/CANCELLED end the
-- project and reject every pending application in the same transaction.
create function public.set_project_status(p_project_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := public.require_profile();
  v_project public.projects;
begin
  select * into v_project
  from public.projects
  where project_id = p_project_id and created_by = v_uid
  for update;

  if not found then
    raise exception using message = 'NOT_FOUND';
  end if;

  if p_status is null or p_status not in ('OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED') then
    raise exception using message = 'VALIDATION_ERROR', detail = 'unknown status';
  end if;

  if p_status = v_project.project_status then
    return;
  end if;

  if v_project.project_status in ('COMPLETED', 'CANCELLED') then
    raise exception using message = 'PROJECT_FINAL';
  end if;

  if p_status = 'OPEN' then
    if v_project.deadline is not null and v_project.deadline < public.bangkok_today() then
      raise exception using message = 'DEADLINE_PASSED';
    end if;
    if v_project.event_date is not null and v_project.event_date < public.bangkok_today() then
      raise exception using message = 'EVENT_PASSED';
    end if;
    if not exists (
      select 1
      from public.project_positions pp
      where pp.project_id = p_project_id
        and pp.required_count > (
          select count(*) from public.applications a
          where a.project_position_id = pp.project_position_id
            and a.application_status = 'ACCEPTED'
        )
    ) then
      raise exception using message = 'POSITIONS_FULL';
    end if;
  end if;

  if p_status in ('COMPLETED', 'CANCELLED') then
    update public.applications
    set application_status = 'REJECTED',
        rejection_feedback = case p_status
          when 'COMPLETED' then 'This project was completed.'
          else 'This project was cancelled.'
        end
    where project_id = p_project_id
      and application_status = 'PENDING';
  end if;

  update public.projects set project_status = p_status where project_id = p_project_id;
end;
$$;

revoke execute on function public.set_project_status(uuid, text) from public, anon;
grant execute on function public.set_project_status(uuid, text) to authenticated;
