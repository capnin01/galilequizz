create table if not exists public.teachers (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id text primary key,
  code text not null unique,
  name text not null,
  teacher_id text not null references public.teachers(id) on delete cascade,
  locked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_rooms_teacher_id on public.rooms(teacher_id);

create table if not exists public.quizzes (
  id text primary key,
  soc_code text not null unique,
  title text not null,
  subject text not null default 'General',
  teacher_id text not null references public.teachers(id) on delete cascade,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_quizzes_teacher_id on public.quizzes(teacher_id);

create table if not exists public.reports (
  id text primary key,
  activity_type text not null,
  title text not null,
  room_code text not null,
  questions jsonb not null default '[]'::jsonb,
  students jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz not null default now()
);

create index if not exists idx_reports_room_code on public.reports(room_code);
create index if not exists idx_reports_finished_at on public.reports(finished_at desc);

create table if not exists public.live_rooms (
  room_code text primary key,
  activity jsonb,
  students jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.teachers enable row level security;
alter table public.rooms enable row level security;
alter table public.quizzes enable row level security;
alter table public.reports enable row level security;
alter table public.live_rooms enable row level security;

revoke all on table public.teachers from anon, authenticated;

create policy "Public can view unlocked rooms"
  on public.rooms
  for select
  to anon, authenticated
  using (locked = false);
