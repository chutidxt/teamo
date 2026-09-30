-- Separate creation RPC avoids nullable UUID input ambiguity in generated types.
create or replace function public.create_project(project_data jsonb, position_data jsonb)
returns uuid language sql security invoker set search_path = '' as $$
  select public.save_project(null,project_data,position_data);
$$;
revoke all on function public.create_project(jsonb,jsonb) from public;
grant execute on function public.create_project(jsonb,jsonb) to authenticated;
