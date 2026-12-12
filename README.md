# Ideastone Technologies corporate website

A local review build from the supplied corporate website brief. It uses the supplied company logo, public email `info@ideastone.in` and phone `+91 73396 76107`.

The repository contains the website source. The review preview runs locally. See the hosting and deployment section for production setup.

## Run locally

Requires Node.js 24 or newer and npm. Node's built-in SQLite module is used for durable enquiry storage.

```sh
npm ci
npm run build
npm start
```

Open `http://localhost:4173`. For live frontend development use `npm run dev` instead. The same Node server owns the website and API; there is no separate frontend/backend port to configure.

Without SMTP credentials, enquiries are saved and both emails remain in a durable pending outbox. The UI confirms storage, never email delivery. **Do not use the unconfigured review server to collect real customer enquiries.**

Copy `.env.example` to `.env` when configuring a private environment. Keep `.env`, databases, exports and backups out of Git. The default database directory is `.data/` and is ignored.

## Website

- Home, About us, What we do and 14 focused service pages grouped into software and business systems, AI services, and hardware and fabrication.
- Products, IdeaERP and CRM pages with clearly labelled workflow illustrations.
- Industries with keyboard-operable use-case tabs; Innovation and Contact.
- Universal enquiry form: name, email, phone and requirement. Country code defaults to +91 and includes a custom international code option. Service context is set by the CTA.
- The homepage opens with business software, AI and automation, hardware and firmware, and 3D printing. Four illustrated chapters show concrete workflow examples and link to the matching service, product or quote pages. On desktop the artwork stays in view as the chapters change. On narrow screens the illustrations stay with their chapters. The industry workflow uses blue, amber, teal and lavender diamonds.
- The four homepage tiles run original 3D workflow loops on one shared WebGL canvas. Visitors can pause and resume the scenes. The renderer stops while the tiles are offscreen, and static illustrations are available for reduced-motion settings and browsers without WebGL.
- What we do has animated jump links and staggered card entrances. In supporting browsers the page fades in place, with a stationary header and a shared icon for service details. The browser-tab icon uses the orange diamond from the supplied logo.
- The AI voice service page has a separate scroll demonstration for the call, booking and summary. Visitors can play, pause, skip or choose a step. Reduced-motion users see static capability diagrams and can navigate the voice demonstration by step. Supporting browsers crossfade same-origin page navigation.
- The 3D printing service has a quote form with guidance on dimensions, use, materials, quantity and lead time.
- Self-hosted Manrope fonts; no remote image/font requests at runtime.
- Review pages are `noindex`. Server-rendered page-specific title and description, organization structured data, configured canonical URLs, and an opt-in production sitemap are included. Main page content is rendered by React in the browser; a no-JavaScript contact alternative is included.

## Enquiry reliability

`POST /api/enquiries` validates all fields again, normalises the phone, bounds input size, checks same-origin requests, uses rate limits and a honeypot, and saves using parameterised SQLite statements. A single transaction creates:

1. A lead with a unique `IDE-YYYYMMDD-…` reference and attribution.
2. A team notification outbox entry.
3. A customer acknowledgement outbox entry.

A browser-generated idempotency key makes retries return the original reference. A changed payload under an existing key is rejected instead of overwriting a lead. The UI preserves input on network/validation failures, locks controls while saving, and only shows success after a server-confirmed reference.

The server flushes the email outbox immediately after a save and every 30 seconds. Failures use exponential backoff; after five attempts they stay marked `failed` for operator recovery. Without SMTP configuration, messages stay pending. SMTP delivery is at-least-once; stable message IDs help deduplication, but email delivery cannot be guaranteed exactly once. Monitor failures rather than relying on inbox notifications alone.

The configured team mailbox is the initial routing queue. Service, status, owner, notes and follow-up fields are present. There are no invented team members or assignments. A staff member must own the queue and assign/follow up on enquiries.

## Private lead operations

There is deliberately no public HTTP route for reading or exporting leads. Operators use this CLI on the trusted host, with OS access to the private data directory:

```sh
npm run leads -- list
npm run leads -- show IDE-YYYYMMDD-REFERENCE
npm run leads -- outbox
npm run leads -- retry IDE-YYYYMMDD-REFERENCE
npm run leads -- assign IDE-YYYYMMDD-REFERENCE 'Sales owner'
npm run leads -- status IDE-YYYYMMDD-REFERENCE 'Contacted'
npm run leads -- follow-up IDE-YYYYMMDD-REFERENCE 2026-12-01
npm run leads -- export /absolute/private/path/enquiries.csv
npm run leads -- delete IDE-YYYYMMDD-REFERENCE
npm run leads -- purge-events
```

An export must be outside this source checkout, refuses to overwrite an existing file, is written with private permissions, and guards against spreadsheet formula injection. CLI access is recorded in the audit table. Deleting a lead also deletes its queued messages. `purge-events` removes events older than 90 days; schedule it under the approved retention policy. Restrict OS access, encrypt the host/storage and separately protect any backups/exports. A deletion request may also require action on retained backups and mailboxes.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP listen port, default 4173 |
| `HOST` | Bind address, default 127.0.0.1; use 0.0.0.0 behind a container/reverse proxy |
| `DATA_DIR` | Private, persistent SQLite directory; default `.data` |
| `APP_ORIGIN` | Public HTTPS origin without trailing slash; mandatory for production |
| `NODE_ENV` | Set `production` only with working origin and mail settings |
| `LEAD_TO` | Team routing mailbox, owner supplied `info@ideastone.in` |
| `EMAIL_FROM` | Verified sender address/name for the mail provider |
| `SMTP_HOST` | Mail service hostname |
| `SMTP_PORT` | SMTP port, default 587 |
| `SMTP_SECURE` | `true` for implicit TLS, usually port 465; `false` for STARTTLS on 587 |
| `SMTP_USER` / `SMTP_PASSWORD` | Mail service credentials; never put them in browser code |
| `MAIL_MESSAGE_DOMAIN` | Domain for stable outbound Message-IDs, default sample `ideastone.in` |
| `PUBLIC_INDEXING` | `false` for review; `true` enables indexing and sitemap after launch approval |

Production startup requires an HTTPS `APP_ORIGIN`, `SMTP_HOST`, `EMAIL_FROM` and `LEAD_TO`. This detects missing configuration, not valid credentials; real delivery tests are still required.

## Hosting and deployment

This is a **Node application with a persistent volume**, not a GitHub Pages-only site. Publishing source to GitHub will not make the enquiry backend work on static hosting.

1. Review/approve services, product wording and the privacy policy. Add genuine team/case-study evidence when supplied; no fake proof has been added.
2. Choose a Node 24 host with persistent disk and a single application instance. Set `DATA_DIR` to the private volume. For horizontal scaling, migrate the store/rate limits/outbox to a shared database and a claimed-job worker.
3. Configure HTTPS termination, `APP_ORIGIN`, the mail service and the owner mailbox. Verify SPF/DKIM/DMARC with your provider. Allow only the proxy to reach the application port; limit each real client at that proxy. The app intentionally ignores untrusted `X-Forwarded-For` headers.
4. Run `npm ci`, `npm run build`, `npm test`, and browser checks. The optional Dockerfile separates build dependencies from runtime dependencies and runs as a non-root user; supply the runtime environment and mount `/data` with correct ownership.
5. Submit a real desktop enquiry and a real mobile enquiry using controlled test contacts. Confirm the database reference, team delivery, customer acknowledgement, attribution and assigned owner. Review/retry failed outbox items.
6. Establish encrypted backups and a tested restore procedure; define retention/deletion rules and a daily untouched-lead review. Use a SQLite online backup tool (`sqlite3 .backup`) or a controlled application stop before copying the database; copying only a live WAL database file is unsafe.
7. After final approval, set `PUBLIC_INDEXING=true`. Verify `robots.txt`, `/sitemap.xml`, canonical origin, public contact information and live form delivery. Monitor `/api/health`, submission errors, database/disk health and outbox failures.

## Measurement and privacy

Optional first-party measurement is off by default. The first-visit cookie notice offers **Essential only** and **Allow measurement**. Visitors can revisit that choice through **Privacy choices**. The first-party `ideastone-measurement` cookie remembers the choice for up to 180 days. It uses `SameSite=Lax` and is set as `Secure` on HTTPS. Existing choices migrate from browser storage. An anonymous identifier is kept in the current tab only after opt-in and removed when measurement is turned off. The backend accepts predefined event names, page paths, service, device category and anonymous session ID. Contact details stay with the enquiry.

Enquiry attribution is separate from analytics: service, page, URL without query string, referrer origin, UTM source/medium/campaign and device are saved with the enquiry. Campaign context is kept in session storage while visitors navigate. No enquiry content is written to browser storage.

`page_view`, `service_view`, `product_view`, primary CTA, form view/start, validation failure and submission success/failure hooks are implemented. Qualified/proposal/won sales events and funnel reporting require the real operational process or CRM integration; do not equate form submissions with sales.

## Checks

```sh
npm test
npx playwright install chromium firefox webkit
npm run test:browser
# Select engines when one is unavailable on the host:
BROWSER_ENGINES=chromium,webkit npm run test:browser
npm audit
```

The browser runner starts an isolated temporary server/database, never uses production mail, exercises all 24 routes at all nine brief widths in Chromium, Firefox and WebKit, checks mobile navigation, keyboard tabs, consent, reduced motion, and real enquiry saves/retries on desktop and mobile. It captures major-page screenshots and runs axe WCAG A/AA checks in Chromium. Output defaults to ignored `test-results/`; set `QA_OUTPUT_DIR` for another destination. Temporary enquiry data is removed afterwards.

Tests are automated evidence, not a replacement for physical-device and assistive-technology checks. WebKit is engine coverage, not a claim that Safari was manually tested. Chromium coverage does not claim branded Microsoft Edge testing. See the delivered QA report for the actual run results and open launch items.

## Source map and credits

- `src/main.jsx`, `src/content.js`: corporate pages and shared page copy.
- `lib/services.mjs`: service descriptions shared by pages, metadata and enquiry validation.
- `src/Form.jsx`: universal enquiry state and accessible feedback.
- `src/CapabilityShowcase.jsx`, `src/capability-showcase.css`: homepage capability index, examples and chapter transitions.
- `src/capability-models.js`, `src/capability-motion.js`: procedural service models and their shared renderer. [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)
- `src/SoftwareDemo.jsx`: interactive workflow on the AI voice call automation page.
- `src/site-motion.js`, `src/site-motion.css`: section entries, page transitions and colour accents.
- `src/analytics.js`: opt-in event hooks and tab-scoped attribution.
- `lib/`: shared validation, SQLite store, mail worker and route metadata.
- `server.mjs`: same-origin HTTP application/API.
- `scripts/leads.mjs`: private operational recovery, routing and export.
- `scripts/browser-check.mjs`, `tests/`: isolated checks.
- Logo: supplied by Ideastone Technologies. Manrope: SIL Open Font License in `public/assets/FONT-LICENSE.txt`.
- The homepage review used Damir Sokolovsky’s Unslop skill at repository revision `620163e` (CC BY 4.0). It informed the restrained palette, workflow drawings and purposeful motion. [Unslop](https://github.com/heydamir/unslop)

## Static site (what GitHub Pages serves)

`www.ideastone.in` is served by GitHub Pages from `dist/`, built by `scripts/build-static.mjs`
(see `.github/workflows/pages.yml`). The pages are hand-written HTML, CSS and JavaScript in
`site/`, with GSAP for scroll motion and Three.js for the 3D diamond. The script adds the shared
content from `lib/` (services, FAQs, page titles) and writes one page per route.

```sh
APP_ORIGIN=https://www.ideastone.in PUBLIC_INDEXING=true node scripts/build-static.mjs
```

- `site/*.html` are the main pages. Service, product, innovation and privacy pages are generated
  from `lib/services.mjs` and `lib/pages.mjs` with the same header and footer.
- Links inside `site/` are relative so the folder opens directly in a browser. The build turns
  them into clean root URLs (`/about`, `/solutions/3d-printing`).
- With `VITE_FORM_ENDPOINT` set, the enquiry form posts to that endpoint. Without it, the form
  opens the visitor's mail app.

### Search and AI answer engines

- Every page carries its text in the HTML, so crawlers that do not run JavaScript read all of it.
- Every page has a plain-text Markdown twin at the same address with `.md` added
  (`/about.md`, `/solutions/3d-printing.md`), linked from the page head.
- `llms.txt` lists the Markdown twins. `llms-full.txt` holds the whole site in one text file.
- Each page has JSON-LD structured data, and a visible FAQ wherever it has FAQ structured data.
- The Markdown twins hold the same text people see. Do not serve AI agents different content.

The React app in `src/` and the Node server are the previous site and are no longer deployed.
