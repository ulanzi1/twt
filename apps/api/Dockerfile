# Dockerfile for @twt/api. Built from the root of the checkout: `docker build -f apps/api/Dockerfile .` (needs BuildKit).
#
# The api runs FROM ITS SOURCE, through `tsx`, as in development and in the tests (Story 14.9, `2026-12-31-753` DL1): the workspace
# packages are TypeScript to Node (their `main` is `src/index.ts`), so the built files cannot run. A start takes about 10 s; the health
# check in infra/dokploy/compose.yaml waits for it.

# ---------- base ----------
FROM node:22.22.2-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
WORKDIR /app
# Without it pnpm asks before it replaces a node_modules folder, and stops where nobody can answer.
ENV CI=true

# ---------- deps: the source and its production packages ----------
FROM base AS deps
COPY . .
# The two `--config` flags are this install's own: the repo's `node-linker=hoisted` (for the phone app) puts EVERY package of the
# workspace into the image, `expo` among them, whatever `--filter` says. ⛔ No `pnpm fetch`: it brings them all back.
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
      --config.node-linker=isolated --config.shamefully-hoist=true --filter "@twt/api..." \
  && rm -rf apps/*/tests packages/*/tests

# ---------- runtime ----------
FROM node:22.22.2-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Headless Chromium for the Story 8.7 Contribution Note PDF renderer (D1 — the only engine that both
# shapes Devanagari correctly, via HarfBuzz, and exports a tagged PDF).
#
# The distro package, NOT a puppeteer-managed download: `puppeteer` bundles a glibc Chromium that does
# not run on this musl base at all, which is why the adapter uses `puppeteer-core` and takes the binary
# path by injection. This is a materially heavier runtime image than before — Chromium and its runtime
# libraries are the largest thing in it — and that cost is the price of the AC2 rendering guarantees.
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates
ENV CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser

# The rule files, read from the root while the server runs. ⚠ It STARTS without them: without the first no feature flag can be set, and
# without the second the check of Rule FR-100 SILENTLY loses one of its names. scripts/image-check asks for both.
COPY --from=deps /app/package.json /app/governance_boundary.yaml /app/fr-100-non-add.yaml ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
# The api imports @twt/jobs.
COPY --from=deps /app/apps/jobs ./apps/jobs
# With `assets/`, the vendored Devanagari faces (Story 8.7, D5). LOAD-BEARING, not optional: the Note template inlines
# these as data URIs, so the rendered document carries its own face and a font-less container cannot
# produce tofu boxes (▯) for every Hindi glyph. An image without them fails the render loudly (the asset loader throws
# naming every path it tried) rather than silently shipping an unreadable artifact.
COPY --from=deps /app/apps/api ./apps/api
USER node
CMD ["node", "--import", "tsx", "apps/api/src/index.ts"]
