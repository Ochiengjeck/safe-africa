# Deploying to cPanel

This app needs a **persistent Node.js process** — server actions, ISR revalidation,
and `proxy.ts` all require it. This guide is for cPanel hosts with
**Setup Node.js App** (Phusion Passenger) — confirmed available on the target
server (`safeafrika.com`, cPanel user `safeafrika`).

## Server facts (gathered via SSH, 2026-07-27)

- No `/etc/os-release` — normal for a jailed cPanel shell, not a problem.
- `openssl version` → `OpenSSL 1.1.1k FIPS` (25 Mar 2021)
- `git` 2.48.2 available
- No global `node` in `PATH` — only available once a Node app's virtualenv is
  activated via cPanel's Setup Node.js App
- `public_html` currently serves the old Laravel site; a backup already
  exists at `~/backup-12.21.2025_12-20-17_safeafrika.tar.gz`, so replacing it
  is safe
- Repo is public: `https://github.com/Ochiengjeck/safe-africa.git` — the
  server can `git clone` it directly, no deploy key needed

**Because we build directly on this server**, there's no cross-OS Prisma
engine mismatch to worry about — `npm install`'s `postinstall` hook
(`prisma generate`) will detect this exact machine's platform automatically.
No `binaryTargets` override needed.

**Because Passenger needs a plain `.js` entry point** (it can't run `next
start` directly), this repo has a small `server.js` at the root that wraps
Next's request handler — see `server.js`. It reads `process.env.PORT` /
`process.env.HOSTNAME`, which is exactly what Passenger injects.

## 1. Create the Node.js App in cPanel

**Setup Node.js App → Create Application**:

- **Node.js version**: pick the highest available — must be **≥ 20.9.0**
  (this app's `next` version requires it). If nothing ≥ 20.9 is offered,
  stop and ask the host to add a newer Node version before continuing.
- **Application mode**: Production
- **Application root**: a folder *outside* `public_html`, e.g. `safeafrika-app`
  (don't clone into `public_html` itself — cPanel manages the proxy from
  domain → app separately)
- **Application URL**: `safeafrika.com` (root domain) — this is what
  replaces the Laravel site; cPanel rewrites `public_html/.htaccess` to
  proxy all requests to the Node app, it doesn't delete the existing files
- **Application startup file**: `server.js`

Click Create. cPanel will show an "Enter to the virtual environment"
command — something like:

```bash
source /home/safeafrika/nodevenv/safeafrika-app/20/bin/activate && cd /home/safeafrika/safeafrika-app
```

Copy that exact command — you'll run it before every `npm`/`node` command
below, since there's no global Node otherwise.

## 2. Clone the app

```bash
# run the activate command cPanel gave you first, then:
cd ~
git clone https://github.com/Ochiengjeck/safe-africa.git safeafrika-app
cd safeafrika-app
```

(If cPanel already created a non-empty `safeafrika-app` directory with
placeholder files, clone into a temp dir and move contents over, or `git
init` + `git remote add origin ...` + `git pull` instead.)

## 3. Environment variables

Set these in the Node app's **Environment Variables** panel in cPanel (not a
`.env` file — `server.js` is a bare Node process; Passenger injects these,
`dotenv` isn't invoked at runtime for a custom server):

```
DATABASE_URL=<Neon pooled connection string>
DIRECT_URL=<Neon direct connection string>
AUTH_SECRET=<openssl rand -base64 32>
AUTH_URL=https://safeafrika.com
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
RESEND_API_KEY=...
NOTIFICATION_EMAIL=info@safeafrika.com
EMAIL_FROM=SAFE Africa <website@safeafrika.com>   # optional, once domain verified in Resend
```

`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` gets inlined into the client bundle at
**build time** — make sure it's already set (cPanel writes these into a
`.env` cPanel manages, sourced before build/start, so setting it here before
step 4 is enough).

Neon URLs must not contain `channel_binding=require` — copy them from Neon's
dashboard as-is.

## 4. Install and build (inside the activated venv)

```bash
source /home/safeafrika/nodevenv/safeafrika-app/20/bin/activate && cd /home/safeafrika/safeafrika-app
npm install          # triggers `prisma generate` via postinstall, correct engine for this box
npm run build        # next build — also type-checks
```

If the build is killed (OOM) on a constrained shared plan, that's the most
likely shared-hosting limit you'll hit — ask the host about the account's
memory cap, or build with `NODE_OPTIONS=--max-old-space-size=2048 npm run
build` if there's headroom.

## 5. Run migrations and seed (same activated venv)

```bash
npx prisma migrate deploy
npm run db:seed        # idempotent upserts — safe to rerun
```

## 6. Start the app

Back in cPanel's Setup Node.js App page, click **Restart**. Check the app's
log for startup errors (missing env var is the most common one).

Visit `https://safeafrika.com`:
- confirm the homepage renders (not the old Laravel site)
- `/admin/login` loads, and an unauthenticated visit to `/admin` redirects
  to it (exercises `proxy.ts`)
- log in, save something in the admin panel (round-trips through Prisma to
  Neon)
- test one Cloudinary upload and one contact-form submission (Resend) to
  confirm outbound calls aren't blocked by the host's firewall

## 7. Redeploying after changes

```bash
source /home/safeafrika/nodevenv/safeafrika-app/20/bin/activate && cd /home/safeafrika/safeafrika-app
git pull
npm install           # only needed if package.json changed
npx prisma migrate deploy   # only if new migrations
npm run build
```

Then **Restart** the app in cPanel. There's no zero-downtime swap on a
typical Passenger setup — expect a few seconds of downtime per restart.

## Known friction points on shared cPanel hosting

- **Resource limits**: Passenger apps on shared plans are often capped at a
  couple hundred MB RAM and a handful of processes — fine for a low-traffic
  brochure/CMS site, but watch for OOM restarts if traffic spikes, and
  expect the build step (`npm run build`) to be the most memory-hungry
  moment.
- **Image optimization**: `next/image` optimizes on request via `sharp`,
  which isn't in this project's dependencies. If it's missing on the server,
  Next either falls back to an unoptimized path or errors — add `sharp` as a
  dependency before deploying, or set `images.unoptimized: true` in
  `next.config.ts` if the host can't build its native binary.
- **No cron/queues**: this app has none today, but if you later add
  scheduled jobs, cPanel's own cron (calling a script or hitting an API
  route) is the only option — there's no background worker process here.
- **One process only**: don't expect the horizontal scaling or edge network
  Vercel gives you; ISR revalidation and caching are all in-process on
  whichever single Node instance Passenger keeps alive.
