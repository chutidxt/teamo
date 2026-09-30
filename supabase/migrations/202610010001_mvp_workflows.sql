-- Preserve the 10-table MVP. All multi-row writes are atomic and RLS remains enabled.
create or replace function public.validate_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare account record;
begin
  select email, email_confirmed_at into account from auth.users where id = new.user_id;
  if account is null or account.email_confirmed_at is null then
    raise exception 'Confirm your university email before creating a profile';
  end if;
  if lower(account.email) !~ '^[^@[:space:]]+@(mail\.)?kmutt\.ac\.th$' then
    raise exception 'A KMUTT email is required';
  end if;
  if lower(new.email) <> lower(account.email) then raise exception 'Email must match authenticated account'; end if;
  if new.student_id !~ '^[0-9]{11}$' or length(trim(new.first_name)) not between 1 and 80
    or length(trim(new.last_name)) not between 1 and 80
    or length(coalesce(new.bio, '')) > 1000 or length(coalesce(new.contact_info, '')) > 500 then
    raise exception 'Invalid profile';
  end if;
  if tg_op = 'UPDATE' and new.user_id <> old.user_id then raise exception 'Cannot change profile identity'; end if;
  return new;
end;
$$;
create trigger validate_profile before insert or update on public.users
for each row execute function public.validate_profile();

create or replace function public.guard_project()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.owner_id <> old.owner_id or new.project_id <> old.project_id) then
    raise exception 'Cannot transfer project ownership';
  end if;
  if length(trim(new.description)) not between 10 and 10000 or new.max_members > 50 then
    raise exception 'Invalid project details';
  end if;
  return new;
end;
$$;
create trigger guard_project before insert or update on public.projects
for each row execute function public.guard_project();

create or replace function public.guard_position()
returns trigger language plpgsql security definer set search_path = '' as $$
declare target_id uuid; accepted integer;
begin
  if tg_op = 'DELETE' then target_id := old.project_id; else target_id := new.project_id; end if;
  perform 1 from public.projects where project_id = target_id for update;
  if tg_op = 'UPDATE' and (new.project_id <> old.project_id or new.position_id <> old.position_id or new.project_position_id <> old.project_position_id) then
    raise exception 'Cannot move an existing position';
  end if;
  if tg_op = 'DELETE' then
    if exists(select 1 from public.applications where project_position_id = old.project_position_id) then
      raise exception 'A position with applications cannot be removed';
    end if;
    return old;
  end if;
  select count(*) into accepted from public.applications where project_position_id = new.project_position_id and application_status = 'ACCEPTED';
  if new.required_count < accepted or new.required_count > 49 then raise exception 'Invalid position capacity'; end if;
  if accepted >= new.required_count then new.position_status := 'FULL'; end if;
  return new;
end;
$$;
create trigger guard_position before insert or update or delete on public.project_positions
for each row execute function public.guard_position();

create or replace function public.check_team_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare target_id uuid; maximum integer; required integer;
begin
  if tg_table_name = 'projects' then target_id := new.project_id;
  elsif tg_op = 'DELETE' then target_id := old.project_id;
  else target_id := new.project_id; end if;
  select max_members into maximum from public.projects where project_id = target_id for update;
  select coalesce(sum(required_count), 0) into required from public.project_positions where project_id = target_id;
  if 1 + required > maximum then raise exception 'Positions plus the owner exceed max_members'; end if;
  return null;
end;
$$;
create constraint trigger project_capacity after insert or update on public.projects
deferrable initially deferred for each row execute function public.check_team_capacity();
create constraint trigger position_capacity after insert or update or delete on public.project_positions
deferrable initially deferred for each row execute function public.check_team_capacity();

create or replace function public.guard_application()
returns trigger language plpgsql security definer set search_path = '' as $$
declare target record;
begin
  select p.project_id, p.owner_id, p.project_status, p.deadline, pp.position_status, pp.required_count
    into target from public.project_positions pp join public.projects p using(project_id)
    where pp.project_position_id = new.project_position_id for update of p, pp;
  if target is null then raise exception 'Position does not exist'; end if;
  if target.owner_id = new.user_id then raise exception 'Owners cannot apply to their own project'; end if;
  if tg_op = 'INSERT' then
    if target.project_status <> 'OPEN' or target.position_status <> 'OPEN' or target.deadline <= now() then
      raise exception 'This position is not accepting applications';
    end if;
    if new.application_status <> 'PENDING' then raise exception 'New applications must be pending'; end if;
    if exists(select 1 from public.applications a join public.project_positions pp using(project_position_id)
      where pp.project_id = target.project_id and a.user_id = new.user_id and a.application_status = 'ACCEPTED') then
      raise exception 'You are already a member of this project';
    end if;
  end if;
  if tg_op = 'UPDATE' and (new.user_id <> old.user_id or new.project_position_id <> old.project_position_id) then
    raise exception 'Cannot move application';
  end if;
  if new.application_status = 'ACCEPTED' and (tg_op = 'INSERT' or old.application_status <> 'ACCEPTED') then
    if exists(select 1 from public.applications a join public.project_positions pp using(project_position_id)
      where pp.project_id = target.project_id and a.user_id = new.user_id and a.application_status = 'ACCEPTED' and a.application_id <> new.application_id) then
      raise exception 'Applicant is already a member of this project';
    end if;
    if (select count(*) from public.applications where project_position_id = new.project_position_id and application_status = 'ACCEPTED') >= target.required_count then
      raise exception 'This position is already full';
    end if;
  end if;
  return new;
end;
$$;
create trigger guard_application before insert or update on public.applications
for each row execute function public.guard_application();

-- Lock order: project -> position -> application, then reread status under locks.
create or replace function public.decide_application(target_application_id uuid, decision public.application_status)
returns void language plpgsql security definer set search_path = '' as $$
declare target record; application record; accepted integer;
begin
  if auth.uid() is null or decision is null or decision not in ('ACCEPTED', 'REJECTED') then raise exception 'Invalid decision'; end if;
  select p.project_id, p.owner_id, pp.project_position_id into target from public.applications a
    join public.project_positions pp using(project_position_id) join public.projects p using(project_id)
    where a.application_id = target_application_id;
  if target is null or target.owner_id <> auth.uid() then raise exception 'Only the project owner can decide'; end if;
  perform 1 from public.projects where project_id = target.project_id for update;
  perform 1 from public.project_positions where project_position_id = target.project_position_id for update;
  select * into application from public.applications where application_id = target_application_id for update;
  if application.application_status <> 'PENDING' then raise exception 'Only pending applications can be decided'; end if;
  update public.applications set application_status = decision,
    accepted_at = case when decision = 'ACCEPTED' then now() else null end
    where application_id = target_application_id;
  if decision = 'ACCEPTED' then
    select count(*) into accepted from public.applications where project_position_id = target.project_position_id and application_status = 'ACCEPTED';
    update public.project_positions set position_status = 'FULL'
      where project_position_id = target.project_position_id and accepted >= required_count;
  end if;
end;
$$;

create or replace function public.save_profile(profile_data jsonb, skill_data jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare account_email text; item jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  account_email := auth.jwt()->>'email';
  insert into public.users(user_id,email,student_id,first_name,last_name,department_id,bio,contact_info)
    values(auth.uid(),account_email,profile_data->>'student_id',trim(profile_data->>'first_name'),trim(profile_data->>'last_name'),
      (profile_data->>'department_id')::uuid,profile_data->>'bio',profile_data->>'contact_info')
    on conflict(user_id) do update set email=excluded.email,student_id=excluded.student_id,first_name=excluded.first_name,last_name=excluded.last_name,
      department_id=excluded.department_id,bio=excluded.bio,contact_info=excluded.contact_info;
  delete from public.user_skills where user_id=auth.uid();
  for item in select * from jsonb_array_elements(skill_data) loop
    insert into public.user_skills(user_id,skill_id,skill_level) values(auth.uid(),(item->>'skill_id')::uuid,(item->>'skill_level')::public.skill_level);
  end loop;
end;
$$;

create or replace function public.save_project(target_project_id uuid, project_data jsonb, position_data jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare result_id uuid; row_data jsonb; position_key uuid; skill_key text;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if jsonb_array_length(position_data) < 1 or jsonb_array_length(position_data) > 20 then raise exception 'Add at least one position'; end if;
  if target_project_id is null then
    insert into public.projects(owner_id,project_type_id,title,description,max_members,deadline,project_status)
      values(auth.uid(),(project_data->>'project_type_id')::uuid,trim(project_data->>'title'),trim(project_data->>'description'),
        (project_data->>'max_members')::integer,(project_data->>'deadline')::timestamptz,(project_data->>'project_status')::public.project_status)
      returning project_id into result_id;
  else
    update public.projects set project_type_id=(project_data->>'project_type_id')::uuid,title=trim(project_data->>'title'),
      description=trim(project_data->>'description'),max_members=(project_data->>'max_members')::integer,
      deadline=(project_data->>'deadline')::timestamptz,project_status=(project_data->>'project_status')::public.project_status
      where project_id=target_project_id and owner_id=auth.uid() returning project_id into result_id;
    if result_id is null then raise exception 'Only the owner can edit project'; end if;
    if exists (select 1 from public.project_positions pp join public.applications a using(project_position_id)
      where pp.project_id=result_id and not exists (
        select 1 from jsonb_array_elements(position_data) v where v->>'project_position_id'=pp.project_position_id::text)) then
      raise exception 'A position with applications cannot be removed';
    end if;
    -- Remove omitted positions; the trigger prevents deleting positions with applications.
    delete from public.project_positions pp where project_id=result_id and not exists (
      select 1 from jsonb_array_elements(position_data) v where v->>'project_position_id'=pp.project_position_id::text);
  end if;
  for row_data in select * from jsonb_array_elements(position_data) loop
    if row_data->>'project_position_id' is not null then
      update public.project_positions set required_count=(row_data->>'required_count')::integer,
        position_status=(row_data->>'position_status')::public.position_status
        where project_position_id=(row_data->>'project_position_id')::uuid and project_id=result_id
        returning project_position_id into position_key;
      if position_key is null then raise exception 'Invalid project position'; end if;
    else
      insert into public.project_positions(project_id,position_id,required_count,position_status)
        values(result_id,(row_data->>'position_id')::uuid,(row_data->>'required_count')::integer,(row_data->>'position_status')::public.position_status)
        returning project_position_id into position_key;
    end if;
    delete from public.project_position_skills where project_position_id=position_key;
    for skill_key in select jsonb_array_elements_text(row_data->'skills') loop
      insert into public.project_position_skills(project_position_id,skill_id) values(position_key,skill_key::uuid);
    end loop;
  end loop;
  return result_id;
end;
$$;

create or replace function public.position_counts()
returns table(project_position_id uuid, accepted_count bigint)
language sql security definer stable set search_path = '' as $$
  select pp.project_position_id,count(a.application_id) from public.project_positions pp
  left join public.applications a on a.project_position_id=pp.project_position_id and a.application_status='ACCEPTED'
  group by pp.project_position_id;
$$;

create or replace function public.team_members(target_project_id uuid)
returns table(user_id uuid, first_name text, last_name text, contact_info text, position_name text)
language plpgsql security definer stable set search_path = '' as $$
begin
  if auth.uid() is null or not (
    exists(select 1 from public.projects p where p.project_id=target_project_id and p.owner_id=auth.uid()) or
    exists(select 1 from public.applications a join public.project_positions pp using(project_position_id)
      where pp.project_id=target_project_id and a.user_id=auth.uid() and a.application_status='ACCEPTED')
  ) then raise exception 'Only team members may view this team'; end if;
  return query
    select u.user_id,u.first_name,u.last_name,u.contact_info,'เจ้าของโปรเจกต์'::text
    from public.projects p join public.users u on u.user_id=p.owner_id where p.project_id=target_project_id
    union all
    select u.user_id,u.first_name,u.last_name,u.contact_info,pos.position_name
    from public.applications a join public.project_positions pp using(project_position_id)
    join public.positions pos using(position_id) join public.users u on u.user_id=a.user_id
    where pp.project_id=target_project_id and a.application_status='ACCEPTED';
end;
$$;

revoke all on function public.save_profile(jsonb,jsonb) from public;
revoke all on function public.save_project(uuid,jsonb,jsonb) from public;
revoke all on function public.team_members(uuid) from public;
revoke all on function public.position_counts() from public;
grant execute on function public.save_profile(jsonb,jsonb), public.save_project(uuid,jsonb,jsonb), public.team_members(uuid) to authenticated;
grant execute on function public.position_counts() to anon,authenticated;

create or replace function public.cancel_application(target_application_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare target record;
begin
  select p.project_id,pp.project_position_id into target from public.applications a
    join public.project_positions pp using(project_position_id) join public.projects p using(project_id)
    where a.application_id=target_application_id and a.user_id=auth.uid();
  if target is null or auth.uid() is null then raise exception 'Application cannot be cancelled'; end if;
  perform 1 from public.projects where project_id=target.project_id for update;
  perform 1 from public.project_positions where project_position_id=target.project_position_id for update;
  update public.applications set application_status='CANCELLED',accepted_at=null
    where application_id=target_application_id and user_id=auth.uid() and application_status='PENDING';
  if not found then raise exception 'Application cannot be cancelled'; end if;
end;
$$;
