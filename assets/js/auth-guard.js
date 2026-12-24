/**
 * RV Academy — Auth Guard & App Shell Renderer
 * Protects all /student/* and /admin/* pages.
 * Enforces role checks, suspended status, single-device session replacement,
 * and Maintenance Mode.
 */
import { APP_CONFIG } from './config.js';
import { loadDB, getCurrentUser, logoutUser, pullStateFromSupabase, addAuditLog } from './data-store.js';
import { escapeHTML, initSecurityHardening } from './security.js';

export function requireAuth(requiredRole = 'student') {
  const isCertPage = window.location.pathname.includes('certificate.html');
  initSecurityHardening({
    blockInspect: true,
    blockContextMenu: true,
    allowPrint: isCertPage,
    onTamper: (key) => {
      try {
        const ctxNow = getCurrentUser();
        if (ctxNow?.user) {
          addAuditLog('INSPECT_SHORTCUT_BLOCKED', `Blocked key "${key}" on ${window.location.pathname}`, 'warning', ctxNow.user);
        }
      } catch {}
    }
  });
  pullStateFromSupabase().catch(() => {});
  const ctx = getCurrentUser();
  if (!ctx) {
    logoutUser();
    return null;
  }

  const { user, session } = ctx;
  const db = loadDB();

  // Check suspended status
  if (user.status === 'suspended' && user.role !== 'admin') {
    logoutUser('suspended');
    return null;
  }

  // Maintenance Mode check for students
  if (db.settings.maintenanceMode && user.role !== 'admin') {
    logoutUser('maintenance');
    return null;
  }

  // Single-device session check
  if (
    db.settings.maxDevices === 1 &&
    user.role === 'student' &&
    user.activeDeviceId &&
    session.deviceId &&
    user.activeDeviceId !== session.deviceId
  ) {
    logoutUser('session_replaced');
    return null;
  }

  // Role check
  if (requiredRole === 'admin' && user.role !== 'admin') {
    window.location.href = '../student/dashboard.html';
    return null;
  }

  // Session Idle Timeout (30 minutes of inactivity -> auto logout)
  if (!window.__rvIdleGuardStarted) {
    window.__rvIdleGuardStarted = true;
    const IDLE_MS = 30 * 60 * 1000;
    let idleTimer = setTimeout(() => logoutUser('idle_timeout'), IDLE_MS);
    const resetIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => logoutUser('idle_timeout'), IDLE_MS);
    };
    ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(ev =>
      document.addEventListener(ev, resetIdle, { passive: true })
    );
  }

  return user;
}

export function showAppToast(msg) {
  let el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__rvToastTimer);
  window.__rvToastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

export function renderAppShell({ role, activePage, title, user }) {
  const studentNav = [
    { href: 'dashboard.html', label: 'Dashboard', icon: '⌂', key: 'dashboard' },
    { href: 'player.html', label: 'Video Player', icon: '▶', key: 'player' },
    { href: 'tools.html', label: 'Tools & Downloads', icon: '⊞', key: 'tools' },
    { href: 'affiliate.html', label: 'Affiliate Hub', icon: '↗', key: 'affiliate' },
    { href: 'certificate.html', label: 'Certificate', icon: '✦', key: 'certificate' },
    { href: 'profile.html', label: 'Account & Device', icon: '◎', key: 'profile' }
  ];

  const adminNav = [
    { href: 'dashboard.html', label: 'Overview', icon: '⌂', key: 'dashboard' },
    { href: 'students.html', label: 'Students', icon: '◉', key: 'students' },
    { href: 'courses.html', label: 'Courses & Videos', icon: '▶', key: 'courses' },
    { href: 'affiliates.html', label: 'Affiliates & Payouts', icon: '↗', key: 'affiliates' },
    { href: 'qna.html', label: 'Q&A / Inbox', icon: '✉', key: 'qna' },
    { href: 'announcements.html', label: 'Notices & Live', icon: '◈', key: 'announcements' },
    { href: 'audit.html', label: 'Audit Logs', icon: '⚑', key: 'audit' },
    { href: 'settings.html', label: 'Settings', icon: '⚙', key: 'settings' }
  ];

  const items = role === 'admin' ? adminNav : studentNav;
  const sidebarEl = document.getElementById('app-sidebar');
  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <a href="../index.html" class="sidebar-brand">
        <span class="s-mark">RV</span>
        <div>
          <strong style="font-size:1rem;display:block;line-height:1.15;">${APP_CONFIG.brandName}</strong>
          <span class="s-role">${role === 'admin' ? 'Admin Control' : 'Student LMS'}</span>
        </div>
      </a>
      <nav class="sidebar-nav">
        <div class="nav-section-label">${role === 'admin' ? 'Management' : 'Learning Portal'}</div>
        ${items.map(it => `
          <a href="${it.href}" class="side-link ${it.key === activePage ? 'active' : ''}">
            <span><span class="mono" style="margin-right:8px;opacity:0.85;">${it.icon}</span>${it.label}</span>
          </a>
        `).join('')}
        <div class="nav-section-label">Public Site</div>
        <a href="../index.html" class="side-link"><span>↗ View Website</span></a>
        <a href="../courses.html" class="side-link"><span>↗ Courses Page</span></a>
      </nav>
      <div class="sidebar-footer">
        <div style="font-size:0.84rem;font-weight:600;">${escapeHTML(user?.fullName || 'User')}</div>
        <div class="mono muted" style="font-size:0.72rem;margin-bottom:10px;">${escapeHTML(user?.studentCode || '')} • ${escapeHTML(user?.email || '')}</div>
        <button id="btn-logout-global" class="btn btn-ghost btn-sm" style="width:100%;">Logout</button>
      </div>
    `;
    sidebarEl.querySelector('#btn-logout-global')?.addEventListener('click', () => logoutUser());
  }

  const topbarEl = document.getElementById('app-topbar');
  if (topbarEl) {
    topbarEl.innerHTML = `
      <div class="topbar-left">
        <button id="mobile-nav-toggle" class="mobile-menu-btn" aria-label="Menu">☰</button>
        <div class="topbar-title">${title}</div>
      </div>
      <div class="topbar-right">
        <span class="badge ${role === 'admin' ? 'badge-amber' : 'badge-emerald'}">${role === 'admin' ? 'ADMIN' : user?.studentCode || 'STUDENT'}</span>
        <span class="mono muted" style="font-size:0.75rem;" id="topbar-clock">--:-- IST</span>
      </div>
    `;
    topbarEl.querySelector('#mobile-nav-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebarEl?.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (sidebarEl?.classList.contains('open') && !sidebarEl.contains(e.target) && !e.target.closest('#mobile-nav-toggle')) {
        sidebarEl.classList.remove('open');
      }
    });
    const updateClock = () => {
      const clock = document.getElementById('topbar-clock');
      if (!clock) return;
      try {
        clock.textContent = new Date().toLocaleTimeString('en-GB', {
          timeZone: 'Asia/Colombo',
          hour: '2-digit',
          minute: '2-digit'
        }) + ' IST';
      } catch {
        clock.textContent = new Date().toTimeString().slice(0, 5);
      }
    };
    updateClock();
    setInterval(updateClock, 30000);
  }
}
