update public.projects
set deadline = event_date
where event_date is not null
  and (deadline is null or deadline > event_date)
  and project_status in ('OPEN', 'CLOSED');
