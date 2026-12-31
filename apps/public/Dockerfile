# Dockerfile for @twt/public — the public Astro 6 Node-standalone server (Story 2.5, AR-48). Built from the root of the checkout:
# `docker build -f apps/public/Dockerfile .` (needs BuildKit).
#
# `astro build` bundles the @twt/* workspace packages INTO the server entry (astro.config `vite.ssr.noExternal`), so the runtime needs no
# workspace source; its third-party deps (pg, drizzle-orm, zod, @astrojs/*, …) stay external, so it carries their production install.

# ---------- base ----------
FROM node:22.22.2-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
WORKDIR /app
# Without it pnpm asks before it replaces a node_modules folder, and stops where nobody can answer.
ENV CI=true

# ---------- source ----------
FROM base AS source
COPY . .

# ---------- build ----------
FROM source AS build
# Not `pnpm build`: that also measures the page weights, a check of CI's own.
RUN pnpm install --frozen-lockfile --filter "@twt/public..." && pnpm --filter @twt/public exec astro build

# ---------- deps: the production packages ----------
FROM source AS deps
# The two `--config` flags: apps/api/Dockerfile says why. ⛔ No `pnpm fetch`.
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
      --config.node-linker=isolated --config.shamefully-hoist=true --filter "@twt/public..."

# ---------- runtime ----------
FROM node:22.22.2-alpine AS runtime
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
WORKDIR /app
# The @twt/* links in here lead nowhere: those packages are inside the server entry.
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/apps/public/dist ./apps/public/dist
COPY --from=build /app/apps/public/package.json ./apps/public/
USER node
EXPOSE 4321
# Astro Node standalone server entry (@astrojs/node standalone output). ⚠ It ignores the stop signal as a container's first process:
# run it with Docker's own (`init: true` in infra/dokploy/compose.yaml).
CMD ["node", "apps/public/dist/server/entry.mjs"]
