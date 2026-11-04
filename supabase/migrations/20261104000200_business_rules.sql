create function public.bangkok_today()
returns date
language sql stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Bangkok')::date;
$$;

create function public.is_past_deadline(p_deadline date)
returns boolean
language sql stable
set search_path = ''
as $$
  select p_deadline is not null and p_deadline < public.bangkok_today();
$$;

create function public.accepted_count(p_project_position_id uuid)
returns integer
language sql stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.applications
  where project_position_id = p_project_position_id
    and application_status = 'ACCEPTED';
$$;

create function public.tg_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.users
  for each row execute function public.tg_set_updated_at();
create trigger set_updated_at before update on public.user_skills
  for each row execute function public.tg_set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function public.tg_set_updated_at();
create trigger set_updated_at before update on public.project_positions
  for each row execute function public.tg_set_updated_at();
create trigger set_updated_at before update on public.applications
  for each row execute function public.tg_set_updated_at();

create function public.tg_users_sync_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select au.email into new.email
  from auth.users as au
  where au.id = new.user_id;

  if new.email is null then
    raise exception using message = 'VALIDATION_ERROR', detail = 'auth user has no email';
  end if;
  return new;
end;
$$;

create trigger sync_email before insert or update on public.users
  for each row execute function public.tg_users_sync_email();

create function public.tg_project_positions_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_accepted integer;
begin
  if tg_op = 'INSERT' then
    v_accepted := 0;
  else
    v_accepted := public.accepted_count(new.project_position_id);
  end if;

  if new.required_count < v_accepted then
    raise exception using message = 'REQUIRED_BELOW_ACCEPTED';
  end if;

  if new.position_status <> 'CLOSED' then
    new.position_status := case
      when v_accepted >= new.required_count then 'FILLED'
      else 'OPEN'
    end;
  end if;

  return new;
end;
$$;

create trigger position_status before insert or update on public.project_positions
  for each row execute function public.tg_project_positions_status();

create function public.check_project_capacity(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
  v_sum integer;
begin
  select max_members into v_max
  from public.projects where project_id = p_project_id;

  select coalesce(sum(required_count), 0) into v_sum
  from public.project_positions where project_id = p_project_id;

  if v_sum > v_max then
    raise exception using message = 'CAPACITY_EXCEEDED',
      detail = format('positions need %s seats but max_members is %s', v_sum, v_max);
  end if;
end;
$$;

create function public.tg_check_capacity_from_position()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_project_capacity(new.project_id);
  return null;
end;
$$;

create trigger check_capacity
  after insert or update of required_count on public.project_positions
  for each row execute function public.tg_check_capacity_from_position();

create function public.tg_check_capacity_from_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_project_capacity(new.project_id);
  return null;
end;
$$;

create trigger check_capacity
  after update of max_members on public.projects
  for each row execute function public.tg_check_capacity_from_project();

create function public.tg_applications_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_required integer;
begin
  if new.application_status = 'ACCEPTED'
     and (tg_op = 'INSERT' or old.application_status <> 'ACCEPTED') then

    select required_count into v_required
    from public.project_positions
    where project_position_id = new.project_position_id
    for update;

    if public.accepted_count(new.project_position_id) >= v_required then
      raise exception using message = 'POSITION_FULL';
    end if;

    new.accepted_at := coalesce(new.accepted_at, now());
  end if;

  return new;
end;
$$;

create trigger check_capacity before insert or update on public.applications
  for each row execute function public.tg_applications_capacity();

create function public.tg_applications_refresh_position()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.project_positions
  set position_status = position_status
  where project_position_id = new.project_position_id;
  return null;
end;
$$;

create trigger refresh_position
  after insert or update of application_status on public.applications
  for each row execute function public.tg_applications_refresh_position();
