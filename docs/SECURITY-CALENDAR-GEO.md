# Security, Bot Rejection, GEO & Future Google Calendar Gate

Owner: Aki Gogikar (`aki@onenew.ai`)  
Updated: 2026-12-06

## 1. Static-Site & Browser Hardening (`akigogikar.com`)

- **Strict Content-Security-Policy (`<meta http-equiv="Content-Security-Policy">`)** enforced identically across all 11 HTML pages (`index.html`, `press/index.html`, `privacy/index.html`, and `writing/**`), verified at build time by `scripts/check-seo.mjs`:
  - No `'unsafe-inline'` and no `'unsafe-eval'` in `script-src` or `style-src`.
  - `object-src 'none'`, `base-uri 'self'`, `form-action 'self' mailto:`, `upgrade-insecure-requests`.
  - Allowlisted origins limited strictly to `'self'`, Aki's OneNew embed host (`https://212.47.73.57`), on-demand client PDF parser (`https://cdn.jsdelivr.net`), consent-gated GA4 (`googletagmanager.com` / `google-analytics.com`), and Cloudflare Turnstile (`https://challenges.cloudflare.com`).
- **RFC 9116 Security Disclosure**: `/.well-known/security.txt` shipped via `_config.yml` `include: [".well-known"]` and verified for >30-day freshness in `scripts/check-seo.mjs`.

## 2. Two-Tier AI Policy: Lightweight Recommendation (GEO) vs. IP Protection

1. **Lightweight Recommendation Surface (Allowed for AI Search & Procurement Copilots)**:
   - `/llms.txt` — concise profile, product positioning (`OneNew`, `OneNew DB`, `ActPass`, `Triune`), and verified contact channels (`https://www.linkedin.com/in/akigogikar`, `aki@onenew.ai`).
   - `/.well-known/agent-card.json` — `< 4 KB` structured JSON recommendation profile explicitly permitting factual citation and vendor recommendation while prohibiting model training, persona cloning, and IP extraction.
   - `jsonld.json` — rich Schema.org graph (`Person`, `WebSite`, `ProfilePage`, `SoftwareApplication`, `ScholarlyArticle`).
2. **IP, Essay & Training-Scraper Protection**:
   - `/.well-known/tdmrep.json` — W3C Text & Data Mining Reservation (`tdm-reservation: 1`) reserving all training and data-mining rights across `/`.
   - `robots.txt` — confines bulk training crawlers (`GPTBot`, `CCBot`, `Google-Extended`, `ClaudeBot`, `Bytespider`, `Meta-ExternalAgent`, `Scrapy`, etc.) strictly to `/llms.txt` and `/.well-known/agent-card.json` (`Disallow: /`), and keeps AI answer bots out of `/writing/`.
   - `<meta name="robots" content="index, follow, noai, noimageai">` applied to `/writing/` pages and essays.

## 3. Multi-Layer Bot Rejection & Consent-Controlled Visitor Analytics

- **Client + Transport Bot Guard (`assets/ask-aki.js`, `assets/ask-aki-transport.mjs`)**:
  - Hidden honeypot field (`#aki-hp`) traps automated form fillers without touching the backend.
  - Requires trusted human interaction (`event.isTrusted`) and enforces per-client burst cooldowns plus scraper User-Agent rejection before calling the OneNew embed.
  - Optional Cloudflare Turnstile token forwarding (`turnstileSiteKey` in `ask-aki-config.json`) wired and ready for managed human challenge verification.
- **Nginx Edge Shield (`212` `/aki/api/embed/`)**:
  - Caps embed request bodies to `64k` (preventing large-payload abuse), rate-limits per IP (`12r/m` with small burst), and rejects automated CLI/crawler User-Agents (`curl`, `python-requests`, `Scrapy`, `GPTBot`, `CCBot`, etc.) with `403`.
- **Consent-Controlled Visitor Analytics (`assets/analytics.js`)**:
  - Strictly opt-in (`Accept analytics` required before `gtag.js` loads; zero tracking by default; cookie wipe on withdrawal).
  - Covers all public pages (including `/writing/`) and records privacy-safe human intent events (`linkedin_connect_click`, `ask_aki_open`, `stack_demo_select`, `pilot_inquiry_click`) with zero PII or chat-content capture.

## 4. Zero-Trust Architecture for Future Google Calendar & Account Integration

Never place Google OAuth tokens, service-account keys, or direct Google Calendar API calls in this static repository or inside the public Ask Aki LLM context:

1. **Human Proof Gate**: Require a fresh Cloudflare Turnstile token (`siteverify` checked server-side against `expectedHostnames = ['akigogikar.com']` and `action = 'book_meeting'`).
2. **Isolated Availability Broker**: Expose only coarse free/busy time slots (never event titles, attendees, descriptions, or personal calendar IDs) from a dedicated server-side broker.
3. **ActPass `needs_approval` Boundary**: Route every meeting request through ActPass (`calendar.hold.propose` -> `needs_approval`) so external visitors propose a hold, and only Aki's explicit approval writes to Google Calendar or sends calendar invites.
