-- ============================================================
-- RV Academy — Supabase Seed Data & Public Policies
-- Run this ONCE in Supabase SQL Editor after schema.sql
-- ============================================================

-- 1. Seed Default Courses (safe: skips if slug already exists)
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

-- 2. Public read policy for safe settings (bank/USDT/WhatsApp shown in enroll modal)
drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings" on public.settings for select using (true);

-- 3. Public read policy for published lessons (syllabus display)
drop policy if exists "Public read lessons" on public.lessons;
create policy "Public read lessons" on public.lessons for select using (true);

-- 4. Public read policy for announcements (notices)
drop policy if exists "Public read announcements" on public.announcements;
create policy "Public read announcements" on public.announcements for select using (is_active = true);

-- 5. Public insert policy for affiliate clicks (already created in schema.sql, safe recreate)
drop policy if exists "Public insert affiliate clicks" on public.affiliate_clicks;
create policy "Public insert affiliate clicks" on public.affiliate_clicks for insert with check (true);

-- 6. Set Admin WhatsApp Number in settings
update public.settings set whatsapp_number = '94765450055' where id = 1;
