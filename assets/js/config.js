/**
 * RV Academy — Global Configuration
 * 
 * To connect to your real Supabase backend:
 * 1. Create a project at https://supabase.com
 * 2. Run supabase/schema.sql in the Supabase SQL Editor
 * 3. Paste your Project URL and Anon Key below
 *
 * When SUPABASE_URL is empty, RV Academy automatically runs in
 * Interactive Local Demo Mode (persisted in localStorage) so you
 * can test every Public, Student LMS, and Admin feature immediately.
 */
export const APP_CONFIG = {
  brandName: 'RV Academy',
  brandShort: 'RVA',
  tagline: 'Data-Driven Forex & Crypto Trading Education',
  siteUrl: 'https://rvacademy.lk',
  supportEmail: 'support@rvacademy.lk',
  // Admin WhatsApp number in international format without '+' (e.g., 94765450055)
  whatsappNumber: '94765450055',
  workingHours: 'Mon – Sat, 9:00 AM – 9:00 PM IST',

  // Supabase connection (leave empty for local demo mode)
  SUPABASE_URL: 'https://cmcfdtrhcmigxbvqdqak.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_Q6DjsTefa9sIQgNy-wVXTg_JMCTvXBO',

  // Default storage namespace for local demo persistence
  STORAGE_KEY: 'rv_academy_db_v1',
  SESSION_KEY: 'rv_academy_session_v1',
  REF_KEY: 'rv_academy_ref_code',
};
