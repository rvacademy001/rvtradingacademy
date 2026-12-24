/**
 * RV Academy — Unified Data Store (ES6 Module)
 * Works seamlessly in Local Demo Mode (localStorage) AND includes
 * Supabase REST/Client hooks when APP_CONFIG.SUPABASE_URL is configured.
 *
 * All edits made in Admin (Courses, Lessons, Announcements, Software Downloads,
 * Settings, Students, Affiliates) immediately sync across the Public Site,
 * Student LMS, and Admin Panel.
 */
import { APP_CONFIG } from './config.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate } from './supabase-client.js';

const APP_STATE_ROW_ID = 'rv_academy_main_v1';
let __pushTimer = null;

export async function pullStateFromSupabase() {
  if (!isSupabaseConfigured()) return { ok: false, reason: 'not_configured' };
  try {
    const { data, error } = await sbSelect('app_state', `select=data,updated_at&id=eq.${APP_STATE_ROW_ID}&limit=1`);
    if (error) {
      console.warn('[Supabase pull]', error);
      return { ok: false, error };
    }
    if (data && data[0] && data[0].data && Array.isArray(data[0].data.courses)) {
      localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(data[0].data));
      window.dispatchEvent(new CustomEvent('rv-db-synced', { detail: data[0].data }));
      return { ok: true, updatedAt: data[0].updated_at, seeded: false };
    }
    // First-time init: push local seed state up to Supabase so all devices share it
    const current = loadDB();
    await pushStateToSupabaseNow(current);
    return { ok: true, seeded: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function pushStateToSupabaseNow(db) {
  if (!isSupabaseConfigured()) return { ok: false, reason: 'not_configured' };
  try {
    const existing = await sbSelect('app_state', `select=id&id=eq.${APP_STATE_ROW_ID}&limit=1`);
    if (existing.error) {
      console.warn('[Supabase push check]', existing.error);
      return { ok: false, error: existing.error };
    }
    const payload = {
      data: db,
      updated_at: new Date().toISOString()
    };
    if (existing.data && existing.data.length > 0) {
      const upd = await sbUpdate('app_state', `id=eq.${APP_STATE_ROW_ID}`, payload);
      return { ok: !upd.error, error: upd.error };
    } else {
      const ins = await sbInsert('app_state', { id: APP_STATE_ROW_ID, ...payload });
      return { ok: !ins.error, error: ins.error };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function schedulePushToSupabase(db) {
  if (!isSupabaseConfigured()) return;
  clearTimeout(__pushTimer);
  __pushTimer = setTimeout(() => {
    pushStateToSupabaseNow(db).catch(() => {});
  }, 350);
}

export async function saveLeadToDB(lead) {
  const db = loadDB();
  db.leads.unshift(lead);
  saveDB(db);
  if (isSupabaseConfigured()) {
    const res = await sbInsert('leads', {
      full_name: lead.fullName,
      email: lead.email,
      phone: lead.phone,
      course_name: lead.courseName,
      referral_code: lead.referralCode || null,
      payment_method: lead.paymentMethod || 'Bank Transfer',
      status: lead.status || 'payment_done'
    });
    if (res.error) console.warn('[Supabase leads insert]', res.error);
  }
}

export async function saveContactToDB(item) {
  const db = loadDB();
  db.qna.unshift(item);
  saveDB(db);
  if (isSupabaseConfigured()) {
    const res = await sbInsert('qna_messages', {
      source: 'contact',
      sender_name: item.senderName,
      sender_email: item.senderEmail,
      subject: item.subject,
      message: item.message,
      status: 'open'
    });
    if (res.error) console.warn('[Supabase contact insert]', res.error);
  }
}

export async function syncPublicSettingsFromSupabase() {
  if (!isSupabaseConfigured()) return;
  const { data } = await sbSelect('settings', 'select=*&limit=1');
  if (data && data[0]) {
    const s = data[0];
    const db = loadDB();
    db.settings = {
      ...db.settings,
      tier1Rate: Number(s.tier1_rate ?? db.settings.tier1Rate),
      tier2Rate: Number(s.tier2_rate ?? db.settings.tier2Rate),
      tier3Rate: Number(s.tier3_rate ?? db.settings.tier3Rate),
      holdDays: Number(s.hold_days ?? db.settings.holdDays),
      minPayoutLkr: Number(s.min_payout_lkr ?? db.settings.minPayoutLkr),
      maxDevices: Number(s.max_devices ?? db.settings.maxDevices),
      maintenanceMode: Boolean(s.maintenance_mode),
      bankDetails: s.bank_details || db.settings.bankDetails,
      whatsappNumber: s.whatsapp_number || db.settings.whatsappNumber
    };
    localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(db));
  }
}

export function extractGDriveFileId(input = '') {
  const s = String(input).trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{18,}$/.test(s)) return s;
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m && m[1]) return m[1];
  }
  return '';
}

export function buildGDriveEmbedUrl(urlOrId) {
  const id = extractGDriveFileId(urlOrId);
  if (!id) return '';
  return `https://drive.google.com/file/d/${id}/preview`;
}

export function fmtLKR(n) {
  const num = Number(n) || 0;
  return 'LKR ' + num.toLocaleString('en-US');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createSeedDB() {
  return {
    settings: {
      tier1Rate: 15,
      tier2Rate: 20,
      tier3Rate: 25,
      tier2Threshold: 5,
      tier3Threshold: 12,
      holdDays: 14,
      minPayoutLkr: 5000,
      maxDevices: 1,
      maintenanceMode: false,
      whatsappNumber: APP_CONFIG.whatsappNumber,
      bankDetails: 'Commercial Bank of Ceylon | Account: 8001234567 | Name: RV Academy (Pvt) Ltd | Branch: Colombo 03',
      usdtAddress: 'TRC20: TRVAcademyDemoWallet88x99kLq22mNp77'
    },

    courses: [
      {
        id: 'crs_forex',
        slug: 'forex-institutional-track',
        title: 'Forex Institutional Track',
        titleSi: 'ෆොරෙක්ස් Macro, Sessions & Liquidity පාඨමාලාව',
        track: 'forex',
        badge: 'FOREX TRACK',
        priceLkr: 28000,
        priceUsd: 95,
        subtitle: 'London/NY Sessions, Market Structure, Risk Engine & Execution.',
        description: 'සාම්ප්‍රදායික indicators හෝ fake signals නැතුව, ආයතනික Forex trading structure, risk math සහ journal discipline එක මුල සිට ප්‍රායෝගිකව ඉගෙන ගන්න.',
        isPublished: true,
        modules: [
          {
            id: 'mod_fx_1',
            title: '01 — Market Foundations & Broker Math',
            dripDays: 0,
            requirePrevQuiz: false,
            lessons: [
              {
                id: 'lsn_fx_101',
                title: 'How Institutional FX Actually Moves',
                duration: '22:15',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_FX_101_RVACADEMY/view',
                gdriveFileId: '1DEMO_FX_101_RVACADEMY',
                pdfTitle: 'FX Foundations Blueprint.pdf',
                pdfUrl: '#pdf-fx-foundations',
                summary: 'Retail myths vs institutional order flow and why sessions matter.',
                quiz: [
                  {
                    q: 'Which trading session typically brings the highest EUR/USD liquidity?',
                    options: ['Asian Open', 'London–New York Overlap', 'Weekend Close'],
                    answer: 1
                  }
                ]
              },
              {
                id: 'lsn_fx_102',
                title: 'Pips, Spreads, Leverage & Lot Sizing',
                duration: '18:40',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_FX_102_RVACADEMY/view',
                gdriveFileId: '1DEMO_FX_102_RVACADEMY',
                pdfTitle: 'Lot Size Formula Sheet.pdf',
                pdfUrl: '#pdf-lot-math',
                summary: 'Never blow an account again using fixed fractional risk (0.5%–1%).',
                quiz: []
              }
            ]
          },
          {
            id: 'mod_fx_2',
            title: '02 — Sessions, Liquidity & Execution',
            dripDays: 0,
            requirePrevQuiz: false,
            lessons: [
              {
                id: 'lsn_fx_201',
                title: 'Asian Range & London Manipulation',
                duration: '28:10',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_FX_201_RVACADEMY/view',
                gdriveFileId: '1DEMO_FX_201_RVACADEMY',
                pdfTitle: 'Session Killzones Map.pdf',
                pdfUrl: '#pdf-killzones',
                summary: 'Reading liquidity sweeps at daily highs/lows with structured invalidation.',
                quiz: []
              },
              {
                id: 'lsn_fx_202',
                title: 'Risk-to-Reward & Journaling Framework',
                duration: '24:05',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_FX_202_RVACADEMY/view',
                gdriveFileId: '1DEMO_FX_202_RVACADEMY',
                pdfTitle: 'RV Pre-Trade Checklist.pdf',
                pdfUrl: '#pdf-checklist',
                summary: 'Tracking expectancy, drawdown curves, and emotional leaks.',
                quiz: []
              }
            ]
          }
        ]
      },
      {
        id: 'crs_crypto',
        slug: 'crypto-cycles-liquidity',
        title: 'Crypto Cycles & Liquidity',
        titleSi: 'ක්‍රිප්ටෝ Cycles, Spot Portfolio & Futures Risk',
        track: 'crypto',
        badge: 'CRYPTO TRACK',
        priceLkr: 32000,
        priceUsd: 110,
        subtitle: 'BTC Dominance, Altcoin Cycles, Funding Rates & On-Chain Logic.',
        description: 'Pump & dump hype වලින් ඈත් වී, BTC/ETH liquidity cycles, spot accumulation සහ strict futures position sizing පද්ධතියක් ගොඩනඟන්න.',
        isPublished: true,
        modules: [
          {
            id: 'mod_cr_1',
            title: '01 — Bitcoin Cycles & Market Regimes',
            dripDays: 0,
            requirePrevQuiz: false,
            lessons: [
              {
                id: 'lsn_cr_101',
                title: 'Halving Cycles, BTC.D & Total Market Cap',
                duration: '26:30',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_CR_101_RVACADEMY/view',
                gdriveFileId: '1DEMO_CR_101_RVACADEMY',
                pdfTitle: 'Crypto Cycle Playbook.pdf',
                pdfUrl: '#pdf-crypto-cycles',
                summary: 'How capital rotates from BTC → ETH → Large Caps → Mid Caps.',
                quiz: []
              },
              {
                id: 'lsn_cr_102',
                title: 'Spot vs Perpetual Futures Risk Rules',
                duration: '21:12',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_CR_102_RVACADEMY/view',
                gdriveFileId: '1DEMO_CR_102_RVACADEMY',
                pdfTitle: 'Liquidation & Margin Guide.pdf',
                pdfUrl: '#pdf-liquidation',
                summary: 'Understanding funding rates, open interest, and isolated margin.',
                quiz: []
              }
            ]
          },
          {
            id: 'mod_cr_2',
            title: '02 — Execution, Security & Wallets',
            dripDays: 0,
            requirePrevQuiz: false,
            lessons: [
              {
                id: 'lsn_cr_201',
                title: 'Portfolio Rebalancing & Exit Plans',
                duration: '25:45',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_CR_201_RVACADEMY/view',
                gdriveFileId: '1DEMO_CR_201_RVACADEMY',
                pdfTitle: 'Profit Taking Matrix.pdf',
                pdfUrl: '#pdf-profit-matrix',
                summary: 'Removing greed with systematic DCA-out tiers.',
                quiz: []
              }
            ]
          }
        ]
      },
      {
        id: 'crs_combo',
        slug: 'rv-quant-combo-mastery',
        title: 'Complete Quant Combo',
        titleSi: 'Forex + Crypto සම්පූර්ණ Mastery පැකේජය',
        track: 'combo',
        badge: 'BEST VALUE • SAVE 25%',
        priceLkr: 45000,
        priceUsd: 155,
        subtitle: 'Both Forex & Crypto Tracks + Live Q&A + Custom Tools + Affiliate Hub.',
        description: 'Forex සහ Crypto tracks දෙකම, live Zoom sessions, proprietary RV software tools, සහ Affiliate Hub access එකම පැකේජයකින්.',
        isPublished: true,
        modules: [
          {
            id: 'mod_cb_1',
            title: '01 — Cross-Asset Macro & Capital Allocation',
            dripDays: 0,
            requirePrevQuiz: false,
            lessons: [
              {
                id: 'lsn_cb_101',
                title: 'DXY, Yields, Equities & Crypto Correlation',
                duration: '31:00',
                gdriveUrl: 'https://drive.google.com/file/d/1DEMO_CB_101_RVACADEMY/view',
                gdriveFileId: '1DEMO_CB_101_RVACADEMY',
                pdfTitle: 'Cross-Asset Matrix.pdf',
                pdfUrl: '#pdf-cross-asset',
                summary: 'Connecting central bank policy with EUR/USD, Gold, and BTC.',
                quiz: []
              }
            ]
          }
        ]
      }
    ],

    users: [
      {
        id: 'usr_admin',
        studentCode: 'RVA0001',
        fullName: 'RV Admin',
        email: 'admin@rvacademy.lk',
        phone: '+94 77 123 4567',
        password: 'admin123',
        role: 'admin',
        status: 'active',
        mustChangePassword: false,
        enrolledCourseIds: ['crs_forex', 'crs_crypto', 'crs_combo'],
        completedLessonIds: [],
        referredBy: null,
        customCommissionRate: null,
        activeDeviceId: 'dev_admin_web',
        activeDeviceInfo: 'Chrome / Windows 11',
        lastLoginAt: '2026-12-24T00:45:00+05:30',
        lastIp: '112.134.18.42',
        expiryDate: '2030-12-31',
        bankDetails: 'Commercial Bank | 8001234567',
        usdtAddress: '',
        receipts: []
      },
      {
        id: 'usr_std_1',
        studentCode: 'RVA0042',
        fullName: 'Kasun Perera',
        email: 'kasun@example.com',
        phone: '+94 71 456 7890',
        password: 'student123',
        role: 'student',
        status: 'active',
        mustChangePassword: false,
        enrolledCourseIds: ['crs_forex', 'crs_crypto'],
        completedLessonIds: ['lsn_fx_101', 'lsn_fx_102', 'lsn_cr_101'],
        referredBy: null,
        customCommissionRate: null,
        activeDeviceId: null,
        activeDeviceInfo: 'Chrome / Android Mobile',
        lastLoginAt: '2026-12-23T21:10:00+05:30',
        lastIp: '175.157.44.10',
        expiryDate: '2027-12-24',
        bankDetails: 'Sampath Bank | 104455667788 | Maharagama',
        usdtAddress: 'TRC20: TKasunDemo99x88y77z66',
        receipts: [
          { id: 'REC-2026-042', date: '2026-10-12', course: 'Complete Quant Combo', amount: 45000, method: 'Bank Transfer', status: 'Paid' }
        ]
      },
      {
        id: 'usr_std_2',
        studentCode: 'RVA0043',
        fullName: 'Nethmi Fernando',
        email: 'nethmi@example.com',
        phone: '+94 76 333 2211',
        password: 'temp123',
        role: 'student',
        status: 'active',
        mustChangePassword: true,
        enrolledCourseIds: ['crs_forex'],
        completedLessonIds: ['lsn_fx_101', 'lsn_fx_102', 'lsn_fx_201', 'lsn_fx_202'],
        referredBy: 'RVA0042',
        customCommissionRate: null,
        activeDeviceId: 'dev_nethmi_mac',
        activeDeviceInfo: 'Safari / macOS',
        lastLoginAt: '2026-12-23T18:30:00+05:30',
        lastIp: '203.94.71.15',
        expiryDate: '2027-11-18',
        bankDetails: 'HNB | 004020334455 | Kandy',
        usdtAddress: '',
        receipts: [
          { id: 'REC-2026-043', date: '2026-11-18', course: 'Forex Institutional Track', amount: 28000, method: 'Bank Transfer', status: 'Paid' }
        ]
      },
      {
        id: 'usr_std_3',
        studentCode: 'RVA0044',
        fullName: 'Dilshan Silva',
        email: 'dilshan@example.com',
        phone: '+94 77 998 1122',
        password: 'temp123',
        role: 'student',
        status: 'active',
        mustChangePassword: false,
        enrolledCourseIds: ['crs_combo'],
        completedLessonIds: ['lsn_cb_101'],
        referredBy: 'RVA0042',
        customCommissionRate: 25,
        activeDeviceId: 'dev_dilshan_pc',
        activeDeviceInfo: 'Edge / Windows 10',
        lastLoginAt: '2026-12-22T14:20:00+05:30',
        lastIp: '112.135.90.3',
        expiryDate: '2027-12-01',
        bankDetails: 'Commercial Bank | 8099887766 | Galle',
        usdtAddress: '',
        receipts: [
          { id: 'REC-2026-044', date: '2026-12-01', course: 'Complete Quant Combo', amount: 45000, method: 'USDT TRC20', status: 'Paid' }
        ]
      }
    ],

    leads: [
      {
        id: 'lead_1',
        fullName: 'Ravindu Jayasinghe',
        email: 'ravindu@example.com',
        phone: '+94 70 222 8899',
        courseId: 'crs_combo',
        courseName: 'Complete Quant Combo',
        referralCode: 'RVA0042',
        paymentMethod: 'Bank Transfer',
        status: 'payment_done',
        createdAt: '2026-12-23T19:45:00+05:30'
      },
      {
        id: 'lead_2',
        fullName: 'Tharushi Wijesekera',
        email: 'tharushi@example.com',
        phone: '+94 77 544 3311',
        courseId: 'crs_crypto',
        courseName: 'Crypto Cycles & Liquidity',
        referralCode: '',
        paymentMethod: 'USDT TRC20',
        status: 'pending',
        createdAt: '2026-12-23T11:15:00+05:30'
      }
    ],

    qna: [
      {
        id: 'qna_1',
        source: 'lesson',
        senderName: 'Kasun Perera (RVA0042)',
        senderEmail: 'kasun@example.com',
        lessonId: 'lsn_fx_201',
        lessonTitle: 'Asian Range & London Manipulation',
        subject: 'Killzone Timing in Sri Lanka (IST)',
        message: 'London Open sweep එක IST වේලාවෙන් හරියටම බලන්නේ කීයටද Daylight Saving මාරු වුණාම?',
        reply: 'Standard time (Winter) වලදී London open 1:30 PM IST. Summer (DST) වලදී 12:30 PM IST. Student Tools page එකේ live session clock එක check කරන්න.',
        status: 'answered',
        createdAt: '2026-12-21T16:10:00+05:30'
      },
      {
        id: 'qna_2',
        source: 'contact',
        senderName: 'Chamara Bandara',
        senderEmail: 'chamara@example.com',
        lessonId: '',
        lessonTitle: '',
        subject: 'Installment Payment Option?',
        message: 'Complete Quant Combo එකට කොටස් දෙකකින් ගෙවන්න පුළුවන්ද? පළමු වාරිකය ගෙවලා පටන් ගන්න පුළුවන්ද?',
        reply: '',
        status: 'open',
        createdAt: '2026-12-23T22:05:00+05:30'
      }
    ],

    announcements: [
      {
        id: 'ann_1',
        title: 'Weekly Live Q&A — London/NY Chart Review',
        message: 'මේ සතියේ සෙනසුරාදා රාත්‍රී 8:00 IST ට EUR/USD, XAU/USD සහ BTC/USDT charts live review කරනවා. ඔබේ journal questions ලෑස්ති කරගෙන එන්න.',
        category: 'live',
        liveLink: 'https://zoom.us/j/99900011122',
        liveDatetime: '2026-12-26T20:00:00+05:30',
        isActive: true,
        createdAt: '2026-12-23T09:00:00+05:30'
      },
      {
        id: 'ann_2',
        title: 'New Risk Calculator v2.1 Uploaded',
        message: 'Tools & Resources පිටුවේ Software Downloads යටතේ අලුත් MT5 Lot Size utility එක update කරලා තියෙනවා.',
        category: 'notice',
        liveLink: '',
        liveDatetime: '',
        isActive: true,
        createdAt: '2026-12-20T14:30:00+05:30'
      }
    ],

    softwareDownloads: [
      {
        id: 'sw_1',
        name: 'RV Risk Engine (MT5 EA Utility)',
        version: 'v2.1',
        platform: 'Windows / MT5',
        category: 'software',
        description: 'Auto-calculates exact lot size from your stop-loss distance and % risk directly on MetaTrader 5.',
        downloadUrl: 'https://drive.google.com/drive/folders/RV_DEMO_SOFTWARE_MT5'
      },
      {
        id: 'sw_2',
        name: 'RV Quant Trading Journal (Excel + Notion)',
        version: 'v3.0',
        platform: 'Excel / Notion / PDF',
        category: 'journal',
        description: 'Equity curve tracker, win-rate by session, RR expectancy math, and emotional mistake log.',
        downloadUrl: 'https://drive.google.com/drive/folders/RV_DEMO_JOURNAL_TEMPLATE'
      },
      {
        id: 'sw_3',
        name: 'RV Session Killzones Indicator',
        version: 'v1.4',
        platform: 'TradingView / PineScript',
        category: 'indicator',
        description: 'Clean Asian / London / New York session boxes without chart clutter.',
        downloadUrl: 'https://drive.google.com/drive/folders/RV_DEMO_INDICATOR_TV'
      }
    ],

    affiliateClicks: {
      RVA0042: 148,
      RVA0043: 19,
      RVA0044: 42
    },

    affiliateSales: [
      {
        id: 'aff_1',
        referrerCode: 'RVA0042',
        buyerName: 'Nethmi Fernando',
        courseName: 'Forex Institutional Track',
        saleAmount: 28000,
        commissionRate: 15,
        commissionAmount: 4200,
        status: 'approved',
        fraudFlag: false,
        fraudReason: '',
        createdAt: '2026-11-18T12:00:00+05:30'
      },
      {
        id: 'aff_2',
        referrerCode: 'RVA0042',
        buyerName: 'Dilshan Silva',
        courseName: 'Complete Quant Combo',
        saleAmount: 45000,
        commissionRate: 15,
        commissionAmount: 6750,
        status: 'approved',
        fraudFlag: false,
        fraudReason: '',
        createdAt: '2026-12-01T15:30:00+05:30'
      },
      {
        id: 'aff_3',
        referrerCode: 'RVA0044',
        buyerName: 'Test Self Buyer',
        courseName: 'Forex Institutional Track',
        saleAmount: 28000,
        commissionRate: 25,
        commissionAmount: 7000,
        status: 'pending',
        fraudFlag: true,
        fraudReason: 'Same IP / Device fingerprint detected as referrer',
        createdAt: '2026-12-22T09:15:00+05:30'
      }
    ],

    payoutRequests: [
      {
        id: 'pay_1',
        studentCode: 'RVA0042',
        studentName: 'Kasun Perera',
        amount: 5500,
        method: 'bank',
        accountDetails: 'Sampath Bank | 104455667788 | Maharagama',
        status: 'pending',
        receiptRef: '',
        requestedAt: '2026-12-22T20:00:00+05:30'
      }
    ],

    auditLogs: [
      {
        id: 'log_1',
        actorCode: 'RVA0001',
        actorName: 'RV Admin',
        action: 'COURSE_UPDATED',
        severity: 'info',
        details: 'Published RV Risk Engine v2.1 download link in Tools & Resources.',
        ip: '112.134.18.42',
        createdAt: '2026-12-23T15:00:00+05:30'
      },
      {
        id: 'log_2',
        actorCode: 'RVA0044',
        actorName: 'Dilshan Silva',
        action: 'MULTI_IP_ALERT',
        severity: 'warning',
        details: 'Attempted login from 4 different IP locations within 24 hours.',
        ip: '112.135.90.3',
        createdAt: '2026-12-22T14:25:00+05:30'
      },
      {
        id: 'log_3',
        actorCode: 'RVA0044',
        actorName: 'Dilshan Silva',
        action: 'SELF_REFERRAL_FLAG',
        severity: 'danger',
        details: 'Affiliate sale aff_3 flagged automatically for matching IP fingerprint.',
        ip: '112.135.90.3',
        createdAt: '2026-12-22T09:16:00+05:30'
      }
    ]
  };
}

export function createCleanEmptyDB(keepAdmin = null) {
  const adminUser = keepAdmin ? { ...keepAdmin } : {
    id: 'usr_admin',
    studentCode: 'RVA0001',
    fullName: 'RV Admin',
    email: 'admin@rvacademy.lk',
    phone: '+94 76 545 0055',
    password: 'admin123',
    role: 'admin',
    status: 'active',
    mustChangePassword: false,
    enrolledCourseIds: [],
    completedLessonIds: [],
    referredBy: null,
    customCommissionRate: null,
    activeDeviceId: null,
    activeDeviceInfo: '',
    lastLoginAt: new Date().toISOString(),
    lastIp: '—',
    expiryDate: '2030-12-31',
    bankDetails: '',
    usdtAddress: '',
    receipts: []
  };

  const currentSettings = (() => {
    try {
      const raw = JSON.parse(localStorage.getItem(APP_CONFIG.STORAGE_KEY) || '{}');
      return raw.settings || null;
    } catch {
      return null;
    }
  })();

  return {
    settings: currentSettings || {
      tier1Rate: 15,
      tier2Rate: 20,
      tier3Rate: 25,
      tier2Threshold: 5,
      tier3Threshold: 12,
      holdDays: 14,
      minPayoutLkr: 5000,
      maxDevices: 1,
      maintenanceMode: false,
      whatsappNumber: APP_CONFIG.whatsappNumber,
      bankDetails: '',
      usdtAddress: ''
    },
    courses: [
      {
        id: 'crs_forex',
        slug: 'forex-institutional-track',
        title: 'Forex Institutional Track',
        titleSi: 'ෆොරෙක්ස් Macro, Sessions & Liquidity පාඨමාලාව',
        track: 'forex',
        badge: 'FOREX TRACK',
        priceLkr: 28000,
        priceUsd: 95,
        subtitle: 'London/NY Sessions, Market Structure, Risk Engine & Execution.',
        description: '',
        isPublished: true,
        modules: []
      },
      {
        id: 'crs_crypto',
        slug: 'crypto-cycles-liquidity',
        title: 'Crypto Cycles & Liquidity',
        titleSi: 'ක්‍රිප්ටෝ Cycles, Spot Portfolio & Futures Risk',
        track: 'crypto',
        badge: 'CRYPTO TRACK',
        priceLkr: 32000,
        priceUsd: 110,
        subtitle: 'BTC Dominance, Altcoin Cycles, Funding Rates & On-Chain Logic.',
        description: '',
        isPublished: true,
        modules: []
      },
      {
        id: 'crs_combo',
        slug: 'rv-quant-combo-mastery',
        title: 'Complete Quant Combo',
        titleSi: 'Forex + Crypto සම්පූර්ණ Mastery පැකේජය',
        track: 'combo',
        badge: 'BEST VALUE',
        priceLkr: 45000,
        priceUsd: 155,
        subtitle: 'Both Forex & Crypto Tracks + Live Q&A + Tools.',
        description: '',
        isPublished: true,
        modules: []
      }
    ],
    users: [adminUser],
    leads: [],
    qna: [],
    announcements: [],
    softwareDownloads: [],
    affiliateClicks: {},
    affiliateSales: [],
    payoutRequests: [],
    auditLogs: [
      {
        id: uid('log'),
        actorCode: adminUser.studentCode,
        actorName: adminUser.fullName,
        action: 'DEMO_DATA_CLEARED',
        severity: 'info',
        details: 'All demo data cleared. Academy initialized with clean state.',
        ip: '—',
        createdAt: new Date().toISOString()
      }
    ]
  };
}

export function loadDB() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDB();
      saveDB(seed);
      return seed;
    }
    return JSON.parse(raw);
  } catch (e) {
    const seed = createSeedDB();
    saveDB(seed);
    return seed;
  }
}

export function saveDB(db) {
  localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(db));
  schedulePushToSupabase(db);
}

export function addAuditLog(action, details, severity = 'info', actor = null) {
  const db = loadDB();
  db.auditLogs.unshift({
    id: uid('log'),
    actorCode: actor?.studentCode || 'SYSTEM',
    actorName: actor?.fullName || 'System',
    action,
    severity,
    details,
    ip: '112.134.' + Math.floor(Math.random() * 200) + '.' + Math.floor(Math.random() * 250),
    createdAt: new Date().toISOString()
  });
  db.auditLogs = db.auditLogs.slice(0, 120);
  saveDB(db);
}

export function getAllLessonsForCourse(course) {
  const list = [];
  if (!course) return list;
  for (const mod of course.modules || []) {
    for (const lsn of mod.lessons || []) {
      list.push({ ...lsn, moduleId: mod.id, moduleTitle: mod.title });
    }
  }
  return list;
}

export function getStudentProgress(user, db) {
  const enrolled = (db.courses || []).filter(c => (user.enrolledCourseIds || []).includes(c.id));
  let total = 0;
  let done = 0;
  const completedSet = new Set(user.completedLessonIds || []);
  for (const c of enrolled) {
    const lessons = getAllLessonsForCourse(c);
    total += lessons.length;
    done += lessons.filter(l => completedSet.has(l.id)).length;
  }
  return {
    totalLessons: total,
    completedLessons: done,
    percent: total > 0 ? Math.round((done / total) * 100) : 0
  };
}

export function getCommissionTierRate(user, db) {
  if (user.customCommissionRate !== null && user.customCommissionRate !== undefined && user.customCommissionRate !== '') {
    return Number(user.customCommissionRate);
  }
  const confirmed = (db.affiliateSales || []).filter(
    s => s.referrerCode === user.studentCode && (s.status === 'approved' || s.status === 'paid')
  ).length;
  if (confirmed >= (db.settings.tier3Threshold || 12)) return Number(db.settings.tier3Rate || 25);
  if (confirmed >= (db.settings.tier2Threshold || 5)) return Number(db.settings.tier2Rate || 20);
  return Number(db.settings.tier1Rate || 15);
}

export function captureReferralFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  if (ref && /^[A-Za-z0-9_-]{3,20}$/.test(ref)) {
    const code = ref.toUpperCase();
    localStorage.setItem(APP_CONFIG.REF_KEY, code);
    const db = loadDB();
    db.affiliateClicks[code] = (db.affiliateClicks[code] || 0) + 1;
    saveDB(db);
    if (isSupabaseConfigured()) {
      sbInsert('affiliate_clicks', {
        referral_code: code,
        landing_path: window.location.pathname
      }).catch(() => {});
    }
    return code;
  }
  return localStorage.getItem(APP_CONFIG.REF_KEY) || '';
}

export function getSavedReferral() {
  return localStorage.getItem(APP_CONFIG.REF_KEY) || '';
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.SESSION_KEY);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    const db = loadDB();
    const user = db.users.find(u => u.id === sess.userId);
    if (!user) return null;
    return { user, session: sess };
  } catch {
    return null;
  }
}

export function logoutUser(reason = '') {
  localStorage.removeItem(APP_CONFIG.SESSION_KEY);
  const path = window.location.pathname.includes('/student/') || window.location.pathname.includes('/admin/')
    ? '../login.html'
    : 'login.html';
  window.location.href = reason ? `${path}?reason=${encodeURIComponent(reason)}` : path;
}
