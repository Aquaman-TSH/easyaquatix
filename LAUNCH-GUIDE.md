# Launch Guide — EasyAquatix Website & Marketing Manager

Last updated: 2026-08-10

## Overview

There are **two separate applications** that must NOT be confused. They are unrelated codebases:

| App | Purpose | Location | Audience |
|---|---|---|---|
| **Marketing Manager** | Internal marketing tool (content queue, campaigns, AI agent, projects, calendar). Also called "TSH Project Marketing". | `C:\Dev\Project-Marketing` | Internal only |
| **EasyAquatix Website** | Public company site (shop, blog, product pages). | `C:\Users\toddhaf\Desktop\Claude ai\Projects\Aqualog\aquasentinel-web` | Public (deploys to the internet) |

## Port Map (THE critical knowledge)

The Marketing Manager runs TWO servers (Express API + Vite frontend). The EasyAquatix website is frontend-only (no API). They use **separate, non-overlapping ports** so both can run at the same time:

| App | Frontend (Vite) | API (Express) | API proxy |
|---|---|---|---|
| **Marketing Manager** | `http://localhost:3005` | `http://localhost:3001` | `/api` -> `localhost:3001` |
| **EasyAquatix Website** | `http://localhost:4105` | — | — |

> **Rule:** Never change these to overlap. If one app takes port 3005 and the other is also configured for 3005, the second one will silently jump to 3006 (or fail loudly), which looks like a broken or white screen.

---

## Launching the Marketing Manager (internal)

Location: `C:\Dev\Project-Marketing`

### Method A — recommended
```powershell
cd C:\Dev\Project-Marketing
npm run marketing
```
Starts both servers via `concurrently`:
- API: `http://localhost:3001`
- Frontend: `http://localhost:3005`

Open **http://localhost:3005** in the browser.

### Method B — double-click launcher
Double-click `start-dev.bat` in `C:\Dev\Project-Marketing`. It opens two terminal windows (API on 3001, Frontend on 3005). Close both windows to stop the servers.

### Method C — frontend only (no API)
```powershell
npm run dev
```
Starts Vite on 3005 only. Pages that fetch data (dashboard, projects, agent) will show errors because the API on 3001 is not running. Use this only for UI work.

---

## Launching the EasyAquatix Website (public)

Location: `C:\Users\toddhaf\Desktop\Claude ai\Projects\Aqualog\aquasentinel-web`

### Run locally (frontend only — no API)
```powershell
npm run dev
```
Starts Vite on 4105. Open **http://localhost:4105** in the browser.

### Deploying to production (unaffected by dev ports)
Merging a pull request into `master` publishes the site by itself (see the **Actions** tab on GitHub). To publish by hand instead:
```powershell
npm run deploy
```
Runs `vite build` and publishes `dist/` to Cloudflare Pages via Wrangler. Production does NOT use the dev ports (3001/3005/4105).

---

## Verifying everything is up

Check the listening ports:
```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3001,3005,4105 }
```

Expected result when BOTH apps are running:

| Port | Owner |
|---|---|
| 3001 | Marketing Manager API |
| 3005 | Marketing Manager frontend (Vite) |
| 4105 | EasyAquatix frontend (Vite) |

Smoke-test the Marketing Manager API:
```powershell
Invoke-RestMethod http://localhost:3001/api/posts   # Marketing Manager
```

---

## Troubleshooting

### 1. White screen / blank page (app loads but nothing renders)
A white screen is almost always a **JavaScript crash during render**, NOT a port problem. Fix the code, not the ports.

1. Look at the Vite terminal window (or the log file) for an `[Unhandled error]` line — it names the exact file and line.
2. Example that was fixed on 2026-08-10: `ReferenceError: linkClass is not defined` in `C:\Dev\Project-Marketing\src\components\layout\Header.jsx`. The nav used `className={linkClass}` but the variable was never defined. Fix: define `linkClass` (a NavLink styling function) before the `return` in Header.
3. After fixing, hard-refresh the browser (Ctrl+Shift+R). Vite hot-reloads most changes automatically.

### 2. Vite is on a different port than expected (e.g., 3006 instead of 3005)
Vite **silently auto-increments** to the next free port when the configured port is busy — unless `strictPort: true` is set.

- The Marketing Manager does NOT set `strictPort` (it uses `--port 3005` in package.json / start-dev.bat), so a busy 3005 means Vite jumps to 3006. That is confusing.
- The EasyAquatix project DOES set `strictPort: true` in `vite.config.js`, so it fails loudly instead.

Check what is actually occupying the port:
```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -eq 3005 }
Get-Process -Id <OwningProcess> | Select-Object Id, ProcessName, StartTime
```

### 3. Port already in use / EADDRINUSE on the API
This means another instance is already running (often from `start-dev.bat` or a previous `npm run marketing` that was never closed).

- **Do not run `start-dev.bat` while an instance is already running.** Close existing windows first.
- To stop a stale instance, identify it first, then stop it:
```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3001,3005 } |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```
Caution: only kill processes you have identified. Do NOT kill unrelated `node` processes (e.g., the opencode/Claude host) blindly.

### 4. API unreachable from the frontend
Only the Marketing Manager calls `/api`. The frontend calls a relative path `/api/...`; Vite proxies it to the API server:
- Marketing Manager: `vite.config.js` proxy target `http://localhost:3001`

If `/api` calls fail, either the API server is down or the proxy target does not match the API server's port. The EasyAquatix website has no API and no proxy.

---

## Changing the ports (if ever needed)

Each app has TWO files that must stay in sync (API port + proxy target). If you change one, change the other, and never overlap with the other app.

### Marketing Manager (`C:\Dev\Project-Marketing`)
- `marketing-server.js` — `const PORT = 3001`
- `vite.config.js` — `server.port` (3005) and `server.proxy['/api'].target` (3001)
- Also update hardcoded copies in: `package.json` scripts, `start-dev.bat`, `start-dev.ps1`

### EasyAquatix (`aquasentinel-web`)
- `vite.config.js` — `server.port` (4105, with `strictPort: true`)

The EasyAquatix website is frontend-only — no API server and no proxy.

---

## Support assistant (`/support`)

Visitors pick a product, describe the problem, and the assistant works on it with them like a support technician: it asks what it needs to know, leads them step by step through checks in the app and in other programs (Windows and Macintosh settings, the router, Smart Life), and reads a diagnostic log or support report if they add one. It can't see or change anything on their computer. When it can't solve it, it fills in a form that the visitor checks and sends; that reaches you through the same Formspree form as the Contact page, with a reference such as `AS-7KQ2M`. **It is off until every setting below exists.** While it is off, the page shows the manual, the troubleshooting guide and the same form.

**Step-by-step help comes first.** For the common problems, visitors answer questions with buttons and are led to the fix. That uses no AI, costs nothing and also works while the assistant is off. If it doesn't solve the problem, the assistant (or the form) takes over and gets the list of what they tried. The steps are in `support/products/<id>/guided.js`.

### Switching it on (once)

Everything is set in the Cloudflare dashboard, not in this public repository. Don't add a `wrangler.toml`: it would take over the project's dashboard settings.

1. **Database for the counters.** *Storage & Databases → D1 → Create*, name it `easyaquatix-support`. Then *Workers & Pages → easyaquatix → Settings → Bindings → Add → D1 database*, variable name `SUPPORT_DB`. The table is made by itself.
2. **Bot check.** *Turnstile → Add widget*, hostname `easyaquatix.com`, mode *Managed*. It gives you a site key and a secret key.
3. **AI key.** In the [Claude Console](https://platform.claude.com/), make a separate workspace for this site, give it a monthly **spend limit**, and create a key in it. That limit is the one to rely on; the cap below is a second one.
4. **Settings → Variables and Secrets** (Production):

   | Name | Type | Value |
   |---|---|---|
   | `ANTHROPIC_API_KEY` | Secret | the key from step 3 |
   | `TURNSTILE_SECRET_KEY` | Secret | from step 2 |
   | `TURNSTILE_SITE_KEY` | Text | from step 2 |
   | `SUPPORT_MONTHLY_CAP_USD` | Text | optional, `20` if left out. A single day can use a quarter of it |
   | `SUPPORT_MODEL` | Text | optional, `claude-sonnet-5-6` if left out. The choices and their prices are in `support/lib/models.js` |
   | `SUPPORT_AGENT` | Text | `on` |

5. Deploy, open `/support`, and ask it something. Send yourself one case and check that the email arrives.

**Off switch:** change `SUPPORT_AGENT` to `off` and redeploy. When the monthly or daily cap is reached it goes off by itself until the next month or day (UTC).

**What a chat costs:** about 7 to 11 cents with Sonnet, so $20 covers roughly 180 to 280 chats a month. These figures come from made-up chats in December 2026; the Claude Console shows the real spending. `claude-opus-5-6` answered equally well for nearly twice as much, and needs the standard 30-day data retention. `claude-haiku-5-5` costs less than a cent but made serious mistakes too often.

**What a visitor can use:** 6 chats and 80 messages a day; 30 messages and 3 files in one chat, which stays open for a day (`support/lib/limits.js`, `support/lib/http.js`).

**Logs and reports:** the file stays on the visitor's computer. In Aquatic Sentinel, **Send to support** copies the report and opens this page with `report=copied` in the link, and **Analyze my report** here takes it from the clipboard and sends it in one press. Their browser makes an extract of at most 14,000 characters first and takes out keys, links, addresses and device names. **Look at it first** shows the extract before it goes; afterwards it stays readable in the chat. If they send you a case, the extract and the real device names come with it unless they untick that.

### After each app release

The assistant answers from a saved copy of the public manual. `npm run deploy` warns when that copy is behind. To update it:

```bash
npm run support:refresh
```

Then run `npm test`, commit `guide.json` and deploy. If a test says that a name "is not in the guide", a menu in the app has changed: correct that step in `guided.js`.

### Adding a product

It needs a real public guide first: the assistant is only as good as that guide.

1. Copy `support/products/aquatic-sentinel/` to a folder named after the new product. Edit `product.js` (name, icon, platforms, where its manual is), `rules.js` (its safety rules), `checks.js` (tests to lead people through in that product), `guided.js` (step-by-step help with buttons, for its most common problems; leave it out to go straight to the assistant), `log.js` and `evidence.js` (how to read its log and what the lines mean; leave both out if it has no log) and `questions.js` (what people really ask). Checks for Windows, Macintosh, phones and routers are in `support/checks/` and work for every product.
2. Add it to `support/products/index.js` and `support/products/packs.js`.
3. Run `npm run support:refresh` and `npm test`.

### Linking from an app

`/support?product=aquatic-sentinel&version=3.85.2&platform=windows` opens the right product with the details filled in. The platform ids are in the product's `product.js`. Never put a key, a name or an address in that link.

### Trying it on your computer

`npm run dev` shows the page with the assistant off. For the real thing, put the variables above in `.dev.vars` (ignored by git), using Cloudflare's [test keys for Turnstile](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), then:

```bash
npm run build
```

```bash
npx wrangler pages dev dist --d1 SUPPORT_DB
```

---

## Newsletter provider decision (PENDING — pick ONE)

The site currently has **two newsletter paths that do not talk to each other**:

| Path | What it does | Where |
|---|---|---|
| **Formspree** | Newsletter signup forms POST directly to Formspree (`https://formspree.io/f/mljrngpr`) and drop submissions into a Formspree inbox/email. | `src/components/ui/NewsletterCTA.jsx`, `src/components/layout/Footer.jsx`, `src/pages/Contact.jsx` |
| **Buttondown** | A Cloudflare Pages Function (`functions/api/subscribe.js`) forwards POSTs to the Buttondown API using `env.BUTTONDOWN_API_KEY`. **No form currently calls this endpoint** — it is deployed but unused. | `functions/api/subscribe.js`, `.env.example` |

**Action needed:** decide on ONE provider and remove the other.
- **Choose Buttondown** → point the three forms at `/api/subscribe`, add a hidden honeypot field named `website` to each form (the function silently drops requests that fill it), and delete the Formspree fetches.
- **Choose Formspree** → delete `functions/api/subscribe.js` and remove the `BUTTONDOWN_API_KEY` env variable from Cloudflare Pages settings (`.env.example` can stay for reference or be removed).

---

## Context / history (why it is set up this way)

- Originally BOTH apps used ports 3001 (API) and 3005 (frontend). This caused port collisions, confusing Vite port jumps, and white screens.
- Decision made 2026-08-10:
  - Marketing Manager keeps **3001 / 3005** (its start scripts hardcode these; it is the established internal tool).
  - EasyAquatix moved to **4105** (its local dev port does not matter because production deploys via Cloudflare Pages).
- Also on 2026-08-10, the EasyAquatix marketing section was removed from the public site: the `/marketing` dashboard, its Express API (`marketing-server.js` on 4101), the content queue, and related npm scripts were deleted. The site is now frontend-only (Vite on 4105).
- The white screen that prompted this work was actually a code bug (`linkClass` undefined in Marketing Manager's Header.jsx), not a port issue. Port conflicts and code bugs can look identical — always check the Vite log for `[Unhandled error]` before assuming ports.
