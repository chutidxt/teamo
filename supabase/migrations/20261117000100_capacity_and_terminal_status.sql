-- Serialize every capacity check, including direct authenticated table writes.
-- NO KEY UPDATE is compatible with the FK's KEY SHARE lock on this project,
-- so concurrent position inserts can wait without a lock-upgrade deadlock.
create or replace function public.check_project_capacity(p_project_id uuid)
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
  from public.projects where project_id = p_project_id
  for no key update;

  select coalesce(sum(required_count), 0) into v_sum
  from public.project_positions where project_id = p_project_id;

  if v_sum > v_max then
    raise exception using message = 'CAPACITY_EXCEEDED',
      detail = format('positions need %s seats but max_members is %s', v_sum, v_max);
  end if;
end;
$$;

-- The RPC guard alone does not cover owners updating their project via REST.
create function public.tg_preserve_terminal_project_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.project_status in ('COMPLETED', 'CANCELLED')
     and new.project_status is distinct from old.project_status then
    raise exception using message = 'VALIDATION_ERROR',
      detail = 'a finished project must retain its status';
  end if;
  return new;
end;
$$;

revoke all on function public.tg_preserve_terminal_project_status() from public, anon, authenticated;

create trigger preserve_terminal_project_status
  before update of project_status on public.projects
  for each row execute function public.tg_preserve_terminal_project_status();
