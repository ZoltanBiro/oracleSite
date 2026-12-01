
#!/usr/bin/env bash
set -Eeuo pipefail

# Personal Site — Production Deployment
# Run from the production checkout: ./deploy.sh

# Move to the repository root (where deploy.sh lives)
cd "$(dirname "${BASH_SOURCE[0]}")"

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

info() {
  printf '\n==> %s\n' "$*"
}

trap 'printf "\nDeployment stopped at line %s. Check the error above.\n" "$LINENO" >&2' ERR

# --------------------------------------------------
# 1. Prerequisites
# --------------------------------------------------

info 'Checking prerequisites'

for cmd in git npm node pm2 curl; do
  command -v "$cmd" >/dev/null ||
    fail "$cmd is not installed"
done

git rev-parse --is-inside-work-tree >/dev/null 2>&1 ||
  fail 'Not inside a Git repository'

[[ "$(node -p 'process.versions.node.split(".")[0]')" == '26' ]] ||
  fail 'Node.js 26 is required (run: nvm use 26)'

[[ -z "$(git status --porcelain)" ]] ||
  fail 'Git working tree is not clean; commit or stash changes first'

[[ -f .env ]] ||
  fail 'Missing .env file'

[[ -f package-lock.json ]] ||
  fail 'Missing package-lock.json'

[[ -f server.js && -f ecosystem.config.js ]] ||
  fail 'server.js or ecosystem.config.js is missing'

grep -Eq '^[[:space:]]*PORT[[:space:]]*=[[:space:]]*8080[[:space:]]*$' .env ||
  fail 'Expected PORT=8080 in .env'

# --------------------------------------------------
# 2. Verify PM2 Configuration
# --------------------------------------------------

info 'Checking PM2 entry point'

pm2 jlist | node -e '
const path = require("node:path");

let body = "";

process.stdin.on("data", x => body += x);

process.stdin.on("end", () => {
  const app = JSON.parse(body).find(
    p => p.name === "personal-site"
  );

  if (!app) {
    console.error("PM2 app personal-site is missing");
    process.exitCode = 1;
    return;
  }

  const script = app.pm2_env?.pm_exec_path;

  if (
    !script ||
    path.resolve(script) !== path.resolve("server.js")
  ) {
    console.error(
      `PM2 points to ${script || "an unknown script"}, not server.js.`
    );
    console.error(
      "Fix the PM2 registration before deploying."
    );
    process.exitCode = 1;
  }
});
'

# --------------------------------------------------
# 3. Update Source Code
# --------------------------------------------------

PREVIOUS_COMMIT="$(git rev-parse HEAD)"

info "Current revision: $(git rev-parse --short HEAD)"
info 'Pulling latest changes'

git pull --ff-only

# --------------------------------------------------
# 4. Install Dependencies Only When Necessary
# --------------------------------------------------

info 'Checking for dependency changes'

if [[ ! -d node_modules ]] ||
   ! git diff --quiet "$PREVIOUS_COMMIT" HEAD -- \
     package.json package-lock.json; then

  info 'Dependencies changed or missing; running npm ci'
  npm ci --omit=dev

else

  info 'Dependencies unchanged; skipping npm install'

fi

# --------------------------------------------------
# 5. Restart Application
# --------------------------------------------------

info 'Restarting personal-site'

pm2 restart personal-site --update-env

# --------------------------------------------------
# 6. Check Local Application Health
# --------------------------------------------------

info 'Checking Express health at 127.0.0.1:8080'

healthy=0

for attempt in 1 2 3 4 5 6 7 8 9 10; do

  if curl \
    --fail \
    --silent \
    --show-error \
    --max-time 3 \
    http://127.0.0.1:8080/healthz \
    >/dev/null 2>&1; then

    healthy=1
    break

  fi

  sleep 1

done

if [[ "$healthy" -ne 1 ]]; then

  printf 'Health check failed.\n' >&2
  printf 'Previous Git revision: %s\n' "$PREVIOUS_COMMIT" >&2
  printf 'Inspect: pm2 logs personal-site --lines 50 --nostream\n' >&2
  printf 'Do not run pm2 save until the site is working.\n' >&2

  exit 1

fi

# --------------------------------------------------
# 7. Check Public Website
# --------------------------------------------------

info 'Checking public HTTPS endpoint'

curl \
  --fail \
  --silent \
  --show-error \
  --max-time 10 \
  --output /dev/null \
  https://zoltanbiro.ca/ ||
  fail 'Local health works, but public HTTPS check failed'

# --------------------------------------------------
# 8. Save PM2 State
# --------------------------------------------------

info 'Deployment healthy; saving PM2 process list'

pm2 save

printf '\nDeployment successful: %s -> %s\n' \
  "$(git rev-parse --short "$PREVIOUS_COMMIT")" \
  "$(git rev-parse --short HEAD)"

