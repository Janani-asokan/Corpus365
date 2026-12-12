#!/usr/bin/env bash
# Deploys the latest `main` if it changed (or always with --force):
# pull → build → migrate + bootstrap → restart. Safe to run from cron.
# The run that pulls a change to this script still executes the old copy;
# the new steps take effect from the following deploy.
set -euo pipefail
cd /opt/corpus365
exec 9>/var/lock/corpus365-deploy.lock
flock -n 9 || { echo "deploy already running"; exit 0; }

# The last successfully deployed commit is recorded only after a deploy finishes,
# so a failed build or migration is retried on the next run instead of skipped.
DEPLOYED_FILE=/opt/corpus365/.deployed-commit
git fetch --quiet origin main
TARGET=$(git rev-parse origin/main)
if [[ "${1:-}" != "--force" && -f "$DEPLOYED_FILE" && "$(cat "$DEPLOYED_FILE")" == "$TARGET" ]]; then
  exit 0
fi
git reset --quiet --hard "$TARGET"
echo "$(date -Is) deploying $(git rev-parse --short HEAD)"

COMPOSE="docker compose -f deploy/droplet/docker-compose.yml --env-file .env"
$COMPOSE build app
# Wait until PostgreSQL is healthy: on first boot it needs a few seconds to initialise.
$COMPOSE up -d --wait db
# Upgrade the schema before the new code takes traffic; a failure keeps the old version running.
for attempt in 1 2 3; do
  $COMPOSE run --rm --no-deps app sh -c "node dist/migrate.cjs && node dist/bootstrap.cjs" && break
  [ "$attempt" = 3 ] && exit 1
  echo "migration attempt $attempt failed; retrying"; sleep 5
done
$COMPOSE up -d --remove-orphans
# Caddy reads its config only at start. The Caddyfile is a single-file bind mount,
# and git replaces the file on update, so a running container keeps the old copy
# (a plain reload re-reads the stale file). Recreate the container instead; its
# certificates live in the caddy_data volume and are kept.
CADDY_HASH_FILE=/opt/corpus365/.caddyfile-hash-v2
CADDY_HASH=$(sha256sum deploy/droplet/Caddyfile | cut -d' ' -f1)
if [[ ! -f "$CADDY_HASH_FILE" || "$(cat "$CADDY_HASH_FILE")" != "$CADDY_HASH" ]]; then
  $COMPOSE up -d --no-deps --force-recreate caddy && echo "$CADDY_HASH" > "$CADDY_HASH_FILE"
fi
docker image prune -f >/dev/null
echo "$TARGET" > "$DEPLOYED_FILE"
echo "$(date -Is) deployed"
