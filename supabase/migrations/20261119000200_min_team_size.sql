create function public.tg_require_min_team_size()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.max_members < 2
     and (tg_op = 'INSERT' or new.max_members is distinct from old.max_members) then
    raise exception using message = 'VALIDATION_ERROR', detail = 'a team needs at least 2 people';
  end if;
  return new;
end;
$$;

revoke all on function public.tg_require_min_team_size() from public, anon, authenticated;

create trigger require_min_team_size
  before insert or update of max_members on public.projects
  for each row execute function public.tg_require_min_team_size();
