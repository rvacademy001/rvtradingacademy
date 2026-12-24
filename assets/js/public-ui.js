/**
 * RV Academy — Public Site UI Helpers
 * - Referral code capture (?ref=)
 * - IntersectionObserver scroll reveals
 * - Mobile nav drawer
 * - Interactive Dark Terminal Risk & Position Size Calculator (Forex + Crypto)
 */
import { captureReferralFromUrl, pullStateFromSupabase } from './data-store.js';
import { initSecurityHardening } from './security.js';

export function initPublicUI() {
  initSecurityHardening({ blockInspect: true, blockContextMenu: true, allowPrint: true });
  captureReferralFromUrl();
  pullStateFromSupabase().catch(() => {});

  // Mobile menu toggle
  const toggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      navLinks.classList.toggle('open');
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => navLinks.classList.remove('open'));
    });
    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !toggle.contains(e.target)) {
        navLinks.classList.remove('open');
      }
    });
  }

  // Smooth anchor scrolling with sticky header offset
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        const headerOffset = 108;
        const y = target.getBoundingClientRect().top + window.pageYOffset - headerOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        history.replaceState(null, '', id);
      }
    });
  });

  // Smooth Scroll Reveal (progressive enhancement: text is never stuck invisible)
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
    els.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 60) {
        el.classList.add('is-visible');
      } else {
        io.observe(el);
      }
    });
    // Safety fallback so nothing ever stays hidden
    setTimeout(() => els.forEach(el => el.classList.add('is-visible')), 1400);
  } else {
    els.forEach(el => el.classList.add('is-visible'));
  }
}

export function showToast(msg) {
  let el = document.getElementById('pub-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pub-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__rvPubToast);
  window.__rvPubToast = setTimeout(() => el.classList.remove('show'), 3200);
}

/**
 * Mounts the Interactive Risk & Position Size Calculator inside `container`
 */
export function mountRiskCalculator(container) {
  if (!container) return;

  let mode = 'forex';

  function render() {
    container.innerHTML = `
      <div class="terminal-panel">
        <div class="terminal-bar">
          <div class="terminal-dots">
            <span></span><span></span><span></span>
            <span style="margin-left:8px;color:#8B98AB;">rv-terminal :: position-sizer</span>
          </div>
          <div class="calc-tabs">
            <button type="button" class="calc-tab ${mode === 'forex' ? 'active' : ''}" data-mode="forex">FOREX LOT</button>
            <button type="button" class="calc-tab ${mode === 'crypto' ? 'active' : ''}" data-mode="crypto">CRYPTO SIZE</button>
          </div>
        </div>
        <div class="calc-body">
          <div class="calc-grid" id="calc-inputs">
            ${mode === 'forex' ? `
              <div class="t-field">
                <label>Account Balance (USD)</label>
                <input type="number" id="c-bal" value="5000" min="10" step="100">
              </div>
              <div class="t-field">
                <label>Risk Per Trade (%)</label>
                <input type="number" id="c-risk" value="1" min="0.1" max="10" step="0.1">
              </div>
              <div class="t-field">
                <label>Currency Pair</label>
                <select id="c-pair">
                  <option value="10">EUR/USD ($10/pip)</option>
                  <option value="10">GBP/USD ($10/pip)</option>
                  <option value="10">XAU/USD ($10/pip est.)</option>
                  <option value="6.6">GBP/JPY (~$6.6/pip)</option>
                  <option value="6.6">USD/JPY (~$6.6/pip)</option>
                </select>
              </div>
              <div class="t-field">
                <label>Stop Loss (Pips)</label>
                <input type="number" id="c-sl" value="20" min="1" step="1">
              </div>
              <div class="t-field" style="grid-column:1 / -1;">
                <label>Target Reward Ratio (R:R)</label>
                <input type="number" id="c-rr" value="2.5" min="0.5" max="20" step="0.1">
              </div>
            ` : `
              <div class="t-field">
                <label>Account Balance (USDT)</label>
                <input type="number" id="c-bal" value="2000" min="10" step="50">
              </div>
              <div class="t-field">
                <label>Risk Per Trade (%)</label>
                <input type="number" id="c-risk" value="1" min="0.1" max="10" step="0.1">
              </div>
              <div class="t-field">
                <label>Entry Price (USDT)</label>
                <input type="number" id="c-entry" value="95000" min="0.0001" step="any">
              </div>
              <div class="t-field">
                <label>Stop Loss Price (USDT)</label>
                <input type="number" id="c-slp" value="93100" min="0.0001" step="any">
              </div>
              <div class="t-field">
                <label>Leverage (x)</label>
                <input type="number" id="c-lev" value="5" min="1" max="100" step="1">
              </div>
              <div class="t-field">
                <label>Target R:R</label>
                <input type="number" id="c-rr" value="3" min="0.5" max="20" step="0.1">
              </div>
            `}
          </div>
          <div class="calc-output">
            <div class="out-main">
              <div class="k" id="out-k">${mode === 'forex' ? 'Recommended Lot Size' : 'Position Size (Units)'}</div>
              <div class="v" id="out-v">—</div>
            </div>
            <div class="out-rows">
              <div class="out-row"><span class="k">Max Dollar Risk</span><span class="v loss" id="out-risk">$0.00</span></div>
              <div class="out-row"><span class="k">Potential Reward</span><span class="v profit" id="out-reward">$0.00</span></div>
              <div class="out-row"><span class="k" id="out-extra-k">${mode === 'forex' ? 'Units / Mini Lots' : 'Notional Value'}</span><span class="v amber" id="out-extra">—</span></div>
              <div class="out-row"><span class="k" id="out-extra2-k">${mode === 'forex' ? 'Pip Value at Size' : 'Margin Required'}</span><span class="v" id="out-extra2">—</span></div>
            </div>
            <div style="font-family:var(--font-mono);font-size:0.7rem;color:#8B98AB;border-top:1px solid #232E3F;padding-top:10px;">
              Rule: Risk ≤ 1% per trade. Survival before returns.
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('.calc-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        render();
      });
    });

    container.querySelectorAll('input, select').forEach(inp => {
      inp.addEventListener('input', compute);
      inp.addEventListener('change', compute);
    });

    compute();
  }

  function compute() {
    const bal = parseFloat(container.querySelector('#c-bal')?.value) || 0;
    const riskPct = parseFloat(container.querySelector('#c-risk')?.value) || 0;
    const rr = parseFloat(container.querySelector('#c-rr')?.value) || 1;
    const riskUsd = bal * (riskPct / 100);
    const rewardUsd = riskUsd * rr;

    container.querySelector('#out-risk').textContent = '$' + riskUsd.toFixed(2);
    container.querySelector('#out-reward').textContent = '$' + rewardUsd.toFixed(2);

    if (mode === 'forex') {
      const pipVal = parseFloat(container.querySelector('#c-pair')?.value) || 10;
      const sl = parseFloat(container.querySelector('#c-sl')?.value) || 1;
      const lots = sl > 0 ? riskUsd / (sl * pipVal) : 0;
      container.querySelector('#out-v').textContent = `${lots.toFixed(2)} Lots`;
      container.querySelector('#out-extra').textContent = `${Math.round(lots * 100000).toLocaleString()} units`;
      container.querySelector('#out-extra2').textContent = `$${(lots * pipVal).toFixed(2)} / pip`;
    } else {
      const entry = parseFloat(container.querySelector('#c-entry')?.value) || 0;
      const slp = parseFloat(container.querySelector('#c-slp')?.value) || 0;
      const lev = Math.max(1, parseFloat(container.querySelector('#c-lev')?.value) || 1);
      const diff = Math.abs(entry - slp);
      const units = diff > 0 ? riskUsd / diff : 0;
      const notional = units * entry;
      const margin = notional / lev;
      container.querySelector('#out-v').textContent = `${units.toFixed(4)} Coins`;
      container.querySelector('#out-extra').textContent = `$${notional.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
      container.querySelector('#out-extra2').textContent = `$${margin.toLocaleString('en-US', { maximumFractionDigits: 2 })} (${lev}x)`;
    }
  }

  render();
}
