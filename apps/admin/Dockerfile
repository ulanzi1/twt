# Multi-stage Dockerfile for @twt/admin — the trustee/admin SPA (Story 1.11b).
# Builds the Vite static bundle, then serves it from nginx with SPA history
# fallback. It is served at its own address, https://<ADMIN_HOST>/ (Story 14.8); the
# deployment ingress sends /api/v1 on that address to apps/api, so the SPA + API share
# an origin (SameSite=Lax session cookie). See infra/dokploy/README.md.

# ---------- base ----------
FROM node:22.22.2-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
# .npmrc too: without its hoisted node-linker @twt/domain does not find zod, and the
# build fails on a clean checkout (Story 14.8). tests/deployed-address.test.ts checks
# these lines against the workspace.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json .npmrc ./
COPY tsconfig.base.json ./
COPY apps/admin/package.json ./apps/admin/
COPY packages/eslint-config-twt/package.json ./packages/eslint-config-twt/
COPY packages/tokens/package.json ./packages/tokens/
COPY packages/i18n/package.json ./packages/i18n/
COPY packages/domain/package.json ./packages/domain/
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/platform-adapters/package.json ./packages/platform-adapters/
COPY packages/bank-parsers/package.json ./packages/bank-parsers/
COPY packages/events/package.json ./packages/events/
COPY packages/logger/package.json ./packages/logger/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile

# ---------- build ----------
FROM deps AS build
COPY . .
RUN pnpm turbo run build --filter=@twt/admin

# ---------- runtime (static SPA via nginx) ----------
FROM nginx:1.27-alpine AS runtime
COPY --from=build /app/apps/admin/dist /usr/share/nginx/html
COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
# nginx's default CMD serves /usr/share/nginx/html per nginx.conf.
