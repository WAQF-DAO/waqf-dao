#!/usr/bin/env bash
set -euo pipefail

export PATH="/root/.foundry/bin:/root/.local/bin:${PATH}"
export BROWSER=/bin/true
unset DISPLAY

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXPLORER_DIR="${ROOT_DIR}/apps/explorer"
PROJECT_NAME="${CF_PAGES_PROJECT:-waqf-dao-explorer}"
BRANCH_NAME="${CF_PAGES_BRANCH:-main}"
CF_ALLOW_CREATE="${CF_ALLOW_CREATE:-0}"

echo "=== [1/3] Typecheck, Merkle + AI CIO Parity Tests & Vite Production Build ==="
cd "${EXPLORER_DIR}"
npm run typecheck
npm run test
npm run build

run_wrangler() {
  if [[ -x /usr/local/bin/vault-env ]]; then
    if ! mountpoint -q /root/vault; then
      echo "ERROR: /root/vault is locked. Run 'vault-open' via SSH before deploying." >&2
      exit 1
    fi
    /usr/local/bin/vault-env npx wrangler "$@"
  else
    npx wrangler "$@"
  fi
}

echo "=== [2/3] Verifying Cloudflare Pages project '${PROJECT_NAME}' ==="
if ! command -v npx >/dev/null 2>&1; then
  echo "ERROR: npx is required to run Cloudflare Wrangler." >&2
  exit 1
fi

# Verify token or vault wrangler session cleanly without creating accidental duplicates on another account
PROJECT_LIST_OUTPUT="$(run_wrangler pages project list 2>&1 || true)"
if ! grep -qw "${PROJECT_NAME}" <<< "${PROJECT_LIST_OUTPUT}"; then
  if [[ "${CF_ALLOW_CREATE}" == "1" ]]; then
    echo "Creating Cloudflare Pages project '${PROJECT_NAME}' (CF_ALLOW_CREATE=1)..."
    run_wrangler pages project create "${PROJECT_NAME}" --production-branch "${BRANCH_NAME}"
  else
    cat >&2 <<EOF
ABORT: Cloudflare Pages project '${PROJECT_NAME}' was not found in the active Wrangler/API session.
To avoid creating a duplicate project under a different Cloudflare account (which would NOT update
https://${PROJECT_NAME}.pages.dev), deployment was stopped.

Next steps to deploy live:
  1. Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID for the owning Cloudflare account in /root/vault/secrets.env
     (or connect GitHub repo WAQF-DAO/waqf-dao directly inside Cloudflare Pages Dashboard), OR
  2. Re-run with CF_ALLOW_CREATE=1 only if you intentionally want to provision a new Pages project.

Wrangler output:
${PROJECT_LIST_OUTPUT}
EOF
    exit 2
  fi
fi

echo "=== [3/3] Deploying '${PROJECT_NAME}' to Cloudflare Pages ==="
run_wrangler pages deploy "${EXPLORER_DIR}/dist" \
  --project-name "${PROJECT_NAME}" \
  --branch "${BRANCH_NAME}" \
  --commit-dirty=true
