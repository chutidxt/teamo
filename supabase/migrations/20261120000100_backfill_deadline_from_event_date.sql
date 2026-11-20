update public.projects
set deadline = event_date
where deadline is null
  and event_date is not null
  and project_status in ('OPEN', 'CLOSED');
