-- ============================================================
-- RV Academy — Production Cybersecurity Hardening (PostgreSQL)
-- Apply this AFTER migrating Admin/Student logins to Supabase Auth
-- ============================================================

-- 1. Input Length & Format Constraints (Prevents DB Flooding / Payload Abuse)
alter table public.leads
  drop constraint if exists chk_leads_name_len,
  add constraint chk_leads_name_len check (char_length(full_name) between 2 and 120);

alter table public.leads
  drop constraint if exists chk_leads_email_len,
  add constraint chk_leads_email_len check (char_length(email) between 5 and 160);

alter table public.leads
  drop constraint if exists chk_leads_phone_len,
  add constraint chk_leads_phone_len check (char_length(phone) between 7 and 30);

alter table public.qna_messages
  drop constraint if exists chk_qna_msg_len,
  add constraint chk_qna_msg_len check (char_length(message) between 2 and 4000);

-- 2. Strict Admin Helper Function (uses Supabase Auth JWT uid)
create or replace function public.is_rv_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

-- 3. Tighten app_state when Supabase Auth is active
-- (Uncomment these ONLY after setting up Supabase Auth Admin user!)
--
-- drop policy if exists "RV app_state insert" on public.app_state;
-- drop policy if exists "RV app_state update" on public.app_state;
-- create policy "RV app_state admin write"
--   on public.app_state for all
--   using (public.is_rv_admin())
--   with check (public.is_rv_admin());

-- 4. Lock down sensitive tables to Admin or Owner only
-- (Uncomment after Supabase Auth migration)
--
-- drop policy if exists "Public read leads" on public.leads;
-- create policy "Admin read leads" on public.leads for select using (public.is_rv_admin());
--
-- drop policy if exists "Public read qna" on public.qna_messages;
-- create policy "Admin read qna" on public.qna_messages for select using (public.is_rv_admin());
-- create policy "Student read own qna" on public.qna_messages for select using (
--   profile_id in (select id from public.profiles where user_id = auth.uid())
-- );
--
-- create policy "Admin read audit logs" on public.audit_logs for select using (public.is_rv_admin());
-- create policy "Admin manage settings" on public.settings for update using (public.is_rv_admin());
