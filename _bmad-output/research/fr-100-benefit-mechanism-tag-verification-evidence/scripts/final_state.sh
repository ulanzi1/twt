#!/usr/bin/env bash
# Story 14.5 AC-1 (b) — the LIVE-SCHEMA leg: a source INDEPENDENT of the CI gate (which reads SQL files only).
# A FRESH database in a throwaway container (⛔ the shell's :5432): every migration applied, then the v1
# Niyamavali seed loaded with psql -f (no script or harness loads it — the tests copy or read it), then
# the questions asked of the database itself. The database is dropped at the end.
#
# Usage (repo root):  bash _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/final_state.sh \
#                       > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/live-schema.txt 2>&1
# Needs: docker container `twt-14-5-pg` (postgres:16.16-alpine on :5491, user twt_dev_app / devpass); psql on PATH.
set -euo pipefail
PORT=5491
DB=twt_final_14_5
ADMIN_URL="postgresql://twt_dev_app:devpass@127.0.0.1:${PORT}/postgres?sslmode=disable"
URL="postgresql://twt_dev_app:devpass@127.0.0.1:${PORT}/${DB}?sslmode=disable"
SEED=packages/domain/seed/niyamavali-v1-clauses.sql

echo "# Story 14.5 — live-schema leg (AC-1 (b))"
echo "# HEAD $(git rev-parse --short HEAD) ($(git log -1 --format=%cI)); run $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "# server: $(psql "$ADMIN_URL" -Atc 'show server_version')"
psql "$ADMIN_URL" -qc "DROP DATABASE IF EXISTS ${DB} WITH (FORCE)" -c "CREATE DATABASE ${DB}"
echo; echo "## 1. migrate (pnpm --filter @twt/domain db:migrate)"
DATABASE_URL="$URL" pnpm --filter @twt/domain db:migrate 2>&1 | grep '^\[migrate\]'
psql "$URL" -Atc "SELECT 'migrations applied: ' || count(*) FROM drizzle.__drizzle_migrations"
echo "migration files on disk: $(ls packages/domain/migrations/*.sql | wc -l | tr -d ' ') (highest: $(ls packages/domain/migrations/*.sql | tail -1 | xargs basename))"
echo; echo "## 2. seed (psql -v ON_ERROR_STOP=1 -f ${SEED})"
psql "$URL" -v ON_ERROR_STOP=1 -q -f "$SEED"
echo "seed loaded"

q() { echo; echo "\$ $1"; psql "$URL" -P pager=off -c "$1"; }
echo; echo "## 3. what the database holds"
q "SELECT 'clause_versions' AS tbl, benefit_mechanism, count(*) FROM clause_versions GROUP BY 2 UNION ALL SELECT 'clause_drafts', benefit_mechanism, count(*) FROM clause_drafts GROUP BY 2 UNION ALL SELECT 'pools', benefit_mechanism, count(*) FROM pools GROUP BY 2 ORDER BY 1, 2"
q "SELECT (SELECT count(*) FROM clause_versions) AS clause_versions_rows, (SELECT count(*) FROM clause_drafts) AS clause_drafts_rows, (SELECT count(*) FROM pools) AS pools_rows"
q "SELECT enumsortorder, enumlabel FROM pg_enum WHERE enumtypid = 'benefit_mechanism'::regtype ORDER BY enumsortorder"
q "SELECT c.relname AS tbl, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS not_null FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND a.atttypid = 'benefit_mechanism'::regtype AND NOT a.attisdropped ORDER BY 1"
echo; echo "## 4. what the database refuses (migration 0238)"
q "SELECT conrelid::regclass AS tbl, conname, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname LIKE '%benefit_mechanism%' ORDER BY 1"
q "SELECT tgname, tgrelid::regclass AS tbl, tgenabled FROM pg_trigger WHERE tgfoid = 'clause_versions_reject_immutable_update'::regproc"
echo; echo "\$ SELECT pg_get_functiondef('clause_versions_reject_immutable_update'::regproc)"
psql "$URL" -Atc "SELECT pg_get_functiondef('clause_versions_reject_immutable_update'::regproc)"
echo; echo "## 5. probes (each in a rolled-back transaction; ON_ERROR_STOP off so the refusal is printed)"
probe() { echo; echo "\$ BEGIN; $1; ROLLBACK;"; psql "$URL" -v VERBOSITY=verbose -c "BEGIN" -c "$1" -c "ROLLBACK" 2>&1 | grep -E 'ERROR|DETAIL|INSERT|UPDATE' || true; }
probe "INSERT INTO clause_versions (clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism) VALUES ('niy.probe.r1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1, now(), '{}'::jsonb, 'reserve')"
probe "INSERT INTO clause_versions (clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism) VALUES ('niy.probe.r1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1, now(), '{}'::jsonb, 'pool')"
probe "UPDATE clause_versions SET benefit_mechanism = 'reserve' WHERE clause_id = 'niy.contribution-discipline.r7-a'"
probe "INSERT INTO clause_drafts (pariwar_id, clause_id, operation, payload, effective_date, benefit_mechanism, authored_by_actor) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'niy.probe.r2', 'create', '{}'::jsonb, now(), 'reserve', gen_random_uuid())"
psql "$ADMIN_URL" -qc "DROP DATABASE ${DB} WITH (FORCE)"
echo; echo "# ${DB} dropped"
