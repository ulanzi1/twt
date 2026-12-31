# infra/dokploy

Dokploy deploy substrate — **Story 1.15** (FR-61/FR-62, architecture §5.3/§5.4).
Replaces the PR-1 placeholder. The deploy model is **GitHub Actions → Dokploy API**:
`.github/workflows/deploy-{staging,prod}.yml` build + push images to Artifact
Registry (WIF-keyless), then `POST` the Dokploy deploy API. This directory holds the
Dokploy **application definitions** + the **per-Pariwar branding-swap recipe** + the
**path-scoped routing** the deploy-config reader (`apps/api` AC-3) emits.

> **Dev-agent / operator split (load-bearing).** The dev agent authored + wired this
> substrate + the live `DeployTrigger` Dokploy-API client + the workflows + the WIF /
> staging-prod Cloud SQL Terraform — all CI-green — but runs **NO live cloud commands**.
> The operator (BigDev) creates the Dokploy applications from `compose.yaml`, pushes the
> per-env secrets, and runs the documented apply-sequence. See `../gcp/README.md` §Story 1.15
> and `docs/runbooks/deploy.md`.

## Files

| File                       | Purpose                                                                 |
| -------------------------- | ----------------------------------------------------------------------- |
| `compose.yaml`             | The 4 Dokploy applications (`api` / `admin` / `jobs` / `public`) — image refs, env, routing labels. |
| `per-pariwar-profile.md`   | The per-Pariwar build profile + branding-bundle-swap recipe + the `/p/<id>/` path-scope descriptor. |

## The four applications

| App      | Workspace      | Role                                                       | Address                          |
| -------- | -------------- | --------------------------------------------------------- | -------------------------------- |
| `api`    | `@twt/api`     | Fastify API (provisioning + auth + audit surfaces)        | `/api/v1/**`, on every host      |
| `admin`  | `@twt/admin`   | Admin SPA (all staff pages)                               | `https://<ADMIN_HOST>/**`, its own host (Story 14.8) |
| `jobs`   | `@twt/jobs`    | pg-boss worker (audit integrity cron, mirror, idempotency)| _(no ingress — worker)_          |
| `public` | `@twt/public`  | Public Astro shell — serves each Pariwar's branded chrome | `/p/<pariwar_id>/**` (per §2.5)   |

## The admin site's address (Story 14.8, `2026-12-30-742`)

The admin site lives at its own address, `admin.<the Trust's domain>`. Everything on that address goes to the `admin` service,
except `/api/v1`, which goes to `api`; so the site and the API share an origin and the session cookie works. `/admin` on the main
domain is ⛔ no address (404).

| Setting (Dokploy project environment) | Holds |
| --- | --- |
| `ADMIN_HOST` | the bare host name in small letters, e.g. `admin.example.org`. ⛔ No `https://`, no slash, no path, no port, no dot at the end |
| `WEBAUTHN_RP_ID` | the Trust's MAIN domain, e.g. `example.org` (⛔ not the admin host): what staff passkeys are tied to |

- `ADMIN_HOST` is the ONE place the address is written. The admin router, the api's sign-in check (`WEBAUTHN_EXPECTED_ORIGIN`) and
  the links in staff emails (`ADMIN_APP_ORIGIN`, `jobs`) are all made from it.
- **Unset or empty:** the deployment stops and names it; the api is not deployed either. **Mistyped** (a capital letter, `https://`
  in front, a slash or a path at the end, a port, a dot at the end), or not a name UNDER `WEBAUTHN_RP_ID` (the main domain itself,
  another domain), or its `www.`, or under a `WEBAUTHN_RP_ID` of one word (`org`): the api refuses to start and says so. ⚠ The router is made from the value all the same: with the main
  domain or `www.` in `ADMIN_HOST`, the admin site takes the public site's addresses until it is corrected.
- ⚠ **`WEBAUTHN_RP_ID` cannot be changed later without a cost:** every passkey stops working, and every member of staff registers
  again. Because it is the main domain, the admin site can move to another name under it. The price: any site the Trust runs under
  that domain could ask for the passkey.
- The DNS record is `cloudflare_record.admin` in `infra/cloudflare/zone.tf`; it makes `admin.` + the zone's name, and `ADMIN_HOST` must be exactly that.
  Another name means changing both.

**The routing rules** (labels in `compose.yaml`; Dokploy's Traefik reads them from Docker):

- A container without `traefik.enable=true` is ignored, and Traefik reaches it only over `dokploy-network`.
- **All five routes are HTTPS only** (`entrypoints=websecure`). A router that names no entry point also answers on port 80, in plain
  HTTP: ⛔ never leave the label out.
- **The priorities are written down** (`twt-api` 20000, `twt-api-down` 15000, `twt-admin` 10000, the public site's two none). Without them Traefik ranks
  the rules by their LENGTH: with a long host name the admin page answered for the API, with a short one the public site for `/p/…`.
- **While the api's container is stopped or gone,** `/api/v1` on every host goes to the `admin` server, which answers 503
  (`twt-api-down`). Without it the main domain answers 404, which the phone app reads as "not found". ⚠ Not covered: a new
  api container that runs but does not listen yet (Traefik's 502), and a moment with the `admin` container down as well (404).
- ⛔ **Do not also add the admin address under Dokploy's Domains:** its label has no priority.

`apps/admin/tests/deployed-address.test.ts` asks these rules for every page of the admin site, and fails when one would not arrive.
⚠ Row `14-9` is still open: the images of `api` and `jobs` cannot start yet, and most pages of `public` have no route.

## Path-scoped routing (AC-3) — straight to Dokploy, Cloudflare path-routing GATED

Each Pariwar is served under the **`/p/<pariwar_id>/`** prefix (architecture §2.5 + AR-25)
on the SINGLE multi-tenant deployment — NOT a separate stack per Pariwar. The active
Pariwar is selected by the URL path; branding is resolved at request time from the
Pariwar-Passport (the cross-readable accessor), so a new Pariwar serves immediately on
its `/p/<id>/` URL after provisioning, with no rebuild.

The deploy-config reader (`apps/api/src/modules/pariwar-provisioning/deploy-config.ts`)
emits the `{ pariwarId, pathScope: "/p/<id>/", branding }` descriptor the live
`DeployTrigger` POSTs to Dokploy. **Cloudflare path-routing stays GATED** on the §5.8a
DPDPA legal review (D1-1.13, ADR-0010 OPEN) — route straight to Dokploy for now and
**do NOT assert DPDPA compliance**.

## App links (Story 6.30, `2026-10-10-312` AL9) — exact paths on the `public` service

A second Traefik router on `public`, `twt-public-app-links`, serves the app-link surfaces at the ROOT (they cannot live under
`/p/<id>/`: Apple and Android fetch `/.well-known/…` at the host root, and the link in a text is `https://<domain>/peer-request?c=…`):

| Path | What | Matcher |
| --- | --- | --- |
| `/.well-known/apple-app-site-association` | iOS Universal Links file (server endpoint, `application/json`) | `Path(...)` — exact |
| `/.well-known/assetlinks.json` | Android App Links file | `Path(...)` — exact |
| `/peer-request` | the plain fallback page (one `Path(...)` per entry of `packages/contracts/src/app-links/app-link-paths.json`) | `Path(...)` — exact |
| `/invite` | the plain page for a member's invite link (Story 13.7) | `Path(...)` — exact |
| `/_astro/*` | the site's hashed static CSS (public, data-free — ⛔ never a page); without it the fallback page is unstyled | `PathPrefix(...)` |

⛔ Never `PathPrefix(`/.well-known/`)` (ACME and any future well-known path would reach Astro); ⛔ never `PathPrefix(`/peer-request`)`
(a plain string prefix — `/peer-requests` would match). Traefik's `Path()` ignores the query. A new app-link path needs a new
`Path(...)` here — `apps/public/tests/app-link-pages-lockstep.test.ts` fails otherwise.

The `public` service's environment carries ONLY the app-link variables (every value public; unset is safe — the files answer 404,
the page says "the app" and shows ⛔ no store button). Values are owed at roster Row 29 (a) / (c):

| Variable | Holds |
| --- | --- |
| `APP_LINKS_IOS_APP_IDS` | comma list of `<TEAMID>.<bundleId>` (the production app) |
| `APP_LINKS_ANDROID_APPS` | JSON list `[{ "package": "…", "sha256": ["AA:BB:…"] }]` — the Play App Signing key's fingerprint (+ the upload key's) |
| `APP_STORE_URL_ANDROID` / `APP_STORE_URL_IOS` | the store listing (`https://play.google.com/…` / `https://apps.apple.com/…` only); unset ⇒ ⛔ no button |
| `APP_DISPLAY_NAME` | the app's display name on the fallback page — decided WITH the production identity; unset ⇒ "the app" |

The `jobs` service gains `APP_LINKS_BASE_URL` (the Trust's domain as an https origin — read by Story 6.27c). ⭐ Story 13.7: the `api`
service reads the SAME value, with `INVITE_LINKS_ENABLED` (exactly `1` ⇒ on; unset ⇒ off) — the member's invite link stays off until the
roster row `member-invite-links-live` closes. ⚠ The `public`
service's own `DATABASE_URL` / `PUBLIC_API_ORIGIN` are still ⛔ not wired in this file (a deferred-work item, outside 6.30), and the
as-built `/p/` rule vs the root-level Astro pages mismatch is recorded, ⛔ not re-architected. The edge rule that keeps Cloudflare's
challenges off the two files is `infra/cloudflare/waf.tf` (the `waf_custom` skip). Dev wires, operator applies (ADR-0011 §5) —
roster Row 29 (g).

⚠ **The origin's access log.** Traefik's access log (Dokploy's "Requests" monitoring) records `RequestPath` WITH the query string,
so `/peer-request?c=<code>` (and `/invite?c=<code>`) would be written at the origin even though the edge logs exclude it (`infra/cloudflare/README.md`,
Logpush fields). The operator keeps Traefik access logging OFF on this deployment, or drops the query from it — recorded at roster
Row 29 note (7).

## Migration trigger (§5.3 — recorded, not executed)

The Dokploy→Cloud Run/GKE migration trigger (2nd Pariwar **with a bespoke build** OR
≥70% host utilization, §5.3) is *evaluated + recorded* in `docs/runbooks/deploy.md`,
not executed here. The v1 multi-tenant single deployment + path-scope serves the SM-1
2nd-Pariwar demo without a migration.
