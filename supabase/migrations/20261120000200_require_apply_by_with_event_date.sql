create function public.tg_require_apply_by_with_event_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_date is not null
     and (tg_op = 'INSERT' or (new.event_date, new.deadline) is distinct from (old.event_date, old.deadline))
     and (new.deadline is null or new.deadline > new.event_date) then
    raise exception using message = 'VALIDATION_ERROR', detail = 'an event needs an Apply by date on or before the event date';
  end if;
  return new;
end;
$$;

revoke all on function public.tg_require_apply_by_with_event_date() from public, anon, authenticated;

create trigger require_apply_by_with_event_date
  before insert or update of event_date, deadline on public.projects
  for each row execute function public.tg_require_apply_by_with_event_date();
