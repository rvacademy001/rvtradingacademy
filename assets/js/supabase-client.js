/**
 * RV Academy — Lightweight Supabase REST Client (Zero Build Step)
 * Works seamlessly on GitHub Pages with both legacy anon keys and
 * new `sb_publishable_...` keys.
 */
import { APP_CONFIG } from './config.js';

export function isSupabaseConfigured() {
  return Boolean(APP_CONFIG.SUPABASE_URL && APP_CONFIG.SUPABASE_ANON_KEY);
}

function getHeaders(extra = {}) {
  const key = APP_CONFIG.SUPABASE_ANON_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

function buildUrl(table, query = '') {
  const base = APP_CONFIG.SUPABASE_URL.replace(/\/+$/, '');
  return `${base}/rest/v1/${table}${query ? (query.startsWith('?') ? query : '?' + query) : ''}`;
}

export async function sbSelect(table, query = 'select=*') {
  if (!isSupabaseConfigured()) return { data: null, error: 'Not configured' };
  try {
    const res = await fetch(buildUrl(table, query), {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const msg = await res.text();
      return { data: null, error: msg || `HTTP ${res.status}` };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Network error' };
  }
}

export async function sbInsert(table, row, { returning = false } = {}) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Not configured' };
  try {
    const res = await fetch(buildUrl(table), {
      method: 'POST',
      headers: getHeaders({
        Prefer: returning ? 'return=representation' : 'return=minimal'
      }),
      body: JSON.stringify(row)
    });
    if (!res.ok) {
      const msg = await res.text();
      return { data: null, error: msg || `HTTP ${res.status}` };
    }
    const data = returning ? await res.json() : true;
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Network error' };
  }
}

export async function sbUpdate(table, matchQuery, patch) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Not configured' };
  try {
    const res = await fetch(buildUrl(table, matchQuery), {
      method: 'PATCH',
      headers: getHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify(patch)
    });
    if (!res.ok) {
      const msg = await res.text();
      return { data: null, error: msg || `HTTP ${res.status}` };
    }
    return { data: true, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Network error' };
  }
}

export async function sbDelete(table, matchQuery) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Not configured' };
  try {
    const res = await fetch(buildUrl(table, matchQuery), {
      method: 'DELETE',
      headers: getHeaders({ Prefer: 'return=minimal' })
    });
    if (!res.ok) {
      const msg = await res.text();
      return { data: null, error: msg || `HTTP ${res.status}` };
    }
    return { data: true, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Network error' };
  }
}
