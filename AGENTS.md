# AGENTS.md — EasyAquatix Website

Instructions for AI coding agents working in this repository. Read this fully before making changes.

## 1. What this project is

- **EasyAquatix public website** — the company shop site for the EasyAquatix brand and the **Aquatic Sentinel** product suite.
- Sells digital products through **Lemon Squeezy** (the `lemon.js` script is loaded in `index.html`).
- **This is the PUBLIC site** and will be deployed to the internet. Keep content and UI production-quality.

> **Note — there is a SECOND project:** the internal **Marketing Manager** ("TSH Project Marketing") lives at `C:\Dev\Project-Marketing`. It is a completely separate codebase. Do NOT confuse the two, and do NOT edit files in the other project from here. See `LAUNCH-GUIDE.md` for the full map.

## 2. Tech stack

| Layer | Technology | Notes |
|---|---|---|
| UI | React 19 (`react`, `react-dom` ^19.2) | Function components + hooks only |
| Routing | React Router v7 (`react-router-dom` ^7.18) | `Routes`/`Route`, `Link`, `NavLink` |
| Build/dev server | Vite 8 | Dev server + bundler; ESM (`"type": "module"`) |
| Styling | Tailwind CSS v4 (via `@tailwindcss/vite`) | Utility classes in JSX; `src/index.css` only imports Tailwind |
| Deployment | Vite build + Wrangler | Publishes `dist/` to Cloudflare Pages |

## 3. Project structure

```
aquasentinel-web/
├── index.html                  # App shell; loads Lemon Squeezy + Inter font
├── vite.config.js              # Port 4105 (strictPort)
├── package.json                # Scripts: dev, build, deploy
├── public/                     # Static assets (favicon etc.)
├── functions/api/              # Cloudflare Pages Functions (newsletter, support assistant)
├── support/                    # The support assistant: product packs + server code (see 5)
└── src/
    ├── main.jsx                # React entry
    ├── App.jsx                 # CartProvider + BrowserRouter + layout
    ├── entry-server.jsx        # Build-time rendering of each page (SEO)
    ├── routes.jsx              # All routes (Home, Shop, Blog, About, Contact, Cart)
    ├── index.css               # Tailwind import
    ├── pages/                  # Home, Shop, ProductDetail, Blog, BlogPost, About,
    │                           # Contact, Cart, NotFound
    ├── components/
    │   ├── layout/             # Header, Footer
    │   ├── support/            # Product picker, chat and case form on /support
    │   └── ui/                 # ProductCard, BlogCard
    ├── context/CartContext.jsx # Shopping cart state (useReducer)
    └── data/
        ├── products.js         # SOURCE OF TRUTH for the shop catalog
        ├── tools.js            # The aquarium calculator pages (/tools/:slug)
        └── blog.js             # Blog post content (getPostBySlug, etc.)
```

## 4. Running the app

| Command | What it does | URL |
|---|---|---|
| `npm run dev` | Vite dev server | http://localhost:4105 |
| `npm run build` | Production build to `dist/`, then prerenders every page (see 5) | — |
| `npm run deploy` | `vite build` + `wrangler pages deploy dist` | production URL |

The frontend port is **fixed**: 4105 (`strictPort: true` in `vite.config.js` — if 4105 is busy, Vite fails loudly rather than jumping to another port). Never change it to 3001/3005 — those belong to the Marketing Manager app.

## 5. Key architecture & data flow

- **Routing**: `App.jsx` wraps everything in `CartProvider` + `BrowserRouter`. `routes.jsx` maps paths to page components.
- **Products**: `src/data/products.js` is the single source of truth. `ProductDetail` renders `/product/:slug` by looking up `getProductBySlug(slug)`. To add/change products or prices, edit this file.
- **Calculators**: `src/data/tools.js` is the source of truth for `/tools` and the page of each calculator at `/tools/:slug` (text, charts, questions, links). The forms are in `src/components/tools/calculators.jsx` and the sums in `src/services/aquariumTools.js`. Charts are worked out from those sums, so change a number there, not in the text.
- **Blog**: `src/data/blog.js` holds posts with frontmatter-like fields; `Blog` lists them, `BlogPost` renders `/blog/:slug`.
- **SEO**: `src/data/pageMeta.js` is the source of truth for titles, descriptions and indexing. `npm run build` also bundles `src/entry-server.jsx` and runs `scripts/postbuild-seo.mjs`, which writes one HTML file per route (`dist/blog.html`, not `dist/blog/index.html`, so Cloudflare Pages does not redirect canonical URLs), `404.html` and `sitemap.xml`. Every new route needs a `pageMeta` entry, or it is a 404 in production.
- **Prerendering**: pages are rendered in Node at build time and hydrated in the browser. Do not read `window`, `navigator`, the clock or `Math.random()` while rendering; use an effect.
- **Cart**: `CartContext.jsx` provides `useCart()` (add/remove/update/clear). Product cards add items to the cart; `Cart` page shows checkout flow (Lemon Squeezy handles payment).
- **Support assistant (`/support`)**: `src/components/support/` is the page, `functions/api/support/` the endpoints, `support/lib/` the server code, `support/products/<id>/` one folder per product. Setup, costs and adding a product: `LAUNCH-GUIDE.md`.
  - It answers from **public material only** and can only read the guide and fill in a form. Don't give it a tool that changes anything, and never add private code or notes to a product folder: this repository and the answers are public.
  - The browser may import `support/products/index.js`, `product.js`, `guided.js` and `log.js` only. `packs.js`, `rules.js`, `checks.js`, `evidence.js`, `guide.json`, `support/checks/` and `support/lib/` are for the server.
  - A log or report that a visitor adds is read and cleaned in the browser (`src/services/supportLog.js`). Never upload the file itself, and never send the list of names behind labels such as `device-1`. When the app's log gets a new kind of line with a name or address in it, add it to `log.js` and to the test "nothing private is left in an extract".
  - An app hands a report over by copying it and opening `/support?product=<id>&report=copied` (or `report=saved` for a file). `AddFile.jsx` takes it by button, paste or drop, and **Analyze my report** sends it to the assistant in the same press: the first visitor added a report and then did not find the button that sent it (Todd, 2026-12-31). **Look at it first** adds it without sending. The clipboard is read only when a button is pressed (browsers allow nothing else), and anything that is not the product's report is dropped without showing it. The button names are an agreement with the app (AS-Code, `GetHelpModal.jsx`): change both or neither.
  - Checks (`support/checks/`, `support/products/<id>/checks.js`) are steps that people follow on their own computers. Nothing that can do harm: no registry, no firewall off, no factory reset, and tests only on a lamp.
  - A reply may end with `[[choices: A | B]]` (buttons) or `[[fields: A | B]]` (boxes to type in, `AnswerFields.jsx`). `takeAnswers` in `support/lib/agent.js` takes them off. When a check needs typed values, give it its `[[fields: …]]` line, so that nobody is asked to type something without being shown where.
  - Step-by-step help (`support/products/<id>/guided.js`, shown by `GuidedHelp.jsx`) comes before the assistant. It is buttons only, costs nothing and works while the assistant is off. The same safety rules apply. Every step can be reached, none leads back to itself, and every name in **bold** is in the guide: the tests check all of it. When the app's menus change, run `npm run support:refresh` and the tests say which steps are out of date.
  - The server stores no chats, only counters. The chat lives in the visitor's browser as a signed string. Don't log what visitors write.
  - `guide.json` is generated by `npm run support:refresh`; never edit it by hand.
  - `support/lib/prompt.js` must give the same text for every visitor, or caching stops working and each chat costs several times more.
  - After changing the page, run `scripts/support-page.browser.cjs` (how: its first lines). It clicks through the page on a desktop and a phone size with a stand-in assistant, so it costs nothing and sends nothing.
  - After changing the prompt, the rules or the model, try the questions in the product's `questions.js` and read the replies. Update the prices in `support/lib/models.js` when they change.

## 6. Code conventions

- Function components + hooks (`useState`, `useEffect`, `useContext`); no class components.
- Tailwind utility classes in JSX; this site does not have a theme context — don't add `dark:` classes unless adding a theme system.
- Relative imports (e.g., `./components/...`, `../../context/CartContext`).
- React Router v7: use `Link`/`NavLink` — avoid raw `<a href>` for internal navigation.
- Keep `products.js` / `blog.js` data shaped consistently (add fields there, not in components).

## 7. Deployment

- **Merging to `master` publishes the site.** `.github/workflows/publish.yml` installs, builds, runs `npm test` and uploads `dist/` to Cloudflare Pages. If a step fails, nothing is uploaded and the live site stays as it was. A direct push to `master` publishes too.
- It needs one repository secret, `AUTOPUBLISHEA`: a Cloudflare token with Account > Cloudflare Pages > Edit. The first step of the workflow tries it and says what is wrong if Cloudflare refuses it.
- By hand, as a fallback: `npm run deploy` runs `vite build` then `wrangler pages deploy dist`. Requires Wrangler to be authenticated (Cloudflare account).
- Production builds are independent of the local dev ports.

## 8. Gotchas & debugging

1. **White screen** = a JavaScript crash during render, not a port issue. Check the Vite terminal/log for an `[Unhandled error]` line naming the file + line.
2. **Port conflicts**: This app owns 4105. The Marketing Manager owns 3001/3005. If Vite errors about port 4105, something else is on the port — find it with `Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -eq 4105 }`.
3. **Do not** edit files under `C:\Dev\Project-Marketing` from this project.
4. **Do not** change the port to 3001/3005 (Marketing Manager's ports).
5. **Do not** create stray `.md` docs unless asked.

## 9. Related docs

- `LAUNCH-GUIDE.md` — launch steps, port map, troubleshooting (read first for any run/port questions).
