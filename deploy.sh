
#!/usr/bin/env bash
set -Eeuo pipefail

# Run from the production checkout: ./scripts/deploy.sh
cd "$(dirname "${BASH_SOURCE[0]}")/.."

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
info() { printf '\n==> %s\n' "$*"; }
trap 'printf "\nDeployment stopped at line %s. Check the error above.\n" "$LINENO" >&2' ERR

command -v git >/dev/null || fail 'git is not installed'
command -v npm >/dev/null || fail 'npm is not installed'
command -v node >/dev/null || fail 'node is not installed'
command -v pm2 >/dev/null || fail 'pm2 is not installed'
command -v curl >/dev/null || fail 'curl is not installed'

[[ "$(node -p 'process.versions.node.split(".")[0]')" == '26' ]] || fail 'Node.js 26 is required (run: nvm use 26)'
[[ -z "$(git status --porcelain)" ]] || fail 'Git working tree is not clean; commit or stash changes first'
[[ -f .env ]] || fail 'Missing .env file: configure PORT=8080 before deployment'
[[ -f package-lock.json ]] || fail 'Missing package-lock.json: create and commit it locally first'
[[ -f server.js && -f ecosystem.config.js ]] || fail 'server.js or ecosystem.config.js is missing'

grep -Eq '^[[:space:]]*PORT[[:space:]]*=[[:space:]]*8080[[:space:]]*$' .env || fail 'Expected PORT=8080 in .env'

# The PM2 registration is persistent. A restart does not change its saved script path.
info 'Checking PM2 entry point'
pm2 jlist | node -e '
const path = require("node:path");
let body = "";
process.stdin.on("data", x => body += x);
process.stdin.on("end", () => {
  const app = JSON.parse(body).find(p => p.name === "personal-site");
  if (!app) { console.error("PM2 app personal-site is missing"); process.exitCode = 1; return; }
  const script = app.pm2_env?.pm_exec_path;
  if (!script || path.resolve(script) !== path.resolve("server.js")) {
    console.error(`PM2 currently points to ${script || "an unknown script"}, not server.js.`);
    console.error("Fix the PM2 registration separately before deploying.");
    process.exitCode = 1;
  }
});
'

PREVIOUS_COMMIT="$(git rev-parse --short HEAD)"
info "Current revision: $PREVIOUS_COMMIT"
info 'Fetching and fast-forwarding the production branch'
git pull --ff-only

info 'Installing dependencies from committed lockfile'
npm ci --omit=dev

info 'Restarting personal-site'
pm2 restart personal-site --update-env

info 'Checking Express health at 127.0.0.1:8080'
healthy=0
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent --show-error --max-time 3 http://127.0.0.1:8080/healthz >/dev/null 2>&1; then
    healthy=1
    break
  fi
  sleep 1
done

if [[ "$healthy" -ne 1 ]]; then
  printf 'Health check failed. Previous Git revision: %s\n' "$PREVIOUS_COMMIT" >&2
  printf 'Inspect: pm2 logs personal-site --lines 50 --nostream\n' >&2
  printf 'Do not run pm2 save until the site is working.\n' >&2
  exit 1
fi

info 'Checking public HTTPS endpoint'
curl --fail --silent --show-error --max-time 10 --output /dev/null https://zoltanbiro.ca/ || fail 'Local health works, but public HTTPS check failed'

info 'Deployment healthy; saving PM2 process list'
pm2 save
printf '\nDeployment successful: %s -> %s\n' "$PREVIOUS_COMMIT" "$(git rev-parse --short HEAD)"

