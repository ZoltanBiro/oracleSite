# December 2026 parent-server modernization

Scope: parent website only; NZT module, `ARCHIVE/`, and `claude_context/` preserved without edits.

## Removed

- Root legacy NZT files: `routes/nzt.js`, `views/nzt/`, `views/layouts/nzt-layout.ejs`, `data/nzt/`.
- Old unreferenced CSS/templates and duplicate NZT promo images (active references already point to `/nzt/assets/images/`).
- `.env~` editor backup, parent `config/db.js`, `models/README.md`, and global Mongo/session middleware.
- Legacy `example-app` placeholder from Labs router.

## Added/changed

- `app.js` exports a configurable Express app and mounts NZT before parent middleware.
- `server.js` controls process startup and handles SIGTERM/SIGINT.
- `middleware/` for parent request logs and 404/500 handling.
- Helmet parent-only security headers/CSP; Pino JSON logs; `/healthz`; tests.
- PM2 ecosystem entry updated to `server.js`.
- Parent dependency manifest targets Express 5 and Node 26.

## Deployment blocker: new npm lockfile needed

The supplied `package-lock.json` locked Express 4 and MongoDB/session dependencies. It was intentionally **not preserved**, and no fake regenerated lockfile was produced: npm registry DNS was unavailable in this environment. On a development machine with npm registry access, run `npm install`, review and commit the generated `package-lock.json`, run `npm ci && npm test && npm run smoke` against a local server, and only then deploy.

**Do not run `npm ci` on this ZIP before regenerating and committing the lockfile; it will fail.**

## Important operational checks

- `.env` production `PORT=8080` and `HOST=127.0.0.1`; when PM2 restarts use `--update-env`.
- Verify `/`, `/about`, `/projects`, `/blog`, `/resume`, `/labs`, `/nzt`, `/healthz`, 404 response, CSS and font loading.
- Confirm current authentication/session use outside the uploaded source before removing any live MongoDB process. This change does not stop or uninstall MongoDB on the VM.
- `helmet` and `pino` versions must be installed and tested with the generated lockfile.
- PM2 process entry path changes from `app.js` to `server.js`; PM2 may require `pm2 delete personal-site && pm2 start ecosystem.config.js` if its saved script path does not update on `restart`. Verify before `pm2 save`.
