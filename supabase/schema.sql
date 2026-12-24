-- ============================================================
-- RV Academy — Supabase (PostgreSQL) Complete Schema & RLS
-- Trading Course Website + Student LMS + Admin Panel
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (extends auth.users or standalone student records)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  student_code text unique not null, -- e.g. RVA0042
  full_name text not null,
  email text unique not null,
  phone text,
  password_hash text, -- only if using custom auth; prefer Supabase Auth in prod
  role text not null default 'student' check (role in ('student', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'expired')),
  must_change_password boolean not null default true,
  referred_by text references public.profiles(student_code) on delete set null,
  custom_commission_rate numeric(5,2), -- optional override (e.g. 30.00)
  active_device_id text,
  active_device_info text,
  last_login_at timestamptz,
  last_ip text,
  expiry_date date,
  bank_details jsonb default '{}'::jsonb,
  usdt_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. COURSES
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  title_si text,
  track text not null check (track in ('forex', 'crypto', 'combo')),
  subtitle text,
  description text,
  price_lkr integer not null default 0,
  price_usd numeric(10,2) not null default 0,
  badge text,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. MODULES
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  title_si text,
  sort_order integer not null default 0,
  drip_days integer not null default 0,
  require_prev_quiz boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. LESSONS
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  duration text default '15:00',
  gdrive_url text,
  gdrive_file_id text,
  pdf_url text,
  pdf_title text,
  summary text,
  quiz_json jsonb default '[]'::jsonb,
  is_preview boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. ENROLLMENTS
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  payment_amount integer not null default 0,
  payment_method text default 'Bank Transfer',
  receipt_ref text,
  enrolled_at timestamptz not null default now(),
  unique (profile_id, course_id)
);

-- 6. LESSON PROGRESS
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default true,
  completed_at timestamptz not null default now(),
  unique (profile_id, lesson_id)
);

-- 7. LEADS & INQUIRIES (from courses.html enroll modal)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  course_id uuid references public.courses(id) on delete set null,
  course_name text,
  referral_code text,
  payment_method text,
  status text not null default 'pending' check (status in ('pending', 'payment_done', 'approved', 'rejected')),
  notes text,
  created_at timestamptz not null default now()
);

-- 8. QNA & CONTACT MESSAGES
create table if not exists public.qna_messages (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'lesson' check (source in ('lesson', 'contact')),
  profile_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_email text,
  lesson_id uuid references public.lessons(id) on delete set null,
  lesson_title text,
  subject text,
  message text not null,
  reply text,
  status text not null default 'open' check (status in ('open', 'answered')),
  created_at timestamptz not null default now(),
  replied_at timestamptz
);

-- 9. AFFILIATE CLICKS & COMMISSIONS
create table if not exists public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  referral_code text not null,
  landing_path text,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.affiliate_sales (
  id uuid primary key default gen_random_uuid(),
  referrer_code text not null,
  buyer_name text not null,
  buyer_email text,
  course_name text not null,
  sale_amount integer not null,
  commission_rate numeric(5,2) not null,
  commission_amount integer not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  fraud_flag boolean not null default false,
  fraud_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.payout_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  student_code text not null,
  amount integer not null,
  method text not null check (method in ('bank', 'usdt')),
  account_details text not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  receipt_ref text,
  requested_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 10. ANNOUNCEMENTS & LIVE SESSIONS
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  category text not null default 'notice' check (category in ('notice', 'live', 'urgent')),
  live_link text,
  live_datetime timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 11. SOFTWARE DOWNLOADS (for student/tools.html)
create table if not exists public.software_downloads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  version text default 'v1.0',
  platform text default 'Windows / MT5',
  description text,
  download_url text not null,
  category text not null default 'software' check (category in ('software', 'journal', 'indicator')),
  created_at timestamptz not null default now()
);

-- 12. AUDIT LOGS
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_code text,
  actor_name text,
  action text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'danger')),
  details text,
  ip_address text,
  created_at timestamptz not null default now()
);

-- 13. GLOBAL SETTINGS
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  tier1_rate numeric(5,2) not null default 15,
  tier2_rate numeric(5,2) not null default 20,
  tier3_rate numeric(5,2) not null default 25,
  hold_days integer not null default 14,
  min_payout_lkr integer not null default 5000,
  max_devices integer not null default 1,
  maintenance_mode boolean not null default false,
  bank_details text default 'Commercial Bank | RV Academy | 8001234567 | Colombo Branch',
  whatsapp_number text default '94765450055',
  updated_at timestamptz not null default now()
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.leads enable row level security;
alter table public.qna_messages enable row level security;
alter table public.announcements enable row level security;
alter table public.software_downloads enable row level security;
alter table public.audit_logs enable row level security;
alter table public.settings enable row level security;

-- Public read access for published courses, modules, and safe settings
create policy "Public read courses" on public.courses for select using (is_published = true);
create policy "Public read modules" on public.modules for select using (true);
create policy "Public insert leads" on public.leads for insert with check (true);
create policy "Public insert contact messages" on public.qna_messages for insert with check (source = 'contact');
create policy "Public insert affiliate clicks" on public.affiliate_clicks for insert with check (true);

-- Note: For production deployment, attach auth.uid() checks matching public.profiles.user_id
-- and restrict admin tables to users where role = 'admin'.
