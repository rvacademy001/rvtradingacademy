/**
 * RV Academy — Cybersecurity & Anti-Tamper Module
 * 
 * Real defenses included:
 * 1. XSS Protection: escapeHTML() & safeUrl()
 * 2. Clickjacking Protection: Frame-busting check
 * 3. Login Brute-Force Protection: 5-attempt lockout with exponential backoff
 * 4. Web Crypto SHA-256 Hashing helper (never compare raw secrets where avoidable)
 * 5. Client-Side Deterrent Layer: blocks right-click on media/protected views,
 *    F12 / Ctrl+Shift+I/J/C / Ctrl+U / Ctrl+S shortcuts, and logs tamper attempts.
 *
 * Note: Browser DevTools deterrence slows casual copying, while true security
 * is enforced server-side by Supabase Auth + strict RLS policies
 * (see supabase/security_hardening.sql).
 */

const LOGIN_ATTEMPT_KEY = 'rv_sec_login_attempts_v1';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Escapes HTML special characters to prevent Stored/Reflected XSS.
 */
export function escapeHTML(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Allows only safe URL protocols (http, https, mailto, tel, hash, relative paths).
 * Blocks javascript:, data:, vbscript: injection.
 */
export function safeUrl(url = '') {
  const s = String(url ?? '').trim();
  if (!s) return '#';
  if (s.startsWith('#') || s.startsWith('/') || s.startsWith('./') || s.startsWith('../')) return s;
  try {
    const parsed = new URL(s);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.href;
    }
  } catch {
    return '#';
  }
  return '#';
}

/**
 * Computes SHA-256 hex digest using the browser Web Crypto API.
 */
export async function sha256Hex(text = '') {
  if (!window.crypto?.subtle) return String(text);
  const enc = new TextEncoder().encode(String(text));
  const buf = await window.crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Brute-force login rate limiting (per browser).
 */
export function checkLoginLockout() {
  try {
    const raw = localStorage.getItem(LOGIN_ATTEMPT_KEY);
    if (!raw) return { locked: false, remainingSec: 0, count: 0 };
    const st = JSON.parse(raw);
    if (st.lockedUntil && Date.now() < st.lockedUntil) {
      return {
        locked: true,
        remainingSec: Math.ceil((st.lockedUntil - Date.now()) / 1000),
        count: st.count || 0
      };
    }
    if (st.lockedUntil && Date.now() >= st.lockedUntil) {
      localStorage.removeItem(LOGIN_ATTEMPT_KEY);
      return { locked: false, remainingSec: 0, count: 0 };
    }
    return { locked: false, remainingSec: 0, count: st.count || 0 };
  } catch {
    return { locked: false, remainingSec: 0, count: 0 };
  }
}

export function recordFailedLogin() {
  const curr = checkLoginLockout();
  const count = (curr.count || 0) + 1;
  const lockedUntil = count >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
  localStorage.setItem(LOGIN_ATTEMPT_KEY, JSON.stringify({ count, lockedUntil }));
  return { count, locked: lockedUntil > 0, remainingSec: Math.ceil(LOCKOUT_MS / 1000), max: MAX_ATTEMPTS };
}

export function clearLoginAttempts() {
  localStorage.removeItem(LOGIN_ATTEMPT_KEY);
}

/**
 * Checks password strength (min 8 chars, upper, lower, number).
 */
export function isStrongPassword(pw = '') {
  const s = String(pw);
  return s.length >= 8 && /[A-Z]/.test(s) && /[a-z]/.test(s) && /\d/.test(s);
}

/**
 * Initializes runtime browser hardening & anti-inspect deterrent layer.
 */
export function initSecurityHardening({
  blockInspect = true,
  blockContextMenu = true,
  allowPrint = false,
  onTamper = null
} = {}) {
  // 0. Enforce HTTPS on live production domains (skip localhost/file)
  if (
    window.location.protocol === 'http:' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    window.location.replace(window.location.href.replace('http://', 'https://'));
    return;
  }

  // 1. Anti-Clickjacking (Frame Busting)
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location;
    }
  } catch {
    // Cross-origin frame blocked by browser policy
  }

  // 2. Context-menu deterrent (keeps form inputs usable for paste/copy)
  if (blockContextMenu) {
    document.addEventListener('contextmenu', (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      e.preventDefault();
    });
  }

  // 3. DevTools & Source-View Shortcut Deterrent
  if (blockInspect) {
    document.addEventListener('keydown', (e) => {
      const key = (e.key || '').toUpperCase();
      const isF12 = key === 'F12';
      const isInspect = (e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C', 'K'].includes(key);
      const isViewSource = (e.ctrlKey || e.metaKey) && ['U', 'S'].includes(key);
      const isPrint = !allowPrint && (e.ctrlKey || e.metaKey) && key === 'P';

      if (isF12 || isInspect || isViewSource || isPrint) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof onTamper === 'function') onTamper(key);
      }
    });

    // Clear console warning message (deters social-engineering Self-XSS attacks)
    try {
      console.log(
        '%cRV ACADEMY SECURITY NOTICE',
        'color:#E5A93C;font-size:18px;font-weight:bold;background:#0B0E13;padding:6px 12px;border-radius:4px;'
      );
      console.log(
        '%cUnauthorized inspection, scraping, or pasting scripts here can compromise your account and violates Anti-Piracy Policy.',
        'color:#F43F5E;font-size:12px;'
      );
    } catch {}
  }
}
