create function public.require_profile()
returns uuid
language plpgsql stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception using message = 'UNAUTHENTICATED';
  end if;
  if not exists (select 1 from public.users where user_id = v_uid) then
    raise exception using message = 'PROFILE_REQUIRED';
  end if;
  return v_uid;
end;
$$;

create function public.create_project(
  p_title             text,
  p_project_type_id   uuid,
  p_max_members       integer,
  p_owner_position_id uuid,
  p_positions         jsonb   default '[]'::jsonb,
  p_description       text    default null,
  p_deadline          date    default null,
  p_image_url         text    default null,
  p_event_name        text    default null,
  p_event_description text    default null,
  p_organizer         text    default null,
  p_event_date        date    default null,
  p_event_location    text    default null,
  p_prize             text    default null,
  p_event_url         text    default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid                 uuid := public.require_profile();
  v_project_id          uuid;
  v_owner_pp_id         uuid;
  v_pp_id               uuid;
  v_item                jsonb;
begin
  if p_owner_position_id is null then
    raise exception using message = 'VALIDATION_ERROR', detail = 'owner position is required';
  end if;
  if jsonb_typeof(coalesce(p_positions, '[]'::jsonb)) <> 'array' then
    raise exception using message = 'VALIDATION_ERROR', detail = 'p_positions must be an array';
  end if;
  if p_deadline is not null and p_deadline < public.bangkok_today() then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline is in the past';
  end if;

  insert into public.projects (
    title, description, project_type_id, max_members, deadline, image_url,
    event_name, event_description, organizer, event_date, event_location,
    prize, event_url, created_by, project_status
  ) values (
    p_title, p_description, p_project_type_id, p_max_members, p_deadline, p_image_url,
    p_event_name, p_event_description, p_organizer, p_event_date, p_event_location,
    p_prize, p_event_url, v_uid, 'OPEN'
  )
  returning project_id into v_project_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_positions, '[]'::jsonb))
  loop
    insert into public.project_positions (project_id, position_id, required_count)
    values (
      v_project_id,
      (v_item ->> 'position_id')::uuid,
      coalesce((v_item ->> 'required_count')::integer, 1)
    )
    returning project_position_id into v_pp_id;

    insert into public.project_position_skills (project_position_id, skill_id)
    select v_pp_id, s::uuid
    from jsonb_array_elements_text(coalesce(v_item -> 'skill_ids', '[]'::jsonb)) as s;

    if (v_item ->> 'position_id')::uuid = p_owner_position_id then
      v_owner_pp_id := v_pp_id;
    end if;
  end loop;

  if v_owner_pp_id is null then
    insert into public.project_positions (project_id, position_id, required_count)
    values (v_project_id, p_owner_position_id, 1)
    returning project_position_id into v_owner_pp_id;
  end if;

  insert into public.applications (
    user_id, project_id, project_position_id, application_status, accepted_at
  ) values (
    v_uid, v_project_id, v_owner_pp_id, 'ACCEPTED', now()
  );

  return v_project_id;
end;
$$;

create function public.submit_application(
  p_project_position_id uuid,
  p_message             text default null
)
returns public.applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_profile();
  v_pp  record;
  v_app public.applications;
begin
  select pp.project_position_id, pp.project_id, pp.position_status,
         p.project_status, p.deadline
  into v_pp
  from public.project_positions pp
  join public.projects p on p.project_id = pp.project_id
  where pp.project_position_id = p_project_position_id;

  if not found then
    raise exception using message = 'NOT_FOUND';
  end if;
  if v_pp.project_status <> 'OPEN' then
    raise exception using message = 'PROJECT_NOT_OPEN';
  end if;
  if public.is_past_deadline(v_pp.deadline) then
    raise exception using message = 'DEADLINE_PASSED';
  end if;
  if v_pp.position_status = 'FILLED' then
    raise exception using message = 'POSITION_FULL';
  end if;
  if v_pp.position_status <> 'OPEN' then
    raise exception using message = 'POSITION_NOT_OPEN';
  end if;

  if exists (
    select 1 from public.applications
    where user_id = v_uid
      and project_position_id = p_project_position_id
      and application_status = 'REJECTED'
  ) then
    raise exception using message = 'PREVIOUSLY_REJECTED';
  end if;

  if exists (
    select 1 from public.applications
    where user_id = v_uid
      and project_id = v_pp.project_id
      and application_status in ('PENDING', 'ACCEPTED')
  ) then
    raise exception using message = 'ACTIVE_APPLICATION_EXISTS';
  end if;

  begin
    insert into public.applications (user_id, project_id, project_position_id, message)
    values (v_uid, v_pp.project_id, p_project_position_id, nullif(btrim(p_message), ''))
    returning * into v_app;
  exception when unique_violation then
    raise exception using message = 'ACTIVE_APPLICATION_EXISTS';
  end;

  return v_app;
end;
$$;

create function public.cancel_application(p_application_id uuid)
returns public.applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_app public.applications;
begin
  if v_uid is null then
    raise exception using message = 'UNAUTHENTICATED';
  end if;

  select * into v_app
  from public.applications
  where application_id = p_application_id and user_id = v_uid
  for update;

  if not found then
    raise exception using message = 'NOT_FOUND';
  end if;
  if v_app.application_status <> 'PENDING' then
    raise exception using message = 'APPLICATION_NOT_PENDING';
  end if;

  update public.applications
  set application_status = 'CANCELLED'
  where application_id = p_application_id
  returning * into v_app;

  return v_app;
end;
$$;

create function public.decide_application(
  p_application_id     uuid,
  p_decision           text,
  p_rejection_feedback text default null
)
returns public.applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_app    public.applications;
  v_owner  uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception using message = 'UNAUTHENTICATED';
  end if;
  if p_decision not in ('ACCEPTED', 'REJECTED') then
    raise exception using message = 'VALIDATION_ERROR', detail = 'decision must be ACCEPTED or REJECTED';
  end if;

  select a.* into v_app
  from public.applications a
  where a.application_id = p_application_id
  for update;

  if not found then
    raise exception using message = 'NOT_FOUND';
  end if;

  select created_by, project_status into v_owner, v_status
  from public.projects where project_id = v_app.project_id;

  if v_owner <> v_uid then
    raise exception using message = 'NOT_FOUND';
  end if;
  if v_app.application_status <> 'PENDING' then
    raise exception using message = 'APPLICATION_NOT_PENDING';
  end if;
  if v_status in ('COMPLETED', 'CANCELLED') then
    raise exception using message = 'PROJECT_NOT_OPEN';
  end if;
  if p_decision = 'REJECTED'
     and (p_rejection_feedback is null or btrim(p_rejection_feedback) = '') then
    raise exception using message = 'VALIDATION_ERROR', detail = 'rejection feedback is required';
  end if;

  update public.applications
  set application_status = p_decision,
      accepted_at        = case when p_decision = 'ACCEPTED' then now() end,
      rejection_feedback = case when p_decision = 'REJECTED' then btrim(p_rejection_feedback) end
  where application_id = p_application_id
  returning * into v_app;

  return v_app;
end;
$$;

revoke execute on function
  public.require_profile(),
  public.create_project(text, uuid, integer, uuid, jsonb, text, date, text,
                        text, text, text, date, text, text, text),
  public.submit_application(uuid, text),
  public.cancel_application(uuid),
  public.decide_application(uuid, text, text)
from public, anon;

grant execute on function
  public.create_project(text, uuid, integer, uuid, jsonb, text, date, text,
                        text, text, text, date, text, text, text),
  public.submit_application(uuid, text),
  public.cancel_application(uuid),
  public.decide_application(uuid, text, text)
to authenticated;
