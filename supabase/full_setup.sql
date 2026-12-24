-- ============================================================
-- RV Academy — Complete Database Sync Setup (Run ONCE)
-- Run this in Supabase SQL Editor after schema.sql
-- ============================================================

-- 1. Unified Realtime State Table (mirrors all LMS & Admin data across devices)
create table if not exists public.app_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

-- Note: For production hardening, migrate Admin/Student logins to Supabase Auth
-- and restrict app_state/profiles writes to authenticated users.
drop policy if exists "RV app_state read" on public.app_state;
create policy "RV app_state read" on public.app_state for select using (true);

drop policy if exists "RV app_state insert" on public.app_state;
create policy "RV app_state insert" on public.app_state for insert with check (true);

drop policy if exists "RV app_state update" on public.app_state;
create policy "RV app_state update" on public.app_state for update using (true) with check (true);

-- 2. Public Policies for Normalized Tables (Leads, Contact, Affiliate Clicks, Settings)
drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings" on public.settings for select using (true);

drop policy if exists "Public read lessons" on public.lessons;
create policy "Public read lessons" on public.lessons for select using (true);

drop policy if exists "Public read announcements" on public.announcements;
create policy "Public read announcements" on public.announcements for select using (is_active = true);

drop policy if exists "Public read leads" on public.leads;
create policy "Public read leads" on public.leads for select using (true);

drop policy if exists "Public read qna" on public.qna_messages;
create policy "Public read qna" on public.qna_messages for select using (true);

drop policy if exists "Public insert leads" on public.leads;
create policy "Public insert leads" on public.leads for insert with check (true);

drop policy if exists "Public insert contact messages" on public.qna_messages;
create policy "Public insert contact messages" on public.qna_messages for insert with check (true);

drop policy if exists "Public insert affiliate clicks" on public.affiliate_clicks;
create policy "Public insert affiliate clicks" on public.affiliate_clicks for insert with check (true);

-- 3. Update WhatsApp Number & Seed Default Courses
update public.settings
set whatsapp_number = '94765450055', updated_at = now()
where id = 1;

insert into public.courses (slug, title, title_si, track, subtitle, description, price_lkr, price_usd, badge, is_published, sort_order)
values
  (
    'forex-institutional-track',
    'Forex Institutional Track',
    'ෆොරෙක්ස් Macro, Sessions & Liquidity පාඨමාලාව',
    'forex',
    'London/NY Sessions, Market Structure, Risk Engine & Execution.',
    'සාම්ප්‍රදායික indicators හෝ fake signals නැතුව, ආයතනික Forex trading structure, risk math සහ journal discipline එක මුල සිට ප්‍රායෝගිකව ඉගෙන ගන්න.',
    28000, 95, 'FOREX TRACK', true, 1
  ),
  (
    'crypto-cycles-liquidity',
    'Crypto Cycles & Liquidity',
    'ක්‍රිප්ටෝ Cycles, Spot Portfolio & Futures Risk',
    'crypto',
    'BTC Dominance, Altcoin Cycles, Funding Rates & On-Chain Logic.',
    'Pump & dump hype වලින් ඈත් වී, BTC/ETH liquidity cycles, spot accumulation සහ strict futures position sizing පද්ධතියක් ගොඩනඟන්න.',
    32000, 110, 'CRYPTO TRACK', true, 2
  ),
  (
    'rv-quant-combo-mastery',
    'Complete Quant Combo',
    'Forex + Crypto සම්පූර්ණ Mastery පැකේජය',
    'combo',
    'Both Forex & Crypto Tracks + Live Q&A + Custom Tools + Affiliate Hub.',
    'Forex සහ Crypto tracks දෙකම, live Zoom sessions, proprietary RV software tools, සහ Affiliate Hub access එකම පැකේජයකින්.',
    45000, 155, 'BEST VALUE • SAVE 25%', true, 3
  )
on conflict (slug) do nothing;
