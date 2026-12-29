-- ============================================================
--  Swamp Training — مخطط قاعدة البيانات (Supabase / Postgres)
--  استخدمه لما تحوّل منطقة العميل من localStorage لقاعدة بيانات حقيقية.
-- ============================================================

create extension if not exists "pgcrypto";

-- 1) المدربون (حساب واحد كافي في البداية)
create table if not exists coaches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique,
  name text not null,
  created_at timestamptz default now()
);

-- 2) العملاء
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid references coaches(id) on delete cascade,
  name text not null,
  code text unique not null,          -- SW-1024
  pin_hash text not null,             -- لا تخزّن الـ PIN كنص صريح
  sex text check (sex in ('m','f')) default 'm',
  age int,
  height numeric(5,1),
  weight numeric(5,1),
  activity numeric(3,2) default 1.375,
  goal text check (goal in ('cut','maintain','bulk')) default 'cut',
  weeks int default 12,
  start_date date default current_date,
  template text default 'gym3',
  created_at timestamptz default now()
);

-- 3) خطة الأسبوع (7 صفوف لكل عميل)
create table if not exists plan_days (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  day_index int check (day_index between 0 and 6),
  label text,
  type text check (type in ('train','rest')) default 'train',
  title text,
  unique (client_id, day_index)
);

create table if not exists plan_items (
  id uuid primary key default gen_random_uuid(),
  day_id uuid references plan_days(id) on delete cascade,
  position int default 0,
  name text not null,
  sets int default 3,
  reps text default '10'
);

-- 4) السجل اليومي
create table if not exists daily_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  log_date date not null default current_date,
  workout_done boolean default false,
  water_cups int default 0,
  meals boolean[] default '{f,f,f,f}',
  done_items text[] default '{}',
  note text,
  unique (client_id, log_date)
);

-- 5) القياسات
create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  check_date date not null default current_date,
  weight numeric(5,1) not null,
  waist numeric(5,1),
  energy int check (energy between 1 and 5),
  adherence int check (adherence between 0 and 100),
  note text,
  unique (client_id, check_date)
);

-- 6) ملاحظات المدرب
create table if not exists coach_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  note_date date default current_date,
  body text not null,
  created_at timestamptz default now()
);

-- ---------- فهارس ----------
create index if not exists idx_checkins_client on checkins(client_id, check_date);
create index if not exists idx_logs_client on daily_logs(client_id, log_date);
create index if not exists idx_plan_days_client on plan_days(client_id);

-- ---------- RLS ----------
alter table coaches    enable row level security;
alter table clients    enable row level security;
alter table plan_days  enable row level security;
alter table plan_items enable row level security;
alter table daily_logs enable row level security;
alter table checkins   enable row level security;
alter table coach_notes enable row level security;

-- المدرب يرى عملاءه فقط
create policy "coach sees own clients" on clients
  for all using (coach_id in (select id from coaches where user_id = auth.uid()));

create policy "coach sees own notes" on coach_notes
  for all using (client_id in (select id from clients where coach_id in (select id from coaches where user_id = auth.uid())));

-- ملاحظة: وصول العميل نفسه يتم عبر Edge Function تُصدر JWT قصير العمر
-- بعد التحقق من الكود + الـ PIN، لأن anon key لا يصلح لكتابة بيانات عميل.
