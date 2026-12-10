#!/usr/bin/env bash
# Builds the single-page apps for one environment and publishes them as an atomic release on the shared host.
#
#   scripts/deploy-web.sh test|prod [app ...]      apps default to every deployable one (business, and marketplace/admin once they exist)
#   scripts/deploy-web.sh rollback test|prod <app> switches the app back to its previous release
#
# Each app lives in /var/www/aztrip/<env>/<app>/releases/<id>, and `current` is a symlink that is switched in one step,
# so visitors never see a half-uploaded site. Needs SSH by key (DEPLOY_HOST, default root@185.176.254.76).
set -euo pipefail
cd "$(dirname "$0")/.."

host="${DEPLOY_HOST:-root@185.176.254.76}"
sshopts="-o BatchMode=yes ${DEPLOY_SSH_OPTS:-}"
ssh_() { ssh $sshopts "$host" "$@"; }

if [ "${1:-}" = rollback ]; then
  env="${2:?test|prod}"; app="${3:?app}"; root="/var/www/aztrip/$env/$app"
  ssh_ "cd $root && prev=\$(ls -1 releases | sort | tail -2 | head -1) && [ -n \"\$prev\" ] && ln -sfn releases/\$prev current.tmp && mv -Tf current.tmp current && echo \"$app now serves \$prev\""
  exit 0
fi

env="${1:-}"
case "$env" in
  test) api="https://testapi.aztrip.online"; business="https://testbusiness.aztrip.online"; marketplace="https://test.aztrip.online" ;;
  # Until the cutover api.aztrip.online still belongs to the old product, so each Production site proxies /api on its own domain
  prod) api=""; business="https://business.aztrip.online"; marketplace="https://aztrip.online" ;;
  *) echo "usage: $0 test|prod [app ...]" >&2; exit 2 ;;
esac
shift || true
apps=("$@")
if [ ${#apps[@]} -eq 0 ]; then for a in marketplace business admin; do [ -d "apps/$a" ] && apps+=("$a"); done; fi

[ "${SKIP_INSTALL:-}" = 1 ] || npm ci --no-audit --no-fund
npm run typecheck
release="$(date -u +%Y%m%d%H%M%S)-$(git rev-parse --short=7 HEAD)"

for app in "${apps[@]}"; do
  echo "== $app -> $env (API: ${api:-same origin})"
  VITE_API_URL="$api" VITE_BUSINESS_URL="$business" VITE_MARKETPLACE_URL="$marketplace" VITE_APP_ENV="$env" npm run build -w "@aztrip/$app"
  root="/var/www/aztrip/$env/$app"
  ssh_ "mkdir -p $root/releases/$release"
  rsync -a --delete -e "ssh $sshopts" "apps/$app/dist/" "$host:$root/releases/$release/"
  ssh_ "cd $root && ln -sfn releases/$release current.tmp && mv -Tf current.tmp current && ls -1 releases | sort | head -n -5 | xargs -r -I{} rm -rf releases/{}"
  echo "   live: $release"
done
