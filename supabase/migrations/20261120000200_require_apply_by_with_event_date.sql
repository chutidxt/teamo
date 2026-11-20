create or replace function public.create_project(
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
  if p_event_date is not null and p_deadline is null then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline is required when event_date is set';
  end if;
  if p_event_date is not null and p_deadline is not null and p_deadline > p_event_date then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline must be on or before event_date';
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

create or replace function public.update_project(
  p_project_id        uuid,
  p_title             text,
  p_project_type_id   uuid,
  p_max_members       integer,
  p_positions         jsonb,
  p_project_status    text,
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
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := public.require_profile();
  v_project  public.projects;
  v_owner_pp uuid;
  v_row      record;
  v_item     jsonb;
  v_pp_id    uuid;
begin
  select * into v_project
  from public.projects
  where project_id = p_project_id and created_by = v_uid
  for update;

  if not found then
    raise exception using message = 'NOT_FOUND';
  end if;

  if v_project.project_status in ('COMPLETED', 'CANCELLED') then
    raise exception using message = 'PROJECT_FINAL';
  end if;

  if p_project_status = 'OPEN' and v_project.project_status = 'CLOSED' then
    if p_deadline is not null and p_deadline < public.bangkok_today() then
      raise exception using message = 'DEADLINE_PASSED';
    end if;
    if p_event_date is not null and p_event_date < public.bangkok_today() then
      raise exception using message = 'EVENT_PASSED';
    end if;
  end if;

  if p_positions is null or jsonb_typeof(p_positions) <> 'array' then
    raise exception using message = 'VALIDATION_ERROR', detail = 'p_positions must be an array';
  end if;
  if p_project_status not in ('OPEN', 'CLOSED') and p_project_status is distinct from v_project.project_status then
    raise exception using message = 'VALIDATION_ERROR', detail = 'status can only be OPEN or CLOSED';
  end if;
  if v_project.project_status in ('COMPLETED', 'CANCELLED') and p_project_status <> v_project.project_status then
    raise exception using message = 'VALIDATION_ERROR', detail = 'a finished project cannot be reopened';
  end if;
  if p_deadline is not null
     and p_deadline is distinct from v_project.deadline
     and p_deadline < public.bangkok_today() then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline is in the past';
  end if;
  if p_event_date is not null and p_deadline is null then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline is required when event_date is set';
  end if;
  if p_event_date is not null and p_deadline is not null and p_deadline > p_event_date then
    raise exception using message = 'VALIDATION_ERROR', detail = 'deadline must be on or before event_date';
  end if;

  select a.project_position_id into v_owner_pp
  from public.applications a
  where a.project_id = p_project_id
    and a.user_id = v_uid
    and a.application_status = 'ACCEPTED';

  if v_owner_pp is not null and not exists (
    select 1
    from jsonb_array_elements(p_positions) e
    join public.project_positions pp on pp.position_id = (e ->> 'position_id')::uuid
    where pp.project_position_id = v_owner_pp
  ) then
    raise exception using message = 'VALIDATION_ERROR', detail = 'the owner position must stay on the project';
  end if;

  update public.projects
  set title             = p_title,
      description       = p_description,
      project_type_id   = p_project_type_id,
      image_url         = p_image_url,
      event_name        = p_event_name,
      event_description = p_event_description,
      organizer         = p_organizer,
      event_date        = p_event_date,
      event_location    = p_event_location,
      prize             = p_prize,
      event_url         = p_event_url,
      deadline          = p_deadline,
      project_status    = p_project_status,
      max_members       = greatest(v_project.max_members, p_max_members)
  where project_id = p_project_id;

  for v_row in
    select pp.project_position_id
    from public.project_positions pp
    where pp.project_id = p_project_id
      and pp.position_id not in (
        select (e ->> 'position_id')::uuid from jsonb_array_elements(p_positions) e
      )
  loop
    if exists (select 1 from public.applications where project_position_id = v_row.project_position_id) then
      raise exception using message = 'POSITION_HAS_APPLICATIONS';
    end if;
    delete from public.project_positions where project_position_id = v_row.project_position_id;
  end loop;

  for v_row in
    select pp.project_position_id, pp.required_count as old_count, e as item
    from jsonb_array_elements(p_positions) e
    join public.project_positions pp
      on pp.project_id = p_project_id and pp.position_id = (e ->> 'position_id')::uuid
    order by coalesce((e ->> 'required_count')::integer, 1) - pp.required_count
  loop
    if coalesce((v_row.item ->> 'required_count')::integer, 1) <> v_row.old_count then
      update public.project_positions
      set required_count = coalesce((v_row.item ->> 'required_count')::integer, 1)
      where project_position_id = v_row.project_position_id;
    end if;

    delete from public.project_position_skills where project_position_id = v_row.project_position_id;
    insert into public.project_position_skills (project_position_id, skill_id)
    select v_row.project_position_id, s::uuid
    from jsonb_array_elements_text(coalesce(v_row.item -> 'skill_ids', '[]'::jsonb)) as s;
  end loop;

  for v_item in
    select e
    from jsonb_array_elements(p_positions) e
    where not exists (
      select 1 from public.project_positions pp
      where pp.project_id = p_project_id and pp.position_id = (e ->> 'position_id')::uuid
    )
  loop
    insert into public.project_positions (project_id, position_id, required_count)
    values (p_project_id, (v_item ->> 'position_id')::uuid, coalesce((v_item ->> 'required_count')::integer, 1))
    returning project_position_id into v_pp_id;

    insert into public.project_position_skills (project_position_id, skill_id)
    select v_pp_id, s::uuid
    from jsonb_array_elements_text(coalesce(v_item -> 'skill_ids', '[]'::jsonb)) as s;
  end loop;

  if p_max_members <> v_project.max_members then
    update public.projects set max_members = p_max_members where project_id = p_project_id;
  end if;

  if p_project_status = 'OPEN' and v_project.project_status = 'CLOSED'
     and not exists (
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
end;
$$;
