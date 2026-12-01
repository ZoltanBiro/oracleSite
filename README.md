# Personal site (zoltanbiro.ca)

Express 5 / EJS parent website for Home, About, Projects, Resume, Blog and Labs. The independent New Zork Times application lives entirely in `nzt/` and mounts at `/nzt`. `ARCHIVE/` and `claude_context/` are intentionally preserved historical records.

## Architecture

- `app.js`: exports `createApp()`; configures the parent EJS pages, static mounts, security headers, HTTP logging, `/healthz` and parent 404/error pages. NZT mounts before parent middleware.
- `server.js`: loads `.env`, starts HTTP listening, handles graceful termination.
- `routes/main.js`, `routes/labs.js`: parent page routes.
- `data/projects.js`, `data/posts.js`, `data/site-links.js`: parent-only content.
- `middleware/errors.js`, `middleware/logging.js`: parent-only request concerns.
- `nzt/`: portable NZT app, with its own content, templates, assets, and tests; not modified by this refactor.

There is no parent MongoDB connection or session middleware. Any future app that needs sessions or database persistence should own those dependencies and configure them locally.

## Install and run

Node 26 is the intended runtime (`nvm use` reads `.nvmrc`). **The uploaded source still had an Express 4 lockfile; it was removed because registry access was unavailable during the refactor.** Generate a new, matching lockfile on an internet-connected development machine before deploying:

```bash
nvm use
npm install
npm ci
npm test
npm run dev
```

Then, in another terminal:

```bash
npm run smoke
```

The smoke test assumes the local site is on `http://127.0.0.1:3000` (override with `SITE_URL`). Visit `/nzt` and check the pages and asset links as well. Commit the newly generated `package-lock.json` alongside the changes. For production, use `npm ci --omit=dev` **after** committing the new lockfile.

## Environment and deployment

Copy `.env.example` to `.env` locally. On the Oracle VM retain `PORT=8080`, `NODE_ENV=production`, and `HOST=127.0.0.1` so Nginx can reach Express over localhost. No session secret or MongoDB URI is required by the parent site.

The PM2 ecosystem file now starts `server.js`, rather than `app.js`. After deploying the tested source, run `pm2 restart personal-site --update-env`, verify `pm2 status` and `/healthz`, and check the existing public routes. Nginx, Certbot and the independent NZT module are not changed by this source refactor.

PM2 collects JSON logs emitted by Pino. Logs intentionally exclude request bodies, headers, cookies, and query values. Set `LOG_LEVEL=warn` to reduce non-error log volume on the small VM. Parent pages use Helmet security headers; verify external Google Fonts load correctly in the browser.

## Checks

`npm test` runs Node built-in offline source checks. `npm run smoke` performs real HTTP route, asset and header tests against a running site. No actual HTTP test was run in the offline editing environment; verify locally before production deployment.
