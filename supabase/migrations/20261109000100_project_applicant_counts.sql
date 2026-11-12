create view public.project_applicant_counts
with (security_invoker = false) as
select
  a.project_id,
  count(*)::integer as applicant_count
from public.applications a
where a.application_status in ('PENDING', 'ACCEPTED')
group by a.project_id;

revoke all on public.project_applicant_counts from public, anon, authenticated;
grant select on public.project_applicant_counts to authenticated;
