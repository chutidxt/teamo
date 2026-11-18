-- Project structure changes use create_project/update_project, which lock the
-- project before touching positions. Direct capacity writes lock child rows
-- first and can deadlock with that order. Keep reads and other owner grants.
-- These existing security-definer RPC signatures and all UI capabilities stay.
revoke insert (project_id, position_id, required_count, position_status)
  on public.project_positions from authenticated;

revoke update (required_count)
  on public.project_positions from authenticated;

revoke update (max_members)
  on public.projects from authenticated;
