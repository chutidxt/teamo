create function public.hook_restrict_signup_domain(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_domain text := lower(split_part(coalesce(event -> 'user' ->> 'email', ''), '@', 2));
begin
  if v_domain in ('kmutt.ac.th', 'mail.kmutt.ac.th') then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Only KMUTT email addresses can sign up.'
    )
  );
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_restrict_signup_domain(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_restrict_signup_domain(jsonb) from public, anon, authenticated;

create function public.set_my_skills(p_skills jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception using message = 'UNAUTHENTICATED';
  end if;
  if jsonb_typeof(p_skills) <> 'array' or jsonb_array_length(p_skills) = 0 then
    raise exception using message = 'VALIDATION_ERROR', detail = 'choose at least one skill';
  end if;

  delete from public.user_skills where user_id = v_uid;

  insert into public.user_skills (user_id, skill_id, skill_level)
  select v_uid, (s ->> 'skill_id')::uuid, s ->> 'skill_level'
  from jsonb_array_elements(p_skills) as s;
end;
$$;

revoke execute on function public.set_my_skills(jsonb) from public, anon;
grant execute on function public.set_my_skills(jsonb) to authenticated;
