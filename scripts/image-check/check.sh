#!/usr/bin/env bash
#
# scripts/image-check/check.sh <api|jobs|public|admin> — Story 14.9 (AC8).
#
# Starts ONE image the way a deployment does and stops it again: the settings, health check and stop time are those of the real
# infra/dokploy/compose.yaml, laid under compose.check.yaml (a database of its own, a stand-in for Google, no route in or out).
# Until this story none of the images built or started, and nothing in CI noticed.
#
# The image must be built already, from the root of the checkout:
#   docker build -f apps/<app>/Dockerfile -t twt-check/<app>:check .
# Needs Docker 25 with Compose 2.24, Node, and `pnpm install` done (for the migrations). IMAGE_TAG names another tag; COMPOSE another
# command for `docker compose`.
#
# ⛔ What this does not prove: that a value the operator sets is right, that Google answers as the stand-in does, or that a job does its work.
set -euo pipefail

app="${1:-}"
case "$app" in api | jobs | public | admin) ;; *) echo "usage: $0 <api|jobs|public|admin>" >&2; exit 2 ;; esac

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
export IMAGE_TAG="${IMAGE_TAG:-check}" CHECK_INSIDE="$here/inside"

# ⛔ Only these: Compose ranks the shell's own variables above check.env, and a SERVICE_DATABASE_URL set there would be used.
clean=(env -i "PATH=$PATH" "HOME=$HOME" "IMAGE_TAG=$IMAGE_TAG" "CHECK_INSIDE=$CHECK_INSIDE")
for name in DOCKER_HOST DOCKER_CONTEXT DOCKER_CONFIG DOCKER_CERT_PATH DOCKER_TLS_VERIFY XDG_RUNTIME_DIR; do
  [ -z "${!name:-}" ] || clean+=("$name=${!name}")
done
compose() {
  # shellcheck disable=SC2086 # COMPOSE may be two words
  "${clean[@]}" ${COMPOSE:-docker compose} -p "twt-check-$app-$IMAGE_TAG" --env-file "$here/check.env" -f "$root/infra/dokploy/compose.yaml" -f "$here/compose.check.yaml" "$@" \
    2> >(grep -v 'variable is not set' >&2) # an optional setting: Compose says so each time
}
say() { printf '\n── %s\n' "$*"; }
fail() { printf '\n✗ %s: %s\n' "$app" "$*" >&2; exit 1; }
finish() {
  local code=$?
  if [ "$code" != 0 ]; then
    say "what $app wrote"
    compose logs --no-color --tail 60 "$app" 2>&1 | cut -c1-1200 || true
    [ "$app" != api ] || compose logs --no-color --tail 20 clamav 2>&1 | cut -c1-400 || true
  fi
  compose down --volumes --timeout 1 >/dev/null 2>&1 || true
  exit "$code"
}
trap finish EXIT

if [ "$app" != admin ]; then
  say "a database, migrated by the login a deployment has"
  compose up -d --wait postgres
  address="$(compose port postgres 5432)"
  # From the checkout, as before a deployment. ⛔ Not the settings of the shell this runs in, and ⛔ not a cloud database: the two that
  # choose one are set EMPTY, not removed, because the migration reads packages/domain/.env for whatever is not set.
  # Story 14.13: that login is no superuser (inside/deployment-login.sql). CI's other databases are migrated by one, which hides what
  # stops a real first deployment.
  wrote="$(cd "$root" && env GOOGLE_APPLICATION_CREDENTIALS= DRIZZLE_FORCE_SECRET_MANAGER= NODE_ENV=development \
    DATABASE_URL="postgresql://twt_check_app:devpass@$address/twt_check?sslmode=disable" pnpm --silent db:migrate 2>&1)" || {
    # Each line cut, ⛔ not the whole: Postgres's reason and the way out are its last lines.
    printf '%s\n' "$wrote" | cut -c1-1200 >&2
    fail "the migrations do not run for a login that is no superuser"
  }
  tail -1 <<<"$wrote"

  as_app() { compose exec -T postgres psql "postgresql://twt_check_app:devpass@127.0.0.1/twt_check" -v ON_ERROR_STOP=1 -qAt -c "$1" 2>&1; }
  # Every request does the first; the second is the jobs' role, with rights of its own that the app's login must not have.
  seen="$(as_app 'BEGIN; SET LOCAL ROLE twt_app; SELECT current_user; ROLLBACK')" || true
  [ "$seen" = twt_app ] || fail "the app's login cannot switch into twt_app: $seen"
  seen="$(as_app 'SET ROLE twt_service')" && fail "the app's login can switch into twt_service"
  [[ "$seen" == *'permission denied to set role "twt_service"'* ]] || fail "asked for twt_service, the database said: $seen"
  # Nor its rights without the switch: SET ROLE alone would not show a membership that hands them over by inheritance.
  seen="$(as_app "SELECT pg_has_role('twt_check_app', 'twt_service', 'USAGE')")" || true
  [ "$seen" = f ] || fail "the app's login has the rights of twt_service without switching: $seen"
  seen="$(as_app "SELECT string_agg(rolname, ' ' ORDER BY rolname) FROM pg_roles WHERE (rolname IN ('twt_app', 'twt_service') AND NOT rolcanlogin
    OR rolname = 'twt_check_app') AND NOT rolsuper AND NOT rolbypassrls")" || true
  [ "$seen" = 'twt_app twt_check_app twt_service' ] || fail "a role may log in, is a superuser or has BYPASSRLS; in order are only: $seen"
  echo "the login that ran them may switch into twt_app, not into twt_service"
fi

if [ "$app" = api ]; then
  say "the file scanner" # Story 7.23 (AC10): the REAL one, with the settings of compose.yaml, which pulls it
  from=$(date +%s)
  compose up -d --no-deps --wait --wait-timeout 180 clamav || fail "the file scanner does not start"
  echo "ClamAV answers after $(($(date +%s) - from)) s"
fi

say "start"
from=$(date +%s)
# api and jobs: until their own health check is content. public and admin have none.
compose up -d --no-deps --pull never --wait --wait-timeout 150 "$app" || fail "it does not start"
container="$(compose ps -q "$app")"
echo "$app answers after $(($(date +%s) - from)) s"

say "ask"
case "$app" in
  api)
    docker exec -i "$container" node --input-type=module - <"$here/ask-api.mjs" || fail "the sign-in is not answered as it should be"
    docker exec "$container" node --import tsx /check/probe-api.mts || fail "a part of the image does not work"
    docker exec "$container" node --import tsx /check/probe-scanner.mts answers || fail "the file scanner does not say what it should"
    compose stop clamav >/dev/null 2>&1
    docker exec "$container" node --import tsx /check/probe-scanner.mts stopped || fail "with the file scanner stopped, a file was not refused"
    ;;
  jobs) docker exec "$container" wget -qO- http://127.0.0.1:8080/health ;;
  public)
    pages=() # not `mapfile`: the Mac's own Bash (3.2) has none
    while IFS= read -r line; do pages+=("$line"); done < <(node "$here/public-pages.mjs")
    [ "${#pages[@]}" -gt 10 ] || fail "the public site has no pages to ask for"
    for _ in $(seq 1 30); do docker exec "$container" wget -qO /dev/null http://127.0.0.1:4321/peer-request 2>/dev/null && break; sleep 1; done
    docker exec -i "$container" node --input-type=module - "${pages[@]}" <"$here/ask-public.mjs" || fail "a page is not answered as it should be"
    ;;
  admin)
    # It has no health check, so it is "started" before nginx listens.
    for _ in $(seq 1 30); do page="$(docker exec "$container" wget -qO- http://127.0.0.1/login 2>/dev/null)" && break; sleep 1; done
    [ -n "${page:-}" ] || fail "/login does not answer"
    [[ "$page" == *'<div id="root"'* ]] || fail "/login is not the admin site"
    echo "/login shows the admin site"
    ;;
esac

if [ "$app" != admin ]; then
  say "what is inside"
  [ "$(docker exec "$container" id -un)" = node ] || fail "it does not run as the user node"
  ! docker exec "$container" test -e /app/node_modules/expo || fail "the phone app's packages are in the image"
  echo "runs as node, without the phone app; $(docker exec "$container" du -sxm / 2>/dev/null | cut -f1) MB"
fi
if [ "$app" = api ] || [ "$app" = jobs ]; then
  # No bucket is set: each kind of upload is refused, and one line says so (AC5).
  # `|| true`: with no such line `grep` fails, and the script would end here without saying why.
  buckets="$(compose logs --no-color "$app" 2>&1 | { grep -oE 'boot: [A-Z_]+_BUCKET is NOT set' || true; } | sort -u | wc -l | tr -d ' ')"
  expected=6; [ "$app" = api ] || expected=3
  [ "$buckets" = "$expected" ] || fail "$buckets lines about a missing bucket, not $expected"
  echo "$buckets kinds of upload are refused, and the log says so"
fi

say "stop"
from=$(date +%s)
compose stop "$app" >/dev/null 2>&1
code="$(docker inspect -f '{{.State.ExitCode}}' "$container")"
# Astro's server has no way to stop by itself: Docker's own first process ends it, 128 + 15.
expected=0; [ "$app" != public ] || expected=143
[ "$code" = "$expected" ] || fail "it ended with code $code, not $expected"
printf '\n✓ %s: built, started, asked, and stopped after %s s with code %s\n' "$app" "$(($(date +%s) - from))" "$code"
