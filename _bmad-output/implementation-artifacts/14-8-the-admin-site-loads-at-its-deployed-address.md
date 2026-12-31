---
baseline_commit: a5c28288e
---

# Story 14.8: The Admin Site Loads at Its Deployed Address `[CORRECTIVE]`

Status: done

**Decided:** the row, and that it comes before the first deployment (`2026-12-30-739` item 8); DL1 to DL5, all as proposed, and what the validation added (`2026-12-30-742` and its dated line). Nothing is open. No question for the Panel.

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 14.8. Branch story/14-8-the-admin-site-loads-at-its-deployed-address, worktree .claude/worktrees/14-8-admin-site-address, cut from origin/main a5c28288e.
No upstream: push the first time with an explicit refspec.
v1.1 (2026-12-30) - DL1 to DL5 answered by BigDev, all as proposed (-742); row 14-9 minted.
v1.2 (2026-12-30) - VALIDATED (bmad-create-story validate 14.8): 9 findings and one question, all applied by BigDev ("all"; "repair it here"). HTTPS only on all four routes (F11); a mistyped address stops the api (F12); a second dead link (F13); the link check reads foundRoute. The labels were tried.
NUMBERS, seen 2026-12-30: decision id next free -744 (-741 is on 7.29's branch, -743 on 7.27's) | migration, permission key, flag, event type, ADR: NONE. Re-take before writing one.
"Tried" = run on this Mac in throwaway containers (Traefik v3.6, the repo's nginx.conf and built admin site, stand-ins for the api and the public site, rules given as a file; the image built from `git archive HEAD`). At the validation the labels of AC1 were tried too: Traefik 3.8.3 reading them from Docker, stand-ins for all three servers. The real compose.yaml with the real admin image is AC7.
"Read" = read in the file or the official page named. Nothing was tried on a server.
-->

## Story

As the **Trust's staff**,
I want the admin site to open at its real address,
so that the first deployment does not end in a blank page.

## What was found

| # | Fact | How known |
|---|---|---|
| F1 | **Today's rules:** `/`, `/login` and `/assets/…` answer 404; `/p/<id>/members` goes to the PUBLIC site; `/admin` gives the admin page, whose script then answers 404. In a headless browser: an empty page, also after a reload | Tried |
| F2 | **Traefik ranks routers by the length of their rule** when no priority is set, the longest first. So ``Host(`admin.example.org`)`` beats ``PathPrefix(`/api/v1`)``: `/api/v1/auth/session` answered the admin PAGE with status 200. A shorter name loses to it, and even to `/p/`. ⇒ priorities are written down, ⛔ left to the length | Read (Traefik, Rules & Priority), tried |
| F3 | With ``Host(…)`` and explicit priorities (api above admin above the rest) every admin address reaches the admin server, `/api/v1` the api, and on the main domain `/p/`, `/peer-request` and `/api/v1` go where they go today. In a headless browser, with the repaired image of F5: `/login` and `/p/<id>/members` open and reload, no failed script or style (signed out, so both show the sign-in form; the api was a stand-in) | Tried |
| F4 | ⛔ **Dokploy's Traefik ignores a container without `traefik.enable=true`** (`exposedByDefault: false`), and must share the network `dokploy-network`. `compose.yaml` has neither, on any service: as written, NOTHING is routed. Also, `api`'s image has no `EXPOSE`, so Traefik needs its port as a label (3000). **With the labels and priorities of AC1, every address went where F3 says** | Read (Dokploy `traefik-setup.ts`, `domain.ts`; Traefik, Docker provider); the labels tried |
| F5 | ⛔ **The admin image does not build from a clean checkout.** (a) `packages/logger/package.json` is not copied (14.7a added it to the other three Dockerfiles): `Cannot find type definition file for 'node'`. (b) With that added: `.npmrc` (`node-linker=hoisted`) is not copied, and `@twt/domain` finds `zod`, which it does not declare, only through hoisting: 43 × `Cannot find module 'zod'`. **With both copied it builds.** GitHub's build may hide this, because `COPY . .` brings the runner's `node_modules` in (no `.dockerignore`) | Tried; the last sentence read |
| F6 | **The code already expects an address without a path.** The staff emails link to `${ADMIN_APP_ORIGIN}/p/<id>/…`, and `resolveHttpsOrigin` refuses a base with a path (`-299` RE7). `ADMIN_APP_ORIGIN` is not in the `jobs` service (deferred-work, dev of 6-30) | Read |
| F7 | ⛔ **Sign-in fails unless one setting matches the address:** `originCheckHook` refuses every POST whose `Origin` is not `WEBAUTHN_EXPECTED_ORIGIN`; the passkey check compares it too. The public site sends no POST from a browser today (its two forms are GET), and the phone app sends no `Origin` | Read |
| F8 | `nginx.conf` says "never cache the HTML shell" but sends no `Cache-Control` for it. A browser may keep the old page after a deployment and ask for scripts that are gone: a blank page again | Tried (headers) |
| F9 | A wrong address inside the site: "View appeals for this member" (`MemberStatusPanel.tsx`) links to `/moderation/appeals?member=…`. No such route; the real one is `/p/$pariwarId/moderation/appeals`. That page reads no `member` | Read |
| F10 | Cloudflare: Turnstile already covers subdomains of the main domain. `zone.tf` has records for the main name and `www` only | Read (Cloudflare docs; the file) |
| F11 | ⛔ **Dokploy's Traefik also listens on port 80 (`web`), and a router that names no entry point answers there too.** With `websecure` on the admin router only: `http://<any host>/api/v1/…` reached the api, and `http://<admin host>/p/…` the PUBLIC site. With `websecure` on all four routers nothing answered on port 80, and HTTPS was unchanged | Tried |
| F12 | A mistyped `ADMIN_HOST` passes the api's start-up check, which asks only for a valid URL. A capital letter: the site opens and passwords work, but every passkey is refused, because the library compares the text exactly. `https://` typed in front: Traefik refuses the rule, so the site does not open, and the api would refuse every POST from it | Read (`config.ts`, `csrf-protection`, `@simplewebauthn/server`, Traefik's `Host` matcher); the URL cases tried |
| F13 | A second dead link on the same panel: "Policy clause: …" goes to `#/niyamavali/<clause>`. The site has no `#` addresses, so nothing happens. The rules page is `/p/$pariwarId/niyamavali`; it reads no clause | Read |

## Build decisions: ANSWERED 2026-12-30, all as proposed (`-742`; all are the author's: nothing here is seen by a member)

| DL | Question | Decided, and its cost | Other option |
|---|---|---|---|
| **DL1** | Where does the admin site live? | **A: at its own address, `admin.<the Trust's domain>`.** The site's code does not change, the emails' links work, and staff sign-in is kept apart from the public pages. Cost: one more name and certificate to set up, and a second address for staff to know | **B: under `/admin` on the main domain.** One address. Cost: the site's build, router, server, three links, the emails' links and their check all change; and staff sign-in shares an origin with the public pages, so a script fault on a public page could act as a signed-in member of staff |
| **DL2** | If the address is not set? | **A: the deployment stops and says so.** Cost: nothing deploys, the api too, until `ADMIN_HOST` is set | **B:** a default name. Cost: a wrong name shows only as a page that does not open |
| **DL3** | What are passkeys tied to (`WEBAUTHN_RP_ID`)? ⚠ Changing it later makes every passkey useless | **A: the main domain.** The admin site can move to another name under it. Cost: any site the Trust runs under that domain could ask for the passkey | **B:** the admin address itself. Narrower. Cost: a new name means every member of staff registers again |
| **DL4** | The images of the api and the jobs worker build, but cannot START: they hold no `node_modules` (deferred-work D-14, CR-D2-1.12, 14.7a-D2; no owner). Without the api nobody signs in | **A: a new row, `14-9`, before the first deployment, for the images and for the public site's pages** (its root pages have no route and its settings are missing: deferred-work, dev of 6-30). This story repairs the admin image only. Cost: this story alone does not make a working deployment | **B:** all in this story. Cost: a much larger one; the api's image needs its browser and its PDF fonts checked too |
| **DL5** | The wrong link of F9 | **A: repaired here,** to the Pariwar's appeals page, without `member` | **B:** left. Cost: the button opens "Not Found" |

**Added at the validation (the dated line of `-742`):** all four routes on HTTPS only (F11) · a mistyped address stops the api (F12) · the "Policy clause" link is repaired too (F13); cost: it opens the top of the rules page, not the clause.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed.

## Acceptance Criteria

**AC1 - Every admin address reaches the admin server.** In `infra/dokploy/compose.yaml`:
1. `twt-admin`: rule ``Host(`${ADMIN_HOST:?…}`)``, `priority=10000`, service port 80.
2. `twt-api`: rule unchanged, ``PathPrefix(`/api/v1`)`` on every host, `priority=20000`, service port 3000. ⛔ Above admin (F2).
3. `twt-public`, `twt-public-app-links`: rules unchanged, service port 4321.
4. `api`, `admin`, `public`: `traefik.enable=true`, `traefik.docker.network=dokploy-network`, `networks: [dokploy-network, default]`; at the root `dokploy-network` is `external: true`. ⛔ `jobs` gets none of it.
5. **All four routers** (`twt-api`, `twt-admin`, `twt-public`, `twt-public-app-links`): `entrypoints=websecure`, and only that (F11). Nothing of ours answers on port 80.
- The `PathPrefix(/admin)` rule is gone. `/admin` on the main domain answers 404.
- *Added 2026-12-31 (BigDev: "close open items first"):* a fifth router, `twt-api-down`, on `admin`: `PathPrefix(`/api/v1`)`, `priority=15000`, `websecure`. It wins only while the api has no router (its container stopped or gone); nginx then answers 503 on every host, ⛔ not Traefik's 404, whatever the size of the body. A new api container that does not listen yet is not covered (502).

**AC2 - The public site keeps its addresses.** On any other host, `/p/…`, the app-link paths and `/_astro/` reach `public`, and `/api/v1` the api. `app-link-pages-lockstep.test.ts` passes unedited.

**AC3 - One setting for the address.** `ADMIN_HOST` (a bare host name) is the only place it is written:
- `api`: `WEBAUTHN_EXPECTED_ORIGIN: https://${ADMIN_HOST:?…}` (replaces its own variable, F7).
- `jobs`: `ADMIN_APP_ORIGIN: https://${ADMIN_HOST:?…}` (new). ⛔ `STAFF_EMAIL_PROVIDER` stays unset: roster Row 24 is open, and this sends no email.
- Unset or empty: `docker compose config` fails and names it (DL2).
- Mistyped (F12): `loadConfig` in `apps/api/src/config.ts` refuses to start, naming `WEBAUTHN_EXPECTED_ORIGIN` and `ADMIN_HOST`, unless the value equals its own `new URL(value).origin`. Unit legs: `https://admin.example.org` and `http://localhost:3001` start; a capital letter, `https://https://…`, a closing slash and a path each refuse. ⛔ Do not repair the value silently.
- *Added 2026-12-31 by the code reviews:* with `NODE_ENV=production` the value must also be `https://` + a bare host name under `WEBAUTHN_RP_ID` (no port, no dot at the end, not that domain itself, not its `www.`), and `WEBAUTHN_RP_ID` must hold a dot.

**AC4 - A test fails when an address would not arrive.** A new unit test in `apps/admin` takes EVERY path of the real router (`router.routesByPath`), fills its parameters, adds `/`, an `/assets/` file and an unknown path, and asks the rules of the real `compose.yaml`, with their priorities, which service answers on the admin host over HTTPS: always `admin`; and over HTTP: none, on any host. It also asserts AC1's items, AC2's addresses on another host, and that every use of `ADMIN_HOST` among the parsed file's values (three; comments do not count) is written `${ADMIN_HOST:?…}`. An empty list of paths is a failure.
- The reader of rules knows `Host`, `Path`, `PathPrefix`, `&&`, `||`, the entry point (none named: `web` and `websecure` both) and priority (none: the length of the rule). ⛔ Anything else throws; it is never skipped.
- **It must be able to fail,** shown inside the test on changed copies of the rules: today's rules (F1); no priority on `twt-api` (F2); a route `/api/v1/x` added to the list of pages; `traefik.enable` taken out; `entrypoints` taken off `twt-public`, and off `twt-api` (F11); one `${ADMIN_HOST:?…}` turned into `${ADMIN_HOST}`.
- Every in-site link written as text in `apps/admin/src` (`href="/…"`, ``href={`/…`}``) matches a route of the router (F9), each `${…}` filled and the `?…` taken off. There are three today and four after AC6; finding none is a failure. A link that starts with `#/` is a failure (F13); a jump inside a page (``href={`#${…}`}``) is not.
- ⚠ **Ask `router.getMatchedRoutes(path).foundRoute`, ⛔ not `matchedRoutes`:** for an address that does not exist, `matchedRoutes` still holds `/`, so a check on it always passes (tried with `/moderation/appeals`). The test shows that `/moderation/appeals` is refused.

**AC5 - The image builds from a clean checkout and serves the site (F5, F8).** `apps/admin/Dockerfile` copies `.npmrc` and `packages/logger/package.json`. A test asserts that it copies `.npmrc` and the `package.json` of every workspace package that `@twt/admin` needs, directly or through another (dev dependencies too). `nginx.conf` sends `Cache-Control: no-cache` for the HTML page, on every address that answers with it; `/assets/` stays a year, and a missing asset stays 404, ⛔ never the HTML page. The same test reads `nginx.conf`: the header stands in `location /`, and `location /assets/` has no fallback to `index.html`. (``add_header Cache-Control "no-cache";`` in `location /` was tried: right on `/`, `/index.html` and `/p/<id>/members`.)

**AC6 - The two wrong links (DL5, F13).** "View appeals for this member" opens `/p/<this Pariwar>/moderation/appeals`; "Policy clause: …" opens `/p/<this Pariwar>/niyamavali`, its words unchanged. The tests ask for each exact address.

*Added 2026-12-31 by the code review (BigDev):* the appeals button's words are "View open appeals in this Pariwar", not the ones quoted above.

**AC7 - Tried once with real programs,** and written into the Debug Log: the admin image built from `git archive HEAD` (so commit first), behind Traefik 3.8.3 reading the labels of the real `compose.yaml`; the F1 addresses answered as F3; on port 80 nothing answered, on both hosts (F11); the page opened in a headless browser on the admin host at `/login` and at `/p/<id>/members`, reloaded, with no failed script or style (Chromium's `--host-resolver-rules` maps the name to this machine). The real api, jobs and public images do not start (row 14-9): a second compose file, kept outside the repo, gives those three a stand-in image listening on 3000 and 4321 (`docker compose -f infra/dokploy/compose.yaml -f <that file>`; tried, the labels stay). ⛔ Say "tried on this machine", never "deployed".

**AC8 - The papers.** `infra/dokploy/README.md`: the table of applications, the address, `ADMIN_HOST`, `WEBAUTHN_RP_ID` (DL3, with its warning), why the priorities are there, and *"⛔ Do not also add the admin address under Dokploy's Domains: its label has no priority"*, that all routes are HTTPS only, and how `ADMIN_HOST` is written: the bare name in small letters, no `https://`, no slash. `apps/admin/README.md` and the comments in `nginx.conf`, `Dockerfile` and `vite.config.ts` say the real address. `infra/cloudflare`: a proxied record `admin` with the two there are; `.terraform-plan-expectations.md` says +3 and 10. Deferred-work: the `ADMIN_APP_ORIGIN` half of the 6-30 item closed, the rest left open. ⛔ `docs/runbooks/deploy.md` is not edited: it is signed, and an edit needs two trustees again.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; rebase if main has code. `pnpm install` was run in this worktree on 2026-12-30; run it again after a rebase.
  - [x] 0.2 BigDev's answers to DL1 to DL5: `-742`, committed alone.
  - [x] 0.3 Row `14-9` (`backlog`) in `sprint-status.yaml` and `epics.md`, with the deferred items pointing at it.
- [x] **Task 1 - The test first** (AC4, AC5): `apps/admin/tests/deployed-address.test.ts` and its reader of rules; red on today's files. `turbo.json`, `@twt/admin#test` `inputs`: add `infra/dokploy/compose.yaml`, `.npmrc` and `packages/*/package.json` (each with `$TURBO_ROOT$/` in front; tried, turbo takes the pattern), or a change there runs nothing.
- [x] **Task 2 - The rules and the settings** (AC1, AC2, AC3), with the api's start-up check in `apps/api/src/config.ts` and its unit test (`tests/unit/admin-origin-config.test.ts`; `in-memoriam-config.test.ts` shows the shape).
- [x] **Task 3 - The image and the server** (AC5).
- [x] **Task 4 - The two wrong links** (AC6): `pariwarId` as a REQUIRED property from `MemberSearchPage`. `member-status-panel.test.tsx` draws the panel in 14 places: each needs it, or the typecheck fails.
- [x] **Task 5 - The real trial** (AC7).
- [x] **Task 6 - Papers and Cloudflare** (AC8): `terraform fmt -check` and `terraform validate` (`init -backend=false`; ⛔ do not commit the lock file); ⛔ no `plan`, no `apply`.
- [x] **Task 7 - Review,** then lint, typecheck, tests of all packages, `microcopy`, `friction-budget`; the full gate once, after the review. (The gate: see the Debug Log, 2026-12-31: 44 of 45 in one run, the unit job finished apart.)

### Review Findings

Code review 2026-12-31 of `a5c28288e..1a511d4d2` (Blind Hunter, Edge Case Hunter, Acceptance Auditor). The Auditor found AC1 to AC8 met (AC7 on the record only) and no gap on the invariant checklist. 1 decision (answered), 7 patches (all applied, BigDev "apply every patch"), 1 deferred (found while applying), 2 dismissed.

- [x] [Review][Decision] "View appeals for this member" opens a page that is not about this member [apps/admin/src/modules/member-status/MemberStatusPanel.tsx:163] — `/p/<id>/moderation/appeals` lists every OPEN appeal of the Pariwar; a decided appeal of this member is not there. Only `trustee_panel` holds `member.decide_moderation_appeal`, so anyone else reads "Could not load appeals." DL5 chose the address without `member`; the words were not asked about. **Answered by BigDev, 2026-12-31: rename the button "View open appeals in this Pariwar"** (cost: staff find the member by the ID column; other roles still see the load error). ⇒ the patch below.
- [x] [Review][Patch] (low) Rename the button "View open appeals in this Pariwar", with its test [apps/admin/src/modules/member-status/MemberStatusPanel.tsx:167]
- [x] [Review][Patch] (medium) The start-up check does not compare the admin address with `WEBAUTHN_RP_ID` [apps/api/src/config.ts:352] — `ADMIN_HOST` = the main domain or `www.` passes: `twt-admin` (10000) then outranks both public routers, so `/p/…`, `/invite`, `/peer-request` and the two `.well-known` files answer with the admin page. A mistyped or foreign `WEBAUTHN_RP_ID` also passes, and every passkey fails. In production, refuse unless the host is a name UNDER the RP ID and not `www.`. ⚠ The api refusing is a signal; it does not stop Traefik applying the labels.
- [x] [Review][Patch] (low) A trailing dot, a port or `*.` passes the start-up check [apps/api/src/config.ts:355] — tried: `new URL(v).origin === v` for all three. Dot: the site opens, every sign-in is refused. Port or `*`: not the address the README allows ("no port"). In production, require a bare host name.
- [x] [Review][Patch] (low) While the api is down, the admin address answers `/api/v1` with the admin page and 200 [apps/admin/nginx.conf:24] — Traefik drops a stopped container's router, so `twt-admin` takes the path. Add `location /api/ { return 503; }` and a test leg.
- [x] [Review][Patch] (low) The link check misses links written as `href:` in an object [apps/admin/tests/deployed-address.test.ts:265] — `trustee-lite/crossLinks.ts` and `helpdesk/crossLinks.ts` are not read; their addresses all exist today. AC4 names only the attribute forms.
- [x] [Review][Patch] (low) The README's rule for the DNS record is not enough [infra/dokploy/README.md:51] — `admin.test.example.org` has the right first part, but the record made is `admin.<zone>`. Say `ADMIN_HOST` is `admin.` + the zone's name.
- [x] [Review][Patch] (low) The File List leaves out `epics.md` and `.decision-log.md` [this file, Dev Agent Record]

**The fixes were read by a fresh reviewer before commit:** the `href:` scan still missed the two Trustee-Lite links written `id ? '…' : null` (fixed; a dead one of them now fails the test); two comments and one README sentence corrected. Left as a limit: a public suffix as `WEBAUTHN_RP_ID` (`org.in`) passes the start-up check.

**Checked after the fixes:** the admin and api tests touched (56 and 24), lint and typecheck of `@twt/admin` and `@twt/api`, `microcopy:check`, `friction:check`: green. Each new refusing leg goes red with its fix removed (corrected by the second round: the two "starts, unchanged" legs are controls and pass either way). The `/api/` rule tried on `nginx:1.27-alpine`: 503 there; the page and `/assets/` as before.

Dismissed: no certificate for the main domain and port 80 closed (row `14-9` has the first, `-742`; Cloudflare's `always_use_https` is on) · other stacks on the same Dokploy host (each environment has its own).
- [x] [Review][Defer] `compose.yaml` does not give the `api` service `OTP_AUDIT_CORRELATION_KEY`, which the api requires in production, so it cannot start [infra/dokploy/compose.yaml:30] — deferred, pre-existing; to row `14-9`. Seen with `loadConfig` given only the names that file passes: this one was missing. ⛔ Not tried on a server.

**Second round, 2026-12-31** of `4de35a6e2..ccc15205c` (the whole story after the rebase, the fix commit `1191660b1` looked at hardest; Blind Hunter, Edge Case Hunter, Acceptance Auditor). No high or medium finding. The Auditor found AC1 to AC6 and AC8 met by reading (AC7 on the record only) and no gap on the invariant checklist. No decision, 5 patches (all low), 1 deferred, 11 dismissed. ⛔ No project code or test was run.

- [x] [Review][Patch] (low) A one-word `WEBAUTHN_RP_ID` passes the start-up check: with `org`, `admin.example.org` "is under it", the api starts and browsers refuse every passkey. Require a dot in it, with a test leg [apps/api/src/config.ts:371]
- [x] [Review][Patch] (low) The DNS comment still says the record's name "is the first part of ADMIN_HOST". The first round corrected this sentence in the README only; `ADMIN_HOST` must be `admin.` + the zone's name [infra/cloudflare/zone.tf:64]
- [x] [Review][Patch] (low) The link check reads only the first address after a `?`: a dead one in the other branch, after `??`, after `row?.id ?`, or on the next line passes. No link in the code today is missed. Read every address in a link's expression [apps/admin/tests/deployed-address.test.ts:265]
- [x] [Review][Patch] (low) AC3 and AC6 do not say what the first round changed (the production rule under `WEBAUTHN_RP_ID`; the button "View open appeals in this Pariwar"). Add a dated line to each [this file]
- [x] [Review][Patch] (low) "Each new leg goes red with its fix removed" is not true of the two "starts, unchanged" legs, which are controls. Say it of the refusing legs [this file, "Checked after the fixes"]
- [x] [Review][Defer] While the api is stopped or being replaced, `/api/v1` on the main domain answers 404, not 503, and some of the app's screens read a 404 as final (an offer "no longer available", a contribution not found) [infra/dokploy/compose.yaml:77] — deferred, pre-existing; to row `14-9`. Inferred, ⛔ not tried. **Closed here, 2026-12-31** (BigDev: *"close open items first"*): the `twt-api-down` router; see AC1's added line and the Debug Log. Not covered, both tried: a new api container that does not listen yet (502), and the api and `admin` containers both away at once, as a release that replaces both can be (404).

Dismissed: no TLS label on any router (Dokploy's production `websecure` entry point turns TLS on for every router attached to it, read in its source) · no redirect from HTTP (Cloudflare `always_use_https` is on, `ssl` strict) · `/api/v1` on every host, and clashes between stacks (one stack to a host) · the services visible on `dokploy-network` (the same) · a future page under `/api/` or `/assets/` (none exists) · "mistyped" in the README overstated (it lists what is caught) · `jobs` does not check `ADMIN_APP_ORIGIN` (the same `ADMIN_HOST` stops the api; no email is sent) · the "rules before this story" test leg is not the old file · the image test reads only what is copied before the install (`COPY . .` follows) · the two repaired links lose context (decided: DL5 and the first round) · the newest ledger line says a rebase is owed (superseded by the next entry).

**The five patches: all applied** (BigDev: *"1"*, apply every patch). The link check now reads the syntax tree instead of a pattern; its comment says what it still does not read. A fresh reader, who had not seen the story, read them: no high or medium, five small points on the patches' own words (the comment claimed more than the reader does; one start-up message did not name the dot; a count, a quoted screen line, the unticked boxes), all corrected.

**Checked after them,** on the test server: the address test 50 of 50, the start-up test 25 of 25, typecheck and lint of `@twt/admin` and `@twt/api`, `microcopy:check`: green. With the dot rule removed its new leg goes red; with the old pattern reader put back the 5 dead-address legs and the comment leg go red. Both packages' whole test tasks (no database) were green on the patches before the reader's five points were corrected. ⚠ The full `ci:local` that ended green, 45 of 45, on the server was at `ccc15205c`, BEFORE these patches (`~/work-14-8-gate.log`, 03:53 to 04:48 UTC; this review did not start it).

## Dev Notes

### The files

| File | Today | Change |
|---|---|---|
| `infra/dokploy/compose.yaml` | four services; one label or two each; no network, port, entry point or `enable` | AC1, AC3. ⛔ Keep every comment and every other variable |
| `apps/admin/Dockerfile` | copies `package.json` files one by one, then `COPY . .` | two additions |
| `apps/admin/nginx.conf` | `/assets/` a year; everything else falls back to `index.html` | one header |
| `apps/api/src/config.ts` | `WEBAUTHN_EXPECTED_ORIGIN` need only be a valid URL | AC3: it must equal its own origin. ⛔ The rest unchanged |
| `apps/admin/src/router.tsx` | exports `router`, no base path | ⛔ none |
| `apps/admin/src/modules/member-status/{MemberStatusPanel,MemberSearchPage}.tsx` | the panel does not know the Pariwar | AC6. Both links stay a plain `<a>`; `appeal-cta` stays |
| `infra/cloudflare/{zone.tf,.terraform-plan-expectations.md}` | two records | a third, same `count` |
| `turbo.json` | the public site's test already lists `compose.yaml` | the same for admin |

### Traps
1. **`$` in labels.** Compose fills `${ADMIN_HOST:?…}` inside a label (tried). The test must fill it too before reading the rule; if it finds another `${`, it throws.
2. In the admin tests `import.meta.url` is not a file address (jsdom): build paths from `process.cwd()`, as `login-return-path.test.tsx` does.
3. `apps/admin` has no `yaml` package. Add it as a dev dependency (`^2.6.1`, as in `contracts`) with its lockfile change, ⛔ do not lean on hoisting: that is F5 (b). Branch 6.43 changes `pnpm-lock.yaml` too.
4. nginx: an `add_header` in a `location` drops those inherited from above. There are none today.
5. `try_files` falls back to `/index.html` by a second pass through the locations: check the header on `/p/<id>/members`, not only on `/`.
6. The app-link rule is 157 characters long and beats a plain `Host(…)` rule: hence a priority on `twt-admin` too.
7. `websecure` has no plain HTTP: for the trial give Traefik BOTH entry points, as Dokploy does: `web` on 80 and `websecure` on 443 with TLS (`--entrypoints.websecure.http.tls=true`), and use `curl -k`. ⛔ Do not weaken the label for the trial.
8. The trial needs Traefik to read Docker's labels, so it is given Docker's socket: on this Mac or `twt-test` only, read-only, removed afterwards. `dokploy-network` must exist (`docker network create`), and be removed if you made it.
9. The wording gate reads admin code, test ids and comments ("report", "receipt", "invoice" fail).
10. The image build needs several minutes and most processors. Check the load first.

**Other rows:** `14-9` repairs the api, jobs and public images (`.npmrc` is missing there too), `.dockerignore`, the public site's routes and the main domain's certificate: ⛔ not here.

### What the operator (BigDev) does later, ⛔ not this story
The DNS record, the certificate, `ADMIN_HOST` and `WEBAUTHN_RP_ID` in Dokploy, `VITE_TURNSTILE_SITE_KEY` at build time (not passed to the image build today; roster Row 72 (h)).

**Libraries:** `yaml` as a dev dependency of `apps/admin`; nothing else. Traefik in Dokploy's current source is 3.8.3.

### References
`2026-12-30-742` · `2026-12-30-739` item 8 · `2026-10-09-299` RE7 · `2026-10-10-312` AL9 · ADR-0011 §4 to §6 · ADR-0009 (the origin check) · roster Rows 24, 29 (g), 72 (h) · Story 14.7a (`packages/logger` in the Dockerfiles) · [Traefik: rules and priority](https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/) · [Traefik: Docker provider](https://doc.traefik.io/traefik/providers/docker/) · [Dokploy: domains](https://docs.dokploy.com/docs/core/docker-compose/domains) · [Turnstile: hostnames](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-30 and 2026-12-31.

### Debug Log References

**The test first (Task 1).** `deployed-address.test.ts` on the files as they were: 21 legs red, among them the real rules (104 wrong answers), both links, `.npmrc`, `packages/logger` and the page's header. After Tasks 2 to 4: 43 of 43. The leg "a missing script is never answered with the page" was green from the start; with a fallback to `index.html` put into `location /assets/` it goes red. The api's start-up legs: 8 red before, 10 of 10 after.

**`docker compose config`** with the real file: `ADMIN_HOST` unset, and empty: refused, naming it in all three uses. Set: the labels and both origins as decided.

**AC7 - tried on this machine (2026-12-31), ⛔ not deployed.** The admin image was built from `git archive` of `9beae5e7c` (only READMEs, `infra/cloudflare` and records changed after it). Traefik 3.8.3 read the labels of the real `compose.yaml` from Docker, with `exposedByDefault=false`, `dokploy-network`, and both entry points (`web` 80, `websecure` 443 with TLS). The api, jobs and public images were stand-ins from a second compose file outside the repo. No warning or error in Traefik's log.

| Asked | Answer |
|---|---|
| HTTPS, admin host: `/`, `/index.html`, `/login`, `/p/<id>/members`, `/admin`, `/peer-request`, an unknown path | admin, 200, the page, `Cache-Control: no-cache` |
| HTTPS, admin host: the real script under `/assets/` · one that does not exist | 200, kept a year · 404, not the page |
| HTTPS, admin host: `/api/v1/auth/session`, `/api/v1/x` | api |
| HTTPS, main domain: `/p/<id>/`, `/p/<id>/members`, `/peer-request` (with a query too), `/invite`, `assetlinks.json`, `/_astro/a.css` | public |
| HTTPS, main domain: `/api/v1/auth/session` | api |
| HTTPS, main domain: `/`, `/login`, `/admin`, `/assets/…`, `/peer-requests`, `/.well-known/acme-challenge/x` | 404, nobody |
| HTTP, port 80, both hosts, 6 addresses each | 404, nobody |

Headless Chromium on `https://admin.example.org`: `/login` and `/p/<id>/members` opened and reloaded, no failed script, style or page. Signed out, the members address goes on to the sign-in form, so its reload was asked once more with the session answer held back: the page stayed on `/p/<id>/members` and came back after the reload. The containers, the network and the two images (admin, Traefik) were removed.

**Terraform** (in a copy, `init -backend=false`): `fmt -check` clean, `validate` valid. No `plan`, no `apply`.

**All packages, on the test server (2026-12-31, commit `70381e9af`, a fresh clone, no database):** install, build, lint, typecheck (21 of 21), test (39 of 39 tasks), `microcopy:check`, `microcopy:test` (453), `friction:check`: all green. ⚠ The specs that need a database were skipped; they run in the full gate of Task 7. The changed config check is not covered by them beyond the value they set, `http://localhost:3001`, which it accepts.

**Closing the open items (BigDev: *"close open items first"*, 2026-12-31).** The `/api/v1` 404 of the second round is repaired here (`twt-api-down`, `da77b7199`). The same reader read it before commit and found one real fault: inside `location /api/`, nginx refuses a body over 1 MB first, with a 413 that the app words as "file too big", and reads `/api/v1/..%2F..%2Flogin` as the sign-in page. Both are answered now by a rule at server level.

**AC7 tried again, on the test server (2026-12-31, `da77b7199`), ⛔ not deployed.** The admin image built from `git archive`; Traefik 3.8.3 read the labels of the real `compose.yaml` from Docker (`exposedByDefault=false`, `dokploy-network`, `web` and `websecure` with TLS), published on 127.0.0.1 only. The api, jobs and public images were stand-ins. Compose 5.8.1 from the `docker:cli` image; a constraint kept Traefik to the trial's own containers. No Traefik warning or error. Containers, network and built image removed.

| Asked | Answer |
|---|---|
| api up, admin host: `/`, `/index.html`, `/login`, `/p/<id>/members`, `/admin`, `/peer-request`, an unknown path | the page, 200, `Cache-Control: no-cache` |
| api up: the real script · a missing one | 200, kept a year · 404 |
| api up, main domain: `/p/…`, `/peer-request?c=1`, `/invite`, `assetlinks.json`, `/_astro/a.css` · `/`, `/login`, `/admin`, `/assets/x.js`, `/peer-requests` | public · 404 |
| api up: two `/api/v1` addresses (GET, POST) on the admin host, the main domain, `www`, a bare address | api, all 8 |
| port 80, both hosts, 6 addresses each | 404, all 12 |
| **api STOPPED:** the same 8 asks · a 3 MB POST on both hosts · `/api/v1`, `/api/v1x`, `//api/v1/x`, `..%2F..%2Flogin` | **503**, all |
| api stopped: `/api/v1/../…` and `%2e%2e` forms · `..%2f..%2f..%2findex.html` · HTTP | 404 (Traefik) · 400 · 404 |
| api started again · `admin` stopped, api up · both stopped | api · api · 404 |
| the SAME image with the server config of `8b73b2962`: the 3 MB POST · `..%2F..%2Flogin` | 413 · 200 (the fault, seen) |

Headless Chromium on `https://admin.example.org`: `/login` and `/p/<id>/members` (signed out, so it goes on to the sign-in form) opened and reloaded, with no failed script, style or document; there the reload of the members address was of the sign-in page it had gone on to. So a second short run, same commit, held the session answer back: the page stayed on `/p/<id>/members` and came back there after the reload. The same run tried an api container that runs and does not listen: **502** on both hosts.

**The full gate, on the test server (2026-12-31, `da77b7199`, a clean tree, its own database).** `ci:local`: 44 of 45 jobs green, the live-database integration tests among them. ⛔ Red: `test (unit)`, only in `@twt/bank-parsers` `tests/work.test.ts`: 3 of its "check of a list" cases ran out of their time limit on a loaded server (a known load failure; this story touches nothing there). Turbo stopped there with 31 of 38 tasks done, so the job was finished apart, on the same commit: `@twt/bank-parsers` alone, 10 of 10 test files; then every other task with `--continue`, 38 of 38. ⚠ Not one green `ci:local` run. ⚠ The base was `4de35a6e2`; `main` has moved since (7.29 and 6.43's second review; no code file of this story).

**Commit ids after the rebase onto `origin/main` `4de35a6e2` (2026-12-31).** Each commit carries the same changes; the ids above are the old ones. The AC7 image was built before the rebase, so without 6.43's admin changes.

| Before | After |
|---|---|
| `9941f9a32` | `cf1517e96` |
| `e68384e57` | `293c4c068` |
| `f6fd44a90` | `72398925d` |
| `6503c76e9` | `d3fb47857` |
| `91b5206d6` | `858d1ce24` |
| `9beae5e7c` | `2093050bb` |
| `70381e9af` | `6dc83223d` |
| `1a511d4d2` | `aba189b07` |
| `5fc29762f` | `1191660b1` |
| `62b3ee5d9` | `6f5426d01` |

**Commit ids after the second rebase, onto `origin/main` `951b769e8` (2026-12-31, for the pull request).** Same changes; the ids above this line, `da77b7199` and `ccc15205c` among them, are the old ones. Conflicts only in the record files (newest-first ledgers and appended sections; `main`'s edits kept). Checked against `backup/14-8-pre-rebase-2026-12-31b`: the same 23 files with the same changed lines, the `-742` entry and `main`'s entries byte-identical. ⚠ The trial and the full gate ran BEFORE this rebase; `main`'s newer code meets this story first in the pull request's CI.

| Before | After |
|---|---|
| `cf1517e96` | `92aebf6e0` |
| `293c4c068` | `86f1185d7` |
| `72398925d` | `0630f4543` |
| `d3fb47857` | `6ccecc319` |
| `858d1ce24` | `88cee410c` |
| `2093050bb` | `11fe6e773` |
| `6dc83223d` | `f55bcc4de` |
| `aba189b07` | `68736ec21` |
| `1191660b1` | `35f2d9705` |
| `6f5426d01` | `cb75c3c93` |
| `ccc15205c` | `02af3ee46` |
| `4ed5db82f` | `ffcd30ce5` |
| `8b73b2962` | `5008d39f3` |
| `da77b7199` | `5c1a083af` |
| `99f14163e` | `9c0e9074e` |

### Completion Notes List

- 2026-12-30: ultimate context engine analysis completed - comprehensive developer guide created. No repo code written.
- 2026-12-30: validated (v1.2). No repo code written.

- 2026-12-31: Tasks 1 to 6 built as written.
  - `ADMIN_HOST` is the one setting: the router, the api's sign-in check and the staff emails' links come from it. ⚠ Whoever set `WEBAUTHN_EXPECTED_ORIGIN` in Dokploy by hand: this file no longer reads it.
  - `resolveHttpsOrigin` and `STAFF_EMAIL_PROVIDER` untouched: no email is switched on.
  - The panel test draws the panel in 12 places, not 14.
  - `pnpm add` rewrote unrelated lockfile entries; the lockfile change is the three lines for `yaml` only, and a frozen install accepts it.
- ⛔ Not done here: anything on a server or in Cloudflare; the api, jobs and public images (row 14-9). This story alone does not give a working sign-in.

### File List

New: `apps/admin/tests/deployed-address.test.ts`, `apps/admin/tests/_traefik-rules.ts`, `apps/api/tests/unit/admin-origin-config.test.ts`

Changed: `infra/dokploy/compose.yaml`, `infra/dokploy/README.md`, `infra/cloudflare/zone.tf`, `infra/cloudflare/.terraform-plan-expectations.md`, `apps/admin/Dockerfile`, `apps/admin/nginx.conf`, `apps/admin/vite.config.ts`, `apps/admin/README.md`, `apps/admin/package.json`, `apps/admin/src/modules/member-status/MemberStatusPanel.tsx`, `apps/admin/src/modules/member-status/MemberSearchPage.tsx`, `apps/admin/tests/member-status-panel.test.tsx`, `apps/api/src/config.ts`, `turbo.json`, `pnpm-lock.yaml`

Records: this file, `sprint-status.yaml`, `deferred-work.md`, `epics.md`, `.decision-log.md`

### Change Log

- 2026-12-31: built (Tasks 1 to 6); status review. Task 7 (code review, then one full gate) is open.
- 2026-12-31: code review done, its fixes applied; status stays review. Beyond AC3, a deployment now also refuses an address that is not a bare host under `WEBAUTHN_RP_ID`; the appeals button reads "View open appeals in this Pariwar". Task 7: the full gate and the other packages' tests are still to run.
- 2026-12-31: second code review (the whole story after the rebase): 5 low patches applied, 1 deferred to row 14-9. In a deployment a one-word `WEBAUTHN_RP_ID` now stops the api. Status stays review: Task 7's full gate has not run on these last patches; landing is open.
- 2026-12-31: the open items closed (BigDev): `/api/v1` answers 503, not 404, while the api has no container (`da77b7199`); AC7 tried again with the api stopped; the full gate run (one unit-test package on a time limit, then green alone). Status stays review: the rebase, the pull request and the landing are open.
- 2026-12-31: LANDED on `main` by fast-forward (BigDev): PR #454, `951b769e8..740a3ead4`, 16 commits. The PR's CI run 52930162071 and `main`'s run 52932646628, both on `740a3ead4`, 53 of 53 jobs on the first attempt: the first runs on this story together with `main`'s newer code. Status done. ⛔ Not deployed; lines above that say "not pushed" or "landing is open" are as of their writing.
