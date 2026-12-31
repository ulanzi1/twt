# Dockerfile for @twt/jobs, the pg-boss worker. Built from the root of the checkout: `docker build -f apps/jobs/Dockerfile .` (needs
# BuildKit).
#
# The worker runs FROM ITS SOURCE, through `tsx` (Story 14.9, `2026-12-31-753` DL1; why: apps/api/Dockerfile). `boot.ts` starts the
# queue, registers the workers, schedules the crons, answers /health on 8080, and finishes its running work on SIGTERM.

# ---------- base ----------
FROM node:22.22.2-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
WORKDIR /app
# Without it pnpm asks before it replaces a node_modules folder, and stops where nobody can answer.
ENV CI=true

# ---------- deps: the source and its production packages ----------
FROM base AS deps
COPY . .
# The two `--config` flags: apps/api/Dockerfile says why. ⛔ No `pnpm fetch`.
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
      --config.node-linker=isolated --config.shamefully-hoist=true --filter "@twt/jobs..." \
  && rm -rf apps/*/tests packages/*/tests

# ---------- runtime ----------
FROM node:22.22.2-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
# The rule files, read from the root (apps/api/Dockerfile says what happens without them).
COPY --from=deps /app/package.json /app/governance_boundary.yaml /app/fr-100-non-add.yaml ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
COPY --from=deps /app/apps/jobs ./apps/jobs
USER node
CMD ["node", "--import", "tsx", "apps/jobs/src/boot.ts"]
