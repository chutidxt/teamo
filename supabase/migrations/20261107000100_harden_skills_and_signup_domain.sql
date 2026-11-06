-- ===== 1. set_my_skills: ตรวจข้อมูลให้ครบก่อนลบของเดิม =====
-- เดิม jsonb_typeof(NULL) <> 'array' ได้ค่า NULL (ไม่ใช่ true) จึงหลุดการตรวจ แล้ว Skill เดิมถูกลบ
-- ตอนนี้ปฏิเสธ: SQL NULL, JSON null, ชนิดที่ไม่ใช่ array, [] และรายการที่หน้าตาไม่ถูกต้อง
-- ก่อนแตะข้อมูลเดิม ส่วน skill_id ที่ไม่มีอยู่จริงจะชน foreign key แล้วทั้งฟังก์ชันย้อนกลับ
create or replace function public.set_my_skills(p_skills jsonb)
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

  if p_skills is null
     or jsonb_typeof(p_skills) is distinct from 'array'
     or jsonb_array_length(p_skills) = 0 then
    raise exception using message = 'VALIDATION_ERROR', detail = 'p_skills must be a non-empty array';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_skills) as s
    where jsonb_typeof(s) is distinct from 'object'
       or jsonb_typeof(s -> 'skill_id') is distinct from 'string'
       or (s ->> 'skill_level') is null
       or (s ->> 'skill_level') not in ('Beginner', 'Intermediate', 'Advanced')
  ) then
    raise exception using message = 'VALIDATION_ERROR', detail = 'each item needs skill_id and a valid skill_level';
  end if;

  delete from public.user_skills where user_id = v_uid;

  insert into public.user_skills (user_id, skill_id, skill_level)
  select v_uid, (s ->> 'skill_id')::uuid, s ->> 'skill_level'
  from jsonb_array_elements(p_skills) as s;
end;
$$;

-- ===== 2. โดเมนอีเมล: รายการเดียวของทั้งระบบ (D-001) =====
-- หน้าเว็บไม่มีรายการโดเมนของตัวเอง แต่ส่งให้ Auth ตรวจ แล้วแปลรหัส error นี้เป็นข้อความ
-- เปลี่ยนโดเมนได้ที่นี่ที่เดียว (ทำเป็น migration ใหม่)
create or replace function public.hook_restrict_signup_domain(event jsonb)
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
    'error', jsonb_build_object('http_code', 403, 'message', 'EMAIL_DOMAIN_NOT_ALLOWED')
  );
end;
$$;
