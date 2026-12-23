# RV Academy — Trading Website, Student LMS & Admin Panel

A bilingual (**Sinhala + English**) Forex & Crypto trading education platform built with **HTML5, CSS3, Vanilla JS (ES6 Modules)** and ready for **Supabase (PostgreSQL)** — with zero build step required.

## Design Systems
- **Public Site (`Quant Blueprint Light`)**: `#F6F5F1` paper grid, `#FFFFFF` cards, `#DDDAD2` borders, `#0F4C81` Forex Cobalt, `#E0531F` Crypto Signal Orange, `#0E131A` + `#E5A93C` Dark Terminal Calculator.
- **Student LMS & Admin (`Obsidian Terminal Dark`)**: `#0B0E13` background, `#121720` surface, `#222B3A` borders, `#E5A93C` Amber, `#10B981` Emerald, `#F43F5E` Coral.
- **Typography**: `'Space Grotesk', 'Noto Sans Sinhala', sans-serif` (`line-height: 1.7`) + `'JetBrains Mono'` (`tabular-nums`).

## Pages Included
### Public Site (8)
- `index.html` — Home Page (Sticky Nav + Ticker, Hero with Animated Equity Curve, Market Tracks Bento, Roadmap 01→04, Dark Terminal Risk Calculator, Enrollment CTA & Disclaimer)
- `courses.html` — Courses, Syllabus Accordion & Enroll/WhatsApp Payment Modal (with auto `?ref=` capture)
- `about.html` — Mission, Mentor Profile, Trading Philosophy & Who It's For
- `contact.html` — Contact Form (synced to Admin Inbox), WhatsApp Direct & FAQ
- `legal.html` — Tabbed Legal Policies (Terms, Privacy, Refund, Anti-Piracy, Affiliate, Risk Disclaimer)
- `login.html` — Unified Student & Admin Login (no public sign-up)
- `404.html` — Branded Error Page
- `robots.txt` & `sitemap.xml` — SEO Ready

### Student LMS (6)
- `student/dashboard.html` — Progress, Courses, Announcements & Live Zoom Countdown
- `student/player.html` — Google Drive Embed Player, Moving Watermark, Pop-out Shield, Blur Protection, Playlist, Mark Complete, Quiz, PDF Notes & Lesson Q&A
- `student/tools.html` — Risk Calculator, Live Session Clocks, Pre-Trade Checklist & Admin-Synced Software Downloads
- `student/affiliate.html` — Referral Link, Marketing Caption, Clicks/Leads/Sales, Tier %, Referred Students List & Payout Requests
- `student/certificate.html` — Auto-unlocks at 100% progress with Verify ID & PDF Print
- `student/profile.html` — First-login Password Change, Device Info & Payment Receipts

### Admin Panel (8)
- `admin/dashboard.html` — KPIs, SVG Revenue Chart, Action Alerts & Recent Leads
- `admin/students.html` — Manual Student Provisioning, Search/Filter, Suspend, Reset Device & Reset Password
- `admin/courses.html` — Course/Lesson CRUD, Google Drive `FILE_ID` Extractor, **Software Downloads Manager** & Auto-Sync
- `admin/affiliates.html` — Leaderboard, Custom Rate Override, Fraud Flag Review & Payout Approvals
- `admin/qna.html` — Unified Lesson Q&A + Contact Inbox
- `admin/announcements.html` — Notices & Live Zoom Sessions
- `admin/audit.html` — Security & Activity Logs
- `admin/settings.html` — Affiliate Tiers, Hold Period, Min Payout, Bank/USDT Details, Max Devices & Maintenance Mode

## Demo Credentials (Local Mode)
Because ES6 modules require HTTP(S), open the folder with **VS Code Live Server** or `npx serve .`:
- **Admin**: `admin@rvacademy.lk` / `admin123`
- **Student**: `RVA0042` / `student123`
- **First-Login Student (forces password change)**: `RVA0043` / `temp123`

## GitHub Pages Deployment
This project is **100% GitHub Pages ready** (all links/assets use relative paths and `.nojekyll` is included).

1. Create a GitHub repository (e.g. `rv-academy`) and push all files in this folder to the `main` branch.
2. Go to **Repository → Settings → Pages**.
3. Under **Build and deployment**, set **Source** to `Deploy from a branch`, select `main` and `/ (root)`, then click **Save**.
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/` (or your custom domain).

> Note: Public UI never displays any Admin Login links or hints — entering the authorized account credentials inside `login.html` automatically routes to the correct dashboard.

## Connecting to Supabase
1. Run `supabase/schema.sql` in your Supabase SQL Editor.
2. Add your `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `assets/js/config.js`.
3. Update `APP_CONFIG.whatsappNumber` to your real admin WhatsApp number.

