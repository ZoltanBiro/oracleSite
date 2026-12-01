
# Personal Site — Modernization Step 5: Deployment Script

**Date:** 2026-12-01  
**Project:** zoltanbiro.ca (`personal-site`)  
**Scope:** Simple, manually triggered production deployment. No CI/CD pipeline or new automated test suite.

## Goal

Make routine deployments to the Oracle Cloud VM consistent, without introducing a hosting platform, GitHub Actions, or additional long-running services. The developer still decides when to deploy and SSHes into the VM to run one command.

## Current production architecture

- Node.js 26 and Express 5.
- `app.js` configures and exports the parent Express application.
- `server.js` starts the HTTP listener.
- Nginx terminates HTTPS and forwards traffic to Express at `127.0.0.1:8080`.
- PM2 manages a single process named `personal-site`; its registered script must be `server.js`.
- The deployed application exposes `GET /healthz`.
- NZT remains a separate, portable module mounted by the parent; this step does not change NZT internals.

## Deliverable

`scripts/deploy.sh` — a Bash script run **on the production VM** from the repository checkout. It uses no additional npm dependencies.

### What the script does

1. Changes to the repository root, regardless of which directory the script was invoked from.
2. Verifies that `git`, `npm`, `node`, `pm2`, and `curl` are available, and that Node.js 26 is active.
3. Requires a clean Git working tree, `.env`, `package-lock.json`, `server.js`, and `ecosystem.config.js`.
4. Checks that `.env` contains `PORT=8080`.
5. Checks that PM2 already has an application named `personal-site` registered against `server.js`. **It does not fix incorrect PM2 registration automatically.**
6. Records the previous Git revision and executes `git pull --ff-only`.
7. Runs `npm ci --omit=dev` to install production dependencies from the committed lockfile.
8. Restarts the app with `pm2 restart personal-site --update-env`.
9. Retries `http://127.0.0.1:8080/healthz` for a short period, then checks `https://zoltanbiro.ca/`.
10. Saves the PM2 process list only if the health checks pass, and prints the previous and new Git revisions.

## Local setup (one time)

Copy the script to `scripts/deploy.sh` in the source repository. From the local development checkout:

```bash
chmod +x scripts/deploy.sh
git add scripts/deploy.sh
git commit -m "Add production deployment script"
git push
```

For the initial deployment of the script, manually SSH into the Oracle VM and run:

```bash
cd ~/personal-site
git pull --ff-only
```

## Normal deployment workflow

After pushing changes to GitHub, SSH into the VM and run:

```bash
cd ~/personal-site
./scripts/deploy.sh
```

No separate invocation of `smoke-main.js` is required. The deploy script performs its own lightweight health checks.

## Prerequisites and safeguards

- Keep the production `.env` outside Git and ensure it includes `PORT=8080`. Never commit secrets.
- Keep `package-lock.json` in Git; `npm ci` requires it.
- Ensure PM2's `personal-site` entry points to the absolute path of `server.js`, not `app.js`.
- Keep `ecosystem.config.js` aligned with the current server entry point.
- The production working tree must be clean. Do not manually modify tracked source files on the VM.
- The script assumes the production checkout tracks the intended deployment branch and that Nginx proxies to port 8080.

## Failure and recovery

The script stops when a prerequisite, Git pull, npm install, PM2 restart, or health check fails. It reports the previous Git revision and suggests inspecting the PM2 logs when local health fails.

Useful checks:

```bash
pm2 status
pm2 show personal-site
pm2 logs personal-site --lines 50 --nostream
curl -i http://127.0.0.1:8080/healthz
curl -I https://zoltanbiro.ca/
```

**Important limitations:** The script does **not** automatically roll back Git changes or installed dependencies, and it is not a zero-downtime deployment system. If `git pull` or `npm ci` has completed and a later stage fails, the VM may require manual recovery. Keep the last known-good Git revision and a usable lockfile available for rollback.

## Not included

- GitHub Actions or any CI/CD platform.
- A new or expanded automated test suite.
- Automatic deployment when code is pushed.
- Automatic rollback, release directories, or multiple production instances.
- Changes to NZT internals.

The optional legacy `scripts/smoke-main.js` can be removed if it is no longer wanted, provided any `package.json` script or documentation referring to it is also updated. Its removal is **not** required for the deployment script to function.

## Outcome

A deliberately small, repeatable process: **push locally → SSH to the VM → run `./scripts/deploy.sh` → check health**. It prioritizes predictable deployment over additional tooling for a low-traffic personal website.

