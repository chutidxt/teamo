create table public.departments (
  department_id   uuid primary key default gen_random_uuid(),
  department_name varchar(100) not null,
  faculty_name    varchar(100) not null,
  created_at      timestamptz not null default now(),
  unique (department_name, faculty_name)
);

create table public.project_types (
  project_type_id uuid primary key default gen_random_uuid(),
  type_name       varchar(50) not null unique,
  created_at      timestamptz not null default now()
);

create table public.positions (
  position_id   uuid primary key default gen_random_uuid(),
  position_name varchar(100) not null unique,
  created_at    timestamptz not null default now()
);

create table public.skills (
  skill_id   uuid primary key default gen_random_uuid(),
  skill_name varchar(100) not null unique,
  created_at timestamptz not null default now()
);

create table public.users (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  email             varchar(100) not null unique,
  profile_image_url varchar(500),
  first_name        varchar(100) not null,
  last_name         varchar(100) not null,
  student_id        varchar(20)  not null unique,
  bio               text,
  contact_info      varchar(255),
  department_id     uuid not null references public.departments (department_id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint users_profile_image_url_is_link
    check (profile_image_url is null or profile_image_url ~* '^https?://'),
  constraint users_names_not_blank
    check (btrim(first_name) <> '' and btrim(last_name) <> '' and btrim(student_id) <> '')
);

create table public.user_skills (
  user_id     uuid not null references public.users (user_id) on delete cascade,
  skill_id    uuid not null references public.skills (skill_id),
  skill_level varchar(20) not null
    check (skill_level in ('Beginner', 'Intermediate', 'Advanced')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.projects (
  project_id      uuid primary key default gen_random_uuid(),

  image_url       varchar(500),
  title           varchar(150) not null check (btrim(title) <> ''),
  description     text,
  project_type_id uuid not null references public.project_types (project_type_id),

  event_name        varchar(150),
  event_description text,
  organizer         varchar(150),
  event_date        date,
  event_location    varchar(255),
  prize             varchar(255),
  event_url         varchar(500),

  created_by     uuid not null references public.users (user_id),
  max_members    integer not null check (max_members >= 1),
  deadline       date,
  project_status varchar(20) not null default 'OPEN'
    check (project_status in ('OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint projects_image_url_is_link
    check (image_url is null or image_url ~* '^https?://'),
  constraint projects_event_url_is_link
    check (event_url is null or event_url ~* '^https?://')
);

create table public.project_positions (
  project_position_id uuid primary key default gen_random_uuid(),
  project_id          uuid not null references public.projects (project_id) on delete cascade,
  position_id         uuid not null references public.positions (position_id),
  position_status     varchar(20) not null default 'OPEN'
    check (position_status in ('OPEN', 'FILLED', 'CLOSED')),
  required_count      integer not null default 1 check (required_count >= 1),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (project_id, position_id),
  unique (project_position_id, project_id)
);

create table public.project_position_skills (
  project_position_id uuid not null
    references public.project_positions (project_position_id) on delete cascade,
  skill_id            uuid not null references public.skills (skill_id),
  created_at          timestamptz not null default now(),
  primary key (project_position_id, skill_id)
);

create table public.applications (
  application_id      uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.users (user_id),
  project_id          uuid not null,
  project_position_id uuid not null,
  message             text,
  application_status  varchar(20) not null default 'PENDING'
    check (application_status in ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED')),
  rejection_feedback  text,
  applied_at          timestamptz not null default now(),
  accepted_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  foreign key (project_position_id, project_id)
    references public.project_positions (project_position_id, project_id),

  constraint applications_rejection_needs_feedback
    check (application_status <> 'REJECTED'
           or (rejection_feedback is not null and btrim(rejection_feedback) <> '')),
  constraint applications_accepted_at_matches_status
    check ((application_status = 'ACCEPTED') = (accepted_at is not null))
);

create unique index applications_one_active_per_project
  on public.applications (user_id, project_id)
  where application_status in ('PENDING', 'ACCEPTED');

create index users_department_id_idx              on public.users (department_id);
create index user_skills_skill_id_idx             on public.user_skills (skill_id);
create index projects_created_by_idx              on public.projects (created_by);
create index projects_project_type_id_idx         on public.projects (project_type_id);
create index project_positions_position_id_idx    on public.project_positions (position_id);
create index project_position_skills_skill_id_idx on public.project_position_skills (skill_id);
create index applications_project_position_id_idx on public.applications (project_position_id);
create index applications_project_id_idx          on public.applications (project_id);
