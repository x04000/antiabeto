# AntiAbeto

**English** · [Español](README.md)

**This Christmas, give nonsense.**

Someone creates their tree and shares the link. Their friends give them absurd things from a catalog of 60 pieces of nonsense, each with a postcard. On the chosen day the gifts open and everyone finds out who gave what. At the end you can generate a summary in Instagram story format (1080 x 1920).

The site comes in 13 languages (Spanish by default) and has five tree themes: classic, golden, chaotic, cat and gothic.

Built by x04000. If it made you laugh, you can buy her a coffee on [Ko-fi](https://ko-fi.com/x04000).

---

## Contents

1. [Architecture](#architecture)
2. [Running locally](#running-locally)
3. [Environment variables: public and private](#environment-variables-public-and-private)
4. [Guided setup (`npm run setup`)](#guided-setup-npm-run-setup)
5. [Supabase: database and Edge Functions](#supabase-database-and-edge-functions)
6. [GitHub Pages: publishing the site](#github-pages-publishing-the-site)
7. [VITE_BASE_PATH and custom domain](#vite_base_path-and-custom-domain)
8. [Updating and redeploying](#updating-and-redeploying)
9. [Security model](#security-model)
10. [Moderation and privacy](#moderation-and-privacy)
11. [Sharing, SEO and per-tree previews](#sharing-seo-and-per-tree-previews)
12. [Languages](#languages)
13. [Ko-fi support](#ko-fi-support)
14. [Extending the catalog](#extending-the-catalog)
15. [Tests and what has been verified](#tests-and-what-has-been-verified)
16. [Project structure](#project-structure)

---

## Architecture

| Piece | What it does |
|---|---|
| **GitHub Pages** | Serves the static files (HTML, CSS, JS). Runs nothing on a server. |
| **GitHub Actions** | On every push to `main`: installs, typechecks, runs the tests, builds, verifies `dist/` and publishes. |
| **React + Vite + TypeScript** | The app. Routes use `HashRouter` (`/#/a/andrea-xyz123`), so reloads work without server rules. |
| **Tailwind + shadcn/ui + Lucide** | Interface. The shadcn components are restyled with AntiAbeto's identity. |
| **Own i18n (`src/i18n/`)** | 13 languages with no external library. Spanish ships in the main bundle; every other language is a separate file downloaded only when chosen. |
| **Supabase Postgres** | Trees and gifts. RLS is on for every table; the browser cannot read or write them directly. |
| **Supabase Edge Functions** | All logic that touches data: create a tree, send a gift, public data, private panel. |

The gift catalog is static (`supabase/functions/_shared/catalog.ts`) and shared by the frontend and the Edge Functions. When someone sends a gift, the function stores a copy of its name, description and category, so changing the catalog never alters gifts already sent.

There is no own server, no Express, no Next.js and no endpoints inside Vite.

---

## Running locally

Requirements: Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173/`. Without Supabase variables, `npm run dev` starts in **demo mode**:

- A yellow strip at the top says so. Nothing is published.
- Data is stored only in your browser's `localStorage`, under its own key (`antiabeto:demo:v1`) that never mixes with production.
- It includes the example tree of **Andrea** with 14 gifts (`/#/a/andrea-demo`). Its private panel is at `/#/admin/andrea-demo?k=demo-llave-privada-de-andrea-2026`.
- The **Reset demo** button deletes whatever you created and restores the example.
- Demo mode applies the same rules as the real backend (moderation, required signature, reveal date, and so on).

Other commands:

| Command | What for |
|---|---|
| `npm run check` | Typecheck + unit tests (the same thing the workflow runs). |
| `npm run build` | Production build into `dist/`. |
| `npm run build:pages-local` | Builds as if it lived at `https://user.github.io/antiabeto/`. |
| `npm run preview` | Serves `dist/` locally to try the build. |
| `npm run verify:dist` | Checks `dist/`: required files, paths under the right base and no private keys. |

To connect your local environment to a real Supabase, copy `.env.example` to `.env.local` and fill in the two public variables.

---

## Environment variables: public and private

This is the most important distinction in the project.

### Public (frontend)

Everything starting with `VITE_` **ends up inside the published JavaScript** and anyone can read it. So only values meant to be public go here.

| Variable | Required | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes (production) | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes (production)* | The **public** key. Either the new *publishable* one (`sb_publishable_...`) or the classic *anon* one (`eyJ...`). |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Alternative* | Same use, if you prefer the new name. If both exist, `VITE_SUPABASE_ANON_KEY` wins. |
| `VITE_BASE_PATH` | No | Base path. See [VITE_BASE_PATH](#vite_base_path-and-custom-domain). |
| `VITE_SITE_URL` | No | Public URL for canonical, Open Graph and sitemap. Computed automatically in Actions. |
| `VITE_DEMO_MODE` | No | `true` to publish a demo version without Supabase. |
| `VITE_SHARE_PREVIEW_URL` | No | Optional hook for per-tree previews (off). |

\* One of the two.

Where to find the public key: Supabase dashboard, **Project Settings → API Keys**. Use the *Publishable key* (or *anon public* in the legacy keys tab).

### Private (only in Supabase)

| Secret | Where it lives | What for |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` / secret key | Injected by Supabase into the Edge Functions | Admin access to the database. **Never** in the frontend, in GitHub, or in the web project's `.env`. |
| `RATE_LIMIT_PEPPER` | `supabase secrets set` | HMAC of IPs to rate-limit spam without storing them. |
| `ALLOWED_ORIGINS` | `supabase secrets set` | Origins allowed by CORS. |

Two locks stop a private key from being published by mistake:

1. **The build stops** if any `VITE_` variable contains an `sb_secret_...` key or a JWT with the `service_role` role.
2. **The app refuses to use it** at runtime and shows a warning to rotate it.

On top of that, `npm run verify:dist` searches `dist/` for leftover private keys, and the workflow runs it before publishing.

`.env`, `.env.local` and `supabase/functions/.env` are in `.gitignore`. Only the `.env.example` files are committed, with no real values.

---

## Guided setup (`npm run setup`)

If you want your own copy without following the steps below one by one:

```bash
npm install
npm run setup
```

The wizard asks as it goes and runs what is needed:

1. Checks Node (20 or newer), the dependencies and git.
2. Logs in to the Supabase CLI if needed (opens the browser).
3. Lets you pick the project from a list, or paste its ref or URL.
4. Links the project and applies the migrations (`supabase link` + `supabase db push --remote`). It asks for the database password without echoing it and hands it to the CLI through an environment variable, not the command line.
5. Reads the project's **public** key (publishable or anon). If someone pastes a secret key, it refuses it.
6. Asks for the URL where the site will live and works out `ALLOWED_ORIGINS` (that origin plus `localhost:5173` and `localhost:4173`).
7. Saves the secrets in Supabase: `ALLOWED_ORIGINS` and a random `RATE_LIMIT_PEPPER`. If one already exists, it asks whether to keep it. Values go through a temporary file outside the repository that is deleted as soon as it finishes.
8. Deploys the four Edge Functions (`--use-api`, no Docker).
9. Calls `public-tree` with the public key to check that everything answers.
10. Writes the URL and public key to `.env.local`. Other lines are kept and the previous file is backed up.
11. With the [GitHub CLI](https://cli.github.com) (`gh`) logged in, it saves the repository's public variables and enables Pages with Actions. Without it, it prints the steps and exact values to do it by hand.

Every step can be skipped, and if one fails you can retry, skip it or quit. Running it several times is safe: migrations only apply what is missing.

- `npm run setup -- --dry-run` prints the commands without running or writing anything.
- `npm run setup -- --lang=es` switches it to Spanish (by default it follows the system language).

It never asks for, prints or stores the secret or `service_role` key. It does not commit or push: putting the code on GitHub is your call.

## Supabase: database and Edge Functions

### 1. Create the project

1. Go to [supabase.com](https://supabase.com) and create a project (the free plan is enough).
2. Note the **Project ref** (it is in the dashboard URL: `https://supabase.com/dashboard/project/<ref>`).

### 2. Install and link the CLI

No global install needed:

```bash
npx supabase login
npx supabase link --project-ref <ref>
```

### 3. Run the migrations

```bash
npx supabase db push --remote
```

`--remote` is required: without it the CLI tries to apply the migration to a local Docker database. It asks for the database password (changed under **Project Settings → Database**).

This applies, in order, the migrations in `supabase/migrations/`. The first one, `20261221000000_antiabeto_init.sql`, creates:

- Tables `trees`, `gifts` and `rate_limit_hits`, with constraints (slug format, 64-character hash, message length, signature required when not anonymous...).
- Indexes.
- **RLS on all three tables**, privileges revoked from `anon` and `authenticated`, and policies that deny everything to those roles.
- Functions `public_tree_summary`, `popular_gifts` and `rate_limit_hit`, executable only by `service_role`.

The following ones:

- `20261221000001_service_role_grants.sql`: grants `service_role` privileges on the tables. New Supabase projects no longer grant them by default, and without them the functions answer 500.
- `20261221000002_michi_and_owner_access.sql`: adds the `michi` (cat) theme, the `owner_password_hash` column (optional password) and the `owner_sessions` table (sessions opened with a password), with RLS and no privileges for `anon` or `authenticated`.
- `20261222000000_gothic_theme.sql`: adds the `gotico` theme to the list of valid themes.

If the project was already deployed, run `npx supabase db push --remote` again: it applies only the missing ones. Then redeploy the functions (step 5).

If you prefer not to use the CLI, paste each file into the **SQL Editor**, in order, and run it.

### 4. Configure the secrets

```bash
cp supabase/functions/.env.example supabase/functions/.env
# Edit supabase/functions/.env:
#   ALLOWED_ORIGINS=https://your-user.github.io,http://localhost:5173
#   RATE_LIMIT_PEPPER=<the output of: openssl rand -hex 32>
npx supabase secrets set --env-file supabase/functions/.env
```

- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are already available inside deployed functions; you do not define them. If your project only has new-style keys, you can set `SB_SECRET_KEY` to the secret key and the functions will use it.
- `ALLOWED_ORIGINS` is the origin (no path): `https://your-user.github.io`, not `https://your-user.github.io/antiabeto/`. If unset, any origin is accepted. CORS is not the security barrier here (there are no cookies); the token, the functions' validation and RLS are.
- Without `RATE_LIMIT_PEPPER` the functions still work, but the anti-spam limits reset whenever an instance starts.

### 5. Deploy the Edge Functions

```bash
npx supabase functions deploy --use-api
```

Without a name it deploys all four functions (`create-tree`, `public-tree`, `send-gift`, `owner`). `--use-api` bundles on Supabase's servers, so you do not need Docker. To deploy just one: `npx supabase functions deploy send-gift --use-api`.

`supabase/config.toml` already sets `verify_jwt = false` for all four. It is needed because the new *publishable* key is not a JWT. The functions do their own checks. If you deploy from somewhere that does not read `config.toml`, add `--no-verify-jwt`.

| Function | Actions |
|---|---|
| `create-tree` | Creates the tree, generates the owner key (25 characters, 125 random bits) and stores only its SHA-256 hash. Returns the key exactly once. |
| `public-tree` | Public tree data (name, theme, counter, whether it is open), free-slug check and most popular gifts. Never returns postcards or senders. |
| `send-gift` | Validates, moderates and stores the gift with the catalog copy. |
| `owner` | Private panel: `dashboard`, `update`, `delete-gift`, `delete-tree`, `set-password`, `rotate-key`, `logout`, and `login` (password in exchange for a session). Checks the key or session on **every** call. Before the reveal date it only returns counts and categories. |

### 6. Check that it answers

With your project's URL and public key:

```bash
curl -s -X POST "https://<ref>.supabase.co/functions/v1/public-tree" \
  -H "apikey: <public-key>" -H "Authorization: Bearer <public-key>" \
  -H "Content-Type: application/json" \
  -d '{"action":"check-slug","slug":"andrea-test"}'
```

It should answer `{"available":true,"reason":null}` (or `false` with the reason if it already exists).

---

## GitHub Pages: publishing the site

### 1. Create the repository and push the code

```bash
git init
git add .
git commit -m "AntiAbeto"
git branch -M main
git remote add origin https://github.com/<your-user>/antiabeto.git
git push -u origin main
```

### 2. Turn on Pages with GitHub Actions

In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### 3. Set the public variables

**Settings → Secrets and variables → Actions → Variables tab → New repository variable**:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Your public key (`sb_publishable_...` or `eyJ...`) |

**Variables** are used on purpose instead of *Secrets*: these are public values that end up in the JavaScript anyway. Do not add any private key here (the build would stop).

Optional: `VITE_BASE_PATH`, `VITE_SITE_URL`, `VITE_DEMO_MODE`, `VITE_SHARE_PREVIEW_URL`.

### 4. Publish

Push to `main` (or run the workflow by hand from **Actions → Deploy to GitHub Pages → Run workflow**). When it finishes, the site is at:

```
https://<your-user>.github.io/antiabeto/
```

If you do not configure Supabase, the published site shows a clear configuration error on the pages that need to save data and does not pretend to save anything. If you deliberately want to publish a demo without a backend, set the variable `VITE_DEMO_MODE=true`.

### What the workflow does (`.github/workflows/deploy.yml`)

1. Runs on every push to `main` (and by hand).
2. `npm ci`.
3. `npm run check`: types and tests.
4. `npm run build` with the public variables.
5. `npm run verify:dist`: required files, correct paths and no private keys.
6. Uploads `dist/` with `actions/upload-pages-artifact` and deploys with `actions/deploy-pages`.

Minimal permissions (`contents: read`, `pages: write`, `id-token: write`) and concurrency on the `pages` group. If any step fails, nothing is published.

---

## VITE_BASE_PATH and custom domain

The app does not assume it lives at `/`. The base path is decided like this (in `vite.config.ts`):

1. If `VITE_BASE_PATH` has a value, it is used (normalized to `/something/`).
2. Otherwise, when building in GitHub Actions, `/<repo-name>/` is used. If the repo is called `<user>.github.io`, `/` is used.
3. Otherwise, `/`.

Every asset (JS, CSS, fonts, favicon, OG image) resolves through that base and `import.meta.env.BASE_URL`, so it works the same at `/antiabeto/` as at the root.

### Custom domain

1. Create `public/CNAME` with your domain (for example `antiabeto.example.com`).
2. Set the variables `VITE_BASE_PATH=/` and `VITE_SITE_URL=https://antiabeto.example.com/`.
3. Configure the domain in **Settings → Pages → Custom domain** and at your DNS provider.
4. Add the domain to `ALLOWED_ORIGINS` in Supabase.

---

## Updating and redeploying

- **Site changes**: push to `main`. The workflow publishes by itself. No code changes are needed to deploy.
- **Database changes**: create a new migration in `supabase/migrations/` and run `npx supabase db push --remote`.
- **Function or catalog changes**: run `npx supabase functions deploy --use-api` again. The catalog lives in `_shared/`, so if you add gifts you must deploy **both the site and the functions** (especially `send-gift`, which checks the gift exists).
- **Changing a secret**: `npx supabase secrets set NAME=value`.

---

## Security model

- **Nobody talks to the tables from the browser.** RLS is on for every table, `anon` and `authenticated` have no privileges and the policies deny everything. Even if someone granted privileges again by mistake, the policies would still hide the rows (tested, see below).
- **Every write and read goes through Edge Functions**, which use the service key stored in Supabase.
- **Owner key**: 25 Crockford base32 characters (125 random bits), shown as `XXXXX-XXXXX-XXXXX-XXXXX-XXXXX` so it can be copied by hand. Checking it ignores case, spaces and hyphens, and reads O/I/L as 0/1. The database stores only its SHA-256 hash and compares in constant time. It is returned exactly once when the tree is created (and when a new one is generated). It travels in the body of a POST request, never in an API call's URL, and the functions do not log request bodies. Trees created before this format keep their long token and keep working.
- **Getting back in**: at **Enter my AntiAbeto** (`/#/entrar`) you type the tree's address and the key or the password. The key can be copied or downloaded as a PNG card with a QR code to the panel; the card is drawn in the browser and the key does not leave it to generate it. There is no email recovery: no emails or phone numbers are stored.
- **Optional password**: PBKDF2-SHA256 with 600,000 iterations and a random salt per tree (about 70 ms per attempt in Deno). At least 10 characters. Logging in with it, `owner` returns a random 32-byte session of which only the hash is stored (`owner_sessions` table, expires after a year, at most 20 per tree). Changing or removing the password closes the other sessions. Failed logins are limited per IP (10 every 15 minutes) and per tree (25 per hour).
- **New key**: the panel can generate another key; the previous one, its link and its cards stop working immediately.
- **The private link** carries the token in the `#` part of the URL (`/#/admin/slug?k=...`). Browsers never send the `#` fragment to any server. On opening it, the app stores the token in the browser and removes it from the address bar.
- **Reveal date**: decided by the database clock (`now()` in `public_tree_summary` and in the `owner` function), not the device's. Before that date, `owner` returns no postcards, senders or most repeated gift.
- **Key brute force**: failed attempts are limited per IP (30 every 10 minutes), over a space of 2^125 keys.
- **XSS**: React escapes all text. `dangerouslySetInnerHTML` is never used with user content. Texts are normalized and control and invisible characters removed.

---

## Moderation and privacy

Postcards go through `supabase/functions/_shared/moderation.ts` on the server (and in the browser to warn while typing):

- **Threats** and incitement to self-harm.
- **Personal data**: emails, phone numbers, Spanish ID numbers (DNI/NIE), IBANs, links and domains.
- **Discriminatory slurs** and **serious harassment**.
- Catches common tricks (`s u i c i d a t e`, `subn0rmal`, repeated letters, accents).

It is a word filter built for Spanish text (with a few English cases): it blocks the obvious, does not understand everything, and in other languages it mostly catches personal data. That is why the owner can delete any postcard from their panel. Every catalog suggestion, in all 13 languages, passes the filter (a test checks it).

Anti-spam: hidden honeypot field, minimum writing time, per-IP and per-tree limits, duplicate postcard detection and a maximum of 500 gifts per tree.

Minimal data: no email, phone, password or sign-up is asked for. Senders sign with whatever alias they like. IPs are only stored as HMACs and deleted in under 24 hours. The pages `/#/privacidad` and `/#/condiciones` explain all of this. **Before publishing, fill in the controller details and a contact in `src/pages/Legal.tsx`**: they are highlighted in yellow as pending.

---

## Sharing, SEO and per-tree previews

Implemented:

- Share via WhatsApp, copy link and Web Share API (the button only appears if the browser supports it).
- Share on Instagram. Instagram does not let other sites post links, so the button copies the link and prepares a story image (1080 x 1920, with the tree, the gift count and the address). On a phone it goes through the system share sheet; on a computer it is downloaded. Then you add Instagram's “Link” sticker and paste the link.
- General title, description, `canonical`, Open Graph and Twitter Card in `index.html`, with an `og-image.png` image (1200 x 630).
- `favicon.svg`, `apple-touch-icon.png`, `robots.txt` and `sitemap.xml` (the last two are generated at build time with the real URL).
- Summary image (1080 x 1920) and per-postcard images, generated in the browser with canvas.

**Limitation**: GitHub Pages serves a single static `index.html`. Also, everything after `#` never reaches the server. So **every shared link shows the same general preview**; there are no per-tree Open Graph previews.

**Prepared hook (optional, off)**: if you set `VITE_SHARE_PREVIEW_URL` (for example `https://preview.yourdomain.com/a/`), the share buttons use `https://preview.yourdomain.com/a/<slug>` instead of the `#` link. That external service (a Cloudflare Worker or similar) would have to:

1. Call the `public-tree` function with the slug to get the name and counter.
2. Answer preview bots with HTML containing that tree's `og:*` tags.
3. Redirect people to `https://<your-site>/#/a/<slug>`.

That service is not included. Supabase Edge Functions do not serve HTML on their default domain, which is why it is a separate service. Without the variable, everything works the same with the normal links.

---

## Languages

Spanish (default), English, French, German, Italian, Portuguese (Brazil), Catalan, Galician, Basque, Russian, Japanese, Simplified Chinese and Korean.

- **How it is chosen**: with the switcher in the top menu (translate icon). The choice is stored in the browser (`antiabeto:lang`). The browser language is not detected: visitors see Spanish until they switch.
- **What is translated**: the whole interface, the full catalog (names, descriptions, postcard suggestions and the engravings on trophies and medals), errors returned by the server (translated by code), the legal pages and the generated images (summary, postcards and key card).
- **What is not translated**: what people write (postcards, signatures, tree names). Gifts already sent keep a Spanish copy in the database; the site shows it in the reader's language if the gift is still in the catalog.
- **Typography**: Bricolage Grotesque has no Cyrillic, so Russian uses Oswald for headings. Japanese, Chinese and Korean use system fonts, with adapted line breaking: Japanese headings break between phrases and Korean always breaks between words.
- **Pending review**: no native speaker has reviewed the translations yet. Basque needs it the most.

### Adding a language

1. Add the code to `LOCALES`, `LOCALE_NAMES` and `INTL_TAG` in `src/i18n/locales.ts`.
2. Copy `src/i18n/locales/en.ts` to `src/i18n/locales/<code>.ts` and translate it. The `Messages` type (derived from `src/i18n/es.ts`) forces exactly the same keys.
3. Register the loader in `src/i18n/index.tsx`.
4. Run `npm run check`: the tests check that all 60 gifts with their three suggestions, every category, style, theme and error code are there, and that there are no em dashes.

---

## Ko-fi support

The header (a mug icon, labelled “Ko-fi” from tablet width up) and the footer link to [ko-fi.com/x04000](https://ko-fi.com/x04000), and a dedicated page, `/#/cafe`, explains that it is voluntary and unlocks nothing. Ko-fi handles the payment: the site never receives or stores payment data. The URL lives in `src/lib/config.ts` (`KOFI_URL`).

---

## Extending the catalog

Edit `supabase/functions/_shared/catalog.ts` and add an object to `GIFTS`:

```ts
{
  id: "taza-sin-asa",              // unique, lowercase with hyphens
  name: "Una taza sin asa",
  description: "Para que aprendas a sostener las cosas con cariño.",
  category: "objetos",
  suggestions: ["{nombre}, agárrala fuerte, como a tus excusas."],
  art: { kind: "object", glyph: "glass", hue: "berry" },
  special: false,                  // true = "Special edition"
}
```

`{nombre}` is replaced with the tree's name in every language. Also add the gift's translation in `src/i18n/es.ts` and in every file in `src/i18n/locales/` (the tests fail if a language is missing it). Illustrations combine a support type (`kind`: object, trophy, medal, plaque, kit, potion, ball, ticket, diploma, sash) with one of the SVG glyphs in `src/components/art/Glyphs.tsx`; you can draw a new glyph there too. Run `npm test`: it checks unique IDs, existing glyphs, suggestion length and that they pass moderation.

Then deploy the site and the `send-gift` function.

---

## Tests and what has been verified

Automated tests (`npm test`, Vitest, 90 tests):

- Catalog: 60 gifts, unique IDs, at least 8 per category, existing glyphs, suggestions of 300 characters or fewer that pass moderation, no em dashes.
- Moderation: cases that must pass and cases of threats, personal data, discrimination and harassment.
- Slug validation and text cleanup.
- Summary statistics and diagnoses.
- Full flow against the demo backend: create, give, required signature, moderation, sending too fast, wrong token, gifts hidden before the reveal, opening, deleting a gift, deleting a tree.
- Languages: all 13 load, none is a placeholder file, all have the 60 gifts with three suggestions (and `{nombre}` wherever Spanish has it), every category, style, theme and error code, their suggestions pass moderation and fit in a postcard, and none uses em dashes.
- Access: key format and uniqueness, tolerance to case, spaces and look-alike letters, salted password hash, obvious passwords rejected, logging in with key or password, sessions that do not open other trees, a new key invalidating the old one, a password change closing sessions, logging out and removing the password.

Verified by hand during development:

- `npm run build` with base `/antiabeto/`, `/` and a `<user>.github.io` repo, and `verify:dist` in each case (assets under the right base, fonts included, no private keys).
- Full browser run (Chromium, 1280 px and 390 px) on the production build served at `/antiabeto/`: landing, create tree, copy link, public page, catalog with search and filters, postcard, sending, private panel, opening, gallery, postcard download, summary PNG and deletion. No console errors.
- Languages in the browser (Chromium, 1280 px and 390 px, the 12 languages other than Spanish): landing, create, catalog, coffee page, public tree, postcard, login, privacy and panel, with no horizontal overflow and no console errors. Summary, postcard and key card generated in Japanese and Russian.
- SQL migration run in PGlite (Postgres in WASM) emulating Supabase's roles: `anon` and `authenticated` cannot read, insert, update or delete, nor execute the functions; table constraints reject invalid data; the rate limit and cascade deletion work; and RLS still hides rows even if privileges are granted again.
- Access migration in PGlite: `michi` theme accepted and unknown themes rejected, the password only accepts the PBKDF2 format, sessions only store unique hashes and are deleted with the tree, and `anon`/`authenticated` read neither sessions nor trees. The migration can be applied twice without error.
- Edge Functions: typechecked with `deno check`, and PBKDF2 timed in Deno (about 70 ms to create, 120 ms to check).
- The build stops with `sb_secret_` keys and `service_role` JWTs.
- The app built with Supabase configured calls `/functions/v1/...` without sending the token in public requests.

**Not verified**: the Edge Functions have not been run against a real Supabase project, because none was available during development. After deploying, do a full test (create a tree, send a gift, open the private panel) before sharing the site.

---

## Project structure

```
.github/workflows/deploy.yml   Deployment to GitHub Pages
public/                        favicon, og-image, apple-touch-icon, .nojekyll
scripts/check-dist.mjs         Checks dist/ after the build
src/
  components/art/              Own SVG illustrations (tree, packages, glyphs, gifts)
  components/ui/               Restyled shadcn/ui
  components/owner/            Private panel: opening, summary, settings
  i18n/                        Languages: es.ts (source), locales/*.ts (translations), switcher and loading
  lib/api/                     Backend: supabase.ts (real), demo.ts (localStorage)
  lib/canvas.ts                Image generation (summary and postcards)
  pages/                       Landing, create, catalog, public tree, postcard, panel, legal
  test/                        Vitest tests
supabase/
  migrations/                  Tables, indexes, RLS and SQL functions
  functions/_shared/           Catalog, moderation and validation (shared with the site)
  functions/<function>/        Edge Functions
  config.toml                  verify_jwt for the functions
```
