---
baseline_commit: 8011fe805
---

# Story 14.10: Each Visitor Counts as One Visitor `[CORRECTIVE]`

Status: done

**Decided:** the row, and that it comes before members use the public site or the app (`2026-12-31-753` item 6); DL1 to DL4, all as proposed (`2026-12-31-766`). Nothing is open. No question for the Panel.

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 14.10. Branch story/14-10-each-visitor-counts-as-one-visitor, worktree .claude/worktrees/14-10-one-visitor, cut from origin/main 976855e96; rebased onto 8011fe805 on 2027-01-01.
⚠ Its upstream is origin/main: push only with an explicit refspec.
v1.1 (2026-12-31) - DL1 to DL4 answered by BigDev, all as proposed (-766).
v1.2 (2026-12-31) - validated by bmad-create-story validate, by reading only; 13 findings applied, no decision changed.
v1.3 (2027-01-01) - validated a second time, against main 8011fe805, by reading only; 8 findings applied, no decision changed.
NUMBERS, seen 2027-01-01: decision id next free 2027-01-01-775 | migration, permission key, flag, event type, ADR: NONE. Re-take before writing one.
"Tried" = run on the test server twt-test, 2026-12-31, in throwaway containers: Fastify 5.8.5, @fastify/session 11.1.1, @fastify/rate-limit 11.0.0 in a SMALL TEST PROGRAM (not our api) behind Traefik 3.8.3 over HTTPS; Cloudflare was played by a client that sent its headers. "Tried in 14.9" = that story's F16, with our real images.
"Read" = read in the file or the official page named. ⛔ Nothing was tried against Cloudflare or Dokploy.
The trial's scripts are on the server in ~/t1410 (app.mjs, ask.mjs, dyn.yml, run.sh).
-->

## Story

As a **visitor**,
I want the limits on requests to count only my own,
so that somebody else's visit does not close the page for me.

## What was found

A request passes Cloudflare, then Traefik, then our server. A public page asks the api a second time, from inside.

| # | Fact | How known |
|---|---|---|
| F1 | ⛔ **The public site sees Traefik's address for everybody.** `Astro.clientAddress` is the address of the connection. All visitors share 60 list pages a minute | Tried in 14.9 (F16) |
| F2 | ⛔ **The api sees the address of Cloudflare's server.** Traefik throws away the `X-Forwarded-For` it is sent and writes its own caller's address | Tried |
| F3 | ⛔⛔ **For the app the number is 10 a minute, not 300.** Asking for a sign-in code, entering it, signing up and **renewing a session** each allow 10 a minute per address (`LOGIN_RATE_MAX`; `member-auth.routes.ts`, `field-worker-auth.routes.ts`; one DigiLocker address too). The app renews a session every 15 minutes of use. So the 11th phone in one minute behind the same Cloudflare server is refused | Read |
| F4 | ⛔⛔ **A refused renewal signs the member out.** `apps/mobile/lib/session.ts` treats every 4xx as "the session is dead", 429 too, and deletes it; the member needs a new SMS code. `worker-session.ts` does the same for field workers. Known and deferred twice (Row 29 note (5), `R13.3a-3`) as rare; with F3 it would happen all day | Read |
| F5 | **Cloudflare sends the visitor's address in `CF-Connecting-IP`, and Traefik passes it on unchanged, a false one too.** So it can be believed only with proof that the request came through OUR Cloudflare zone | Tried (Traefik); [read](https://developers.cloudflare.com/fundamentals/reference/http-headers/) |
| F6 | ⛔ **Cloudflare's IP addresses are no such proof.** *"Cloudflare IP ranges are shared across customers. Allowlisting them does not prove that a request passed through your zone."* Another customer's Worker *"can set or overwrite `CF-Connecting-IP`"* | [Read](https://developers.cloudflare.com/fundamentals/concepts/cloudflare-ip-addresses/) |
| F7 | **The proof is already designed, and half built.** ADR-0010 §4 chose a secret header; `infra/cloudflare/origin-ingress.tf` makes Cloudflare put `x-twt-edge-auth` on every request, *"overwriting its previous value"*. No server of ours reads it (deferred `D2-1.13`) | Read ([Cloudflare's rule](https://developers.cloudflare.com/rules/transform/request-header-modification/)) |
| F8 | ⛔ **`X-Forwarded-For` from Cloudflare is not safe to read from the left.** Cloudflare appends to what the visitor sent. The api's `trustProxy: true` takes the LEFTMOST entry: over `1.2.3.4, 9.9.9.9` it gave `1.2.3.4` | Tried; the append read |
| F9 | ⛔⛔ **`trustProxy` must not be switched off: staff could not sign in.** `@fastify/session` sets its cookie only when the request counts as HTTPS, and the api learns that from Traefik's header through `trustProxy`. With `false`: no cookie, no error. With `true` and with `1`: cookie set | Tried |
| F10 | **`trustProxy: 1` (believe the direct caller only) takes the RIGHTMOST entry,** the one Traefik wrote. A forged header changes nothing. The public site's own call (one entry, the visitor's address) works as before | Tried |
| F11 | **The whole rule, tried:** with the secret, A's 4th request got 429 (limit 3) and B's got 200; four requests without the secret and with four false addresses shared ONE count and the 4th got 429; a wrong secret, and a right secret with a text that is no address, fell into that same count | Tried |
| F12 | One IPv6 connection owns 2^64 addresses or more, so a limit per whole IPv6 address can be walked around. `@fastify/rate-limit` 11.0.0 does not group them | Read (the package); general knowledge |
| F13 | Many phones on IPv4 share one address at the mobile company (CGNAT). To us they stay one visitor, whatever we build | General knowledge |
| F14 | The visitor's address is written to the log for 30 days. The Panel was told so and agreed (`2026-12-18-610`). Nothing new to ask | Read |
| F15 | ⛔ **Cloudflare may refuse a request whose sender wrote a `CF-Connecting-IP` of their own.** Its page on error 1000 names as a cause: *"The request includes a `CF-Connecting-IP` header."* So such a request may never reach us; that it always happens is not said | [Read](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1000/) |

## Build decisions: ANSWERED 2026-12-31, all as proposed (`2026-12-31-766`; all are the author's: nothing here is a member's right or a disclosure)

| DL | Question | Decided, and its cost | Other options |
|---|---|---|---|
| **DL1** | How does a server know the visitor's real address? | **A: Cloudflare's address header, believed only together with the secret header of ADR-0010.** Cost: one more secret, the same text in Cloudflare and in Dokploy. If the two differ, nothing breaks, but everybody counts as one again; the log says so (AC4) | **B:** believe Cloudflare's IP list. Cost: F6, another Cloudflare customer can forge it; and the list must be kept up to date. **C:** a client certificate (Cloudflare's own first advice). Cost: files on the Dokploy machine that this repo cannot hold or test |
| **DL2** | A request that did not come through Cloudflare? | **A: answer it, and count it by the address Traefik saw,** never by what it says about itself. Refusing such requests stays where it is: needed before go-live, Row 72 (h)(iii). Cost: until then somebody who finds the server's own address passes by Cloudflare's checks, as today | **B:** refuse it here too. Cost: a wrong secret then closes the site and the app for everybody, and the emergency way round it that ADR-0010 asks for must be built as well |
| **DL3** | IPv6 | **A: all addresses of one connection (the first 64 bits) are one visitor.** Cost: the people of one house count together, as they do on IPv4 | **B:** each address alone. Cost: F12, the limits stop nobody who has IPv6 |
| **DL4** | Phones that share an address (F13) and F4 | **A: the app keeps the session when a renewal is refused with 429 and tries again later; and renewals leave the 10-a-minute limit for the general one of 300.** A renewal needs a long random token, so there is nothing to guess. Asking for a code stays at 10. Cost: a small app change here; and renewals then share the 300 with the address's other calls. Amends `2026-10-10-315` C3 (every refused renewal resets the session) for 429 only | **B:** a row of its own. Cost: until then members behind one mobile-company address are signed out at busy hours |

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. The story changes whose requests a limit counts. DL4 lets a member stay signed in where they are signed out today.

## Acceptance Criteria

**AC1 - One rule, in `@twt/edge`** (new `src/visitor-address.ts`; the names `x-twt-edge-auth` and `cf-connecting-ip` stand there and nowhere else in the servers' code, AR-52).
1. `provenVisitorAddress({ proof, address }, secret)` takes the two header VALUES (Fastify's headers are a plain object, Astro's a `Headers`: each server reads its own, by the two names this file exports) and gives the address, or the reason there is none: `no_proof` (no secret header), `wrong_proof`, `no_address` (proof right; the address missing or not ONE valid IP). The secret is compared in constant time, over two hashes of equal length. ⛔ It never sees `X-Forwarded-For`.
2. `visitorKey(address)`: IPv4 as it is; `::ffff:1.2.3.4` and its other spelling `::ffff:102:304` become `1.2.3.4`; IPv6 becomes its first 64 bits, always written like `2001:db8:0:1::/64` (small letters, no leading zeros, all four groups: `2001:db8::1` and `2001:0DB8:0:0:ffff::2` both give `2001:db8:0:0::/64`); a zone (`%eth0`) is dropped; anything else is returned unchanged.
3. Tested in both directions: what must be believed is, and what must not be is not (F11's cases, the header twice, `a, b`, an empty text, an empty secret).

**AC2 - The api.** (F2, F8 to F11)
1. `trustProxy: 1`. ⛔ Not `false` (F9), ⛔ not `true`.
2. The FIRST `onRequest` hook, before the request context: with proof, the proven address is written into `request.raw.headers['x-forwarded-for']`, which is what `request.ip` reads (⛔ not `request.headers = …`: that does not reach it); without, nothing is changed. So every later `request.ip`, in our code and in the packages, is right.
3. Every limit and abuse count uses `visitorKey(request.ip)`: the general limit (which has no `keyGenerator` today), `perSessionKey`, `perMemberKey`, step-up, the fall-backs in `otp-rate-limit.ts`, the three `evaluateDirectoryAbuse` calls. The audit lines' `ip` and Turnstile's `remoteIp` keep the whole address. ⛔ No number changes except DL4's.
4. A test lists every file of `apps/api/src` that reads `request.ip` and what for; a new reader fails it until it is listed. ⛔ Show both directions on made-up source text: a new reader is caught; a comment that names `request.ip`, and a listed file, are let through.
5. Legs on `buildServer`: two visitors with proof have two counts; ten false addresses without proof have one (⚠ in `inject` the test itself is the trusted caller, so a changing one-entry `X-Forwarded-For` rightly gives ten counts: put the false address in `cf-connecting-ip`, and in a second leg BEFORE a fixed last entry of `X-Forwarded-For`); a two-entry `X-Forwarded-For` counts by its LAST entry; the public site's single entry still works; **a staff sign-in with `x-forwarded-proto: https` still gets its session cookie** (shown to fail with `trustProxy: false`).

**AC3 - The public site.** (F1)
1. One helper in `directory.server.ts`: the proven address, otherwise `Astro.clientAddress`, as today. ⛔ It never reads the visitor's `X-Forwarded-For` (`2026-08-21-145` item 2 holds for that). The four pages and the photo endpoint use it, each handing it the request's headers and its `clientAddress`; it sends the whole address on to the api.
2. ⛔ The secret and `cf-connecting-ip` are never sent on to the api, never put in a page, never logged.
3. A test finds every use of `clientAddress` under `apps/public/src` and fails for one that does not go through the helper. Both directions on made-up text here too: a page that uses it directly is caught, one that hands it to the helper is let through.

**AC4 - The setting.**
1. `EDGE_AUTH_SECRET`, for `api` and `public`: in `compose.yaml` as `${EDGE_AUTH_SECRET:?…}`. In production, missing or shorter than 32 characters: **the api refuses to start and names it.** The public server loads a page's files at its first request, so it does start; its four pages and the photo endpoint then answer 500 and the log names the setting, as with `PUBLIC_API_ORIGIN` today. Both read the same Dokploy setting, so the api's check catches a short one for both. Outside production it may be missing: then nothing is ever believed.
2. That server writes a warning with the reason in three cases: `cf-connecting-ip` came without proof (`no_proof`), the proof is wrong (`wrong_proof`), or **the proof is right and there is no usable address** (`no_address`: for example "Remove visitor IP headers" is on in Cloudflare; without this line everybody would count as one in silence). At most one every 10 minutes FOR EACH REASON, so that somebody's stray `no_proof` requests cannot hide a `wrong_proof`. The line holds the reason, ⛔ no address and ⛔ no secret. Anybody who reaches the server directly can cause it: it says what to compare (the two secrets; for `no_address`, the Cloudflare setting), not "attack". A request with neither header (the health check, the public site's own call) writes nothing.
3. Two names join `CENSOR_KEYS` (`packages/logger/src/censor-keys.ts`), exactly so: `xtwtedgeauth` (the header) and `edgeauthsecret` (the setting). ⛔ Not `edgeauth`: the logger compares WHOLE names, in small letters and without `-` and `_`, so that would censor neither. Test both directions: `x-twt-edge-auth`, `EDGE_AUTH_SECRET` and `edgeAuthSecret` are censored; an ordinary key such as `edgeReason` is not.
4. `infra/cloudflare/` is not changed: its rule already does its half.
5. ⛔ **Five test files start the built public server with `NODE_ENV: 'production'` and need the setting** (without it "the server did not come up"; the first and the last two run in CI, the other two by hand): `apps/public/tests/a11y/axe.pw.ts`, `tests/web-audit/web-audit.pw.ts`, `tests/real-data-test/real-data.pw.ts`, `tests/integration/public-pages/family-memorial-render.spec.ts`, `…/in-memoriam-render.spec.ts`. Give each a made-up text of 32 characters or more in the environment it already builds. ⛔ Do not loosen the check instead.
6. `scripts/deploy-settings/deploy-settings.test.ts`: `EDGE_AUTH_SECRET` joins the required names of `api` and of `public`. `apps/api/.env.example` gets a commented line.
7. ⛔ **`pnpm provision:admin` needs the setting too.** It makes the first staff account and loads the api's whole config with `NODE_ENV=production` (`scripts/provision-admin.ts`, `loadConfig()`), so without `EDGE_AUTH_SECRET` it stops and nobody can sign in. The setting joins the list in `infra/dokploy/README.md` §5 and the head of the script ("Connection + secret resolution"). ⛔ Do not loosen the check for it.

**AC5 - The app and the renewals** (DL4; F3, F4).
1. `session.ts` and `worker-session.ts`: after a 429 the session stays, nobody is sent to sign-in, the next call tries again. In `worker-session.ts` the outcome is `transient`, as for a lost network. Every other 4xx as today, the termination notice too. In `session.ts` the 429 returns BEFORE the block `res.status >= 400 && res.status < 500`, which stays as it is: `link-target.test.ts` reads that block's text (its title "for EVERY 4xx" gets "but a 429").
2. The two `token/refresh` routes lose their `rateLimit` line and so come under the general limit.
3. **After a 429 the member's call does not go out without a token.** Today a refresh that gives nothing returns `null`, the call goes out without a token and gets 401, and screens read that 401 as a real answer: the payment screen says "Your session has expired. Please log in again" (untrue), and `ShepherdContactCard` DELETES the family's saved staff contact from the phone. So in `session.ts`, after a 429: `getAccessToken` gives the stored token while that has not yet expired (the last 30 seconds), otherwise it throws a `TypeError`, as `workerCall` does for the worker (`field-worker-api.ts`, "worker refresh unreachable"). ⛔ No `ApiError`: the screens take every error that is none as "offline", so the payment screen shows `upi_intent.attest_error` and the contact card its saved copy. ⛔ `pay.tsx` and the card are not changed; no new text. A lost network and a 5xx give `null` as today. Signing out still clears the phone: `signOut` already catches a failed logout.
4. Legs: 429 keeps the stored tokens and calls neither handler; 401 and 403 still clear them (both files; ⚠ no test RUNS the member's renewal today, they only read its text: write one like `worker-session.test.ts`); item 3: no request goes out without a token, and two calls at once share ONE refused refresh and both throw; the payment screen's words and the kept staff contact after a 429, and after a real 401 both as today; a sign-out during a 429 still clears the phone; the 11th renewal in a minute from one address is answered.
5. One test says the opposite today and is changed on purpose: `worker-session.test.ts`, "a refused refresh is DEAD…", its 429 half ("R13.3a-3 (a recorded deferral)"). ⛔ `worker-session-context.test.ts`, `'dead 429'`, STAYS as it is: it is about signing out, and a worker who signs out is signed out on the phone whatever the renewal answers.

**AC6 - CI and one real trial.**
1. `scripts/image-check`: `EDGE_AUTH_SECRET` in `check.env`. The api's leg: with proof, visitor A uses up the sign-in limit and gets 429 while B gets 401; without proof, new false addresses in `cf-connecting-ip` do not help (⛔ not in `X-Forwarded-For`: the script runs inside the container, so it is the trusted caller, AC2.5). It reads the secret from the container's own environment. ⚠ Keep today's single sign-in leg on a visitor of its own.
2. Tried once on the test server, as in 14.9's AC9: the real `compose.yaml`, our real images, Traefik 3.8.3, and a small stand-in for Cloudflare in front that sets the two headers as Cloudflare does. A loads `/members` until it says "temporarily unavailable"; B's page still opens; A with a false `X-Forwarded-For` and a false `CF-Connecting-IP` stays refused; the same three for the app's sign-in. **A staff sign-in, its first step:** the right password through the whole chain answers `mfa_required` and sets the cookie `twt_admin_sid`, and `POST /api/v1/auth/passkey/authenticate/options` with that cookie answers 409 `auth.no_passkey` (this new account has none; without the cookie it is 401 `auth.no_login`). The trial's database has no staff: make one with `createAdminAccount`, in a small script run inside the api container from the mounted folder, as `inside/probe-api.mts` is (so with the stand-in's keys). Copy the small `deps` object of `scripts/provision-admin.ts` ("A MINIMAL deps object"); ⛔ not `createDeps`, which starts queues and channels. The passkey itself is not tried. ⛔ Say "tried", never "deployed".

**AC7 - The papers.**
- `infra/dokploy/README.md`: the setting, also in §5 for the first staff account (AC4.7) (`openssl rand -hex 32`; the same text as Terraform's `edge_auth_secret`); how to change it (Cloudflare first, then Dokploy: in between everybody counts as one, nothing breaks); the warning of AC4.2; the paragraph "All visitors count as one" goes. In Cloudflare "Remove visitor IP headers" and Pseudo IPv4 "Overwrite Headers" stay off. ⛔ Leave Traefik's `forwardedHeaders` as Dokploy sets them.
- **The check after the first deployment,** in that README and as a dated line at roster Row 72 (h), through the real domain, in this order:
  1. Eleven wrong sign-ins within a minute, ⛔ with no header of our own: the 11th must say 429. In the same minute a phone on another network must still be answered.
  2. Still within that minute, one more with a false `CF-Connecting-IP`. Right is either Cloudflare's own refusal (its error page, F15) or our 429. ⛔ Wrong is our 401: then the false address was believed.
- The comments that describe the old rule, in the same commit as the code: `server.ts`, `channel-webhooks/routes.ts` ("the key is the spoofable `request.ip`"), `security-headers/index.ts` (the honeypot's `ip` is now an address that was seen, still no proof of a person), `public-pages/routes.ts`, `abuse-rules.ts`, `login-wall.spec.ts`, `rate-limit-key.spec.ts`, `directory-abuse-rules.yaml` note 3, `directory.server.ts`, `sahyog.server.ts`, `sahyog-vivran.server.ts`, the pages, `directory-client.test.ts`, and in the app the heads of `session.ts` ("⚠ Every 4xx includes a 429") and `worker-session.ts` ("any other 4xx").
- Deferred-work, dated lines: "THE FORWARDED RATE-LIMIT KEY IS CALLER-SUPPLIED" closed with its honeypot half; "IP-based anti-enumeration keying" closed; the 429 item and `R13.3a-3` (its 429 half) closed; `D2-1.13`: the servers read the header now, refusing is still open. Roster Row 29 note (5): a dated line. ADR-0042 names the spoofable key: ⛔ not edited, the story says it.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 BigDev's answers to DL1 to DL4: `2026-12-31-766`, committed alone. It names what it changes: `2026-08-20-143` item 9 (`trustProxy` was left alone until the deployment was known; this is that story), `2026-08-21-145` item 2 (the public site forwards the proven address, otherwise `Astro.clientAddress`), `2026-10-10-315` C3 (429).
  - [x] 0.2 `git fetch`; rebase if `main` has moved. Rebased 2027-01-01 onto `8011fe805`: 5.15, 13.9a and 14.13 are in it. Still open then: `6-44`'s branch changes `session-context.tsx`, `deferred-work.md` and the roster; row `14-12` will change `check.env`. ⚠ After a rebase compare `.decision-log.md` with `main`'s: only the `-766` block may differ.
- [x] **Task 1 - The tests first,** red on today's code: AC1.3, AC2.4, AC2.5, AC3.3, AC5.4.
- [x] **Task 2 - The rule** (AC1).
- [x] **Task 3 - The api** (AC2, AC5.2, its half of AC4).
- [x] **Task 4 - The public site** (AC3, its half of AC4, ⛔ with the five test files of AC4.5).
- [x] **Task 5 - The app** (AC5.1, AC5.3 no call without a token, AC5.5).
- [x] **Task 6 - `compose.yaml`, the image check, the trial** (AC4.1, AC4.6, AC6).
- [x] **Task 7 - Papers and comments** (AC7).
- [x] **Task 8 - Review,** then lint, typecheck, tests of all packages, `microcopy`, `friction-budget`, `deploy-settings:test`; the full gate once, after the review. ⛔ Every test and image build on the server, none on the Mac. ⚠ 2027-01-01, from the code review: **the full gate has NOT run.** It is the pull request's CI, and is still owed. ✅ 2027-01-01: run `53101890035` on PR #467, 57 of 57.

### Review Findings

Code review 2027-01-01 at `e71cf30dd` (`4f2e4af9a` since the rebase onto `main` `1f23fa00d`) (`bmad-code-review`: Blind Hunter, Edge Case Hunter, Acceptance Auditor; by reading). No `decision-needed`. No way found for a visitor to choose the address, and no acceptance criterion broken in the code. The three layers read the whole diff, the two last fixes of Task 8 included.

- [x] [Review][Patch] (medium) The check after the first deployment can pass while the feature is broken: with two different secrets, visitors count by Cloudflare's server, yet the 11th sign-in can still say 429 and a second phone, through another Cloudflare server, is still answered. Add a step: open `/members` once, then the logs of the api and the public site since the start hold no `edgeReason` warning [infra/dokploy/README.md:276]
- [x] [Review][Patch] (low) The README says a request past Cloudflare is counted by the address Traefik saw. True for the api only: the public pages count all such requests together, by Traefik's own address [infra/dokploy/README.md:271]
- [x] [Review][Patch] (low) The file's head still says the limit is "keyed by IP"; `token/refresh` has no limit of its own now [apps/api/src/modules/auth/member/member-auth.routes.ts:11]
- [x] [Review][Patch] (low) The api's reader scan misses `({ ip }) => ip`, `_request.ip` and `incoming.ip`, and a text holding `*/*` hides the code after it from the scan (all four tried with its expressions; no reader in `src` is hidden today) [apps/api/tests/unit/visitor-address-readers.test.ts:35]
- [x] [Review][Patch] (low) Nothing on the public site fails for a page that reads `X-Forwarded-For`, or for `security.allowedDomains` in the Astro config (trap 1), which would make `clientAddress` the visitor's own text [apps/public/tests/visitor-address.test.ts:163]
- [x] [Review][Patch] (low) After a 429 the stored token is given with any time left, even milliseconds; it can lapse on the way, get 401, and the contact card then deletes the saved contact. Keep a few seconds in hand [apps/mobile/lib/session.ts:149]
- [x] [Review][Patch] (low) Task 8 is ticked and includes "the full gate once, after the review"; it has not run (the pull request's CI is to be it). Say it is still owed [this file, Task 8]
- [x] [Review][Defer] A member renewal that fails with a 5xx or no network gives `null` while the token is still good, so the call goes out without one [apps/mobile/lib/session.ts:180] — deferred, pre-existing (14.10-D3)
- [x] [Review][Defer] Any other 4xx on a renewal, a 408 or a Cloudflare challenge included, signs the member out [apps/mobile/lib/session.ts:182] — deferred, pre-existing (14.10-D4)
- [x] [Review][Defer] Terraform lets the secret header's name and the ingress mechanism be set to values our servers do not read [infra/cloudflare/variables.tf:110] — deferred, pre-existing (14.10-D5)

**The patches, 2027-01-01.** All 7 applied. Read after that by others than their author: three layers over the patch diff, which found real faults in the first round (the Task 8 note was never written; the new public scan used the old comment stripper, blind to real lines of `matrix.server.ts`; the api's parsed scan had lost `({ ip } = request)`; `hits[ip]` counted as a reader; step 3 of the check failed a healthy deployment on one stranger's warning), all mended; then one fresh reader over the result, 1 low finding, left as it is: a regex literal holding `/*` (`replace(/\/*$/, '')`) still hides the code after it from the public site's scans; nothing under `apps/public/src` is hidden today, and the old stripper did the same.

**Tried on `twt-test`, on the final code, without a database:** mobile 4,922 passed; public 919 passed, 22 skipped (they need a database; no patch touches what they read); api unit 1,928 passed, 1 skipped; lint and typecheck 42 of 42 tasks. Each of three guards taken out once, and its test failed: the 5 seconds, the new comment stripper, the assignment form. ⛔ The full gate and the api's integration specs were not run again.

**Later on 2027-01-01, the low finding above is closed** (BigDev: *"yes"*): the public site's scans now PARSE code (`.ts`, the Astro config, a page's frontmatter) and take only `<!-- -->` and `{/* */}` out of a page's markup. A fresh reader found one fault in it (the `{/* */}` pattern could run past the first `*/` and drop code), mended and read again. On `twt-test`: public 924 passed, 22 skipped; lint and typecheck 42 of 42; the faulty pattern put back fails its one new test. What still hides: a `<!--` inside a text in a page's markup, with a real `-->` later.

## Dev Notes

### The files

| File | Today | Change, and what must stay |
|---|---|---|
| `packages/edge/src/visitor-address.ts` | new | AC1. `node:crypto` and `node:net` only; no new library |
| `apps/api/src/server.ts` | `trustProxy: true`; `requestContextHook` is the first hook | AC2.1, AC2.2. ⛔ The order of all other hooks stays |
| `apps/api/src/plugins/rate-limit/index.ts` | keys end in `request.ip`; no general `keyGenerator` | AC2.3. The routes' own limits inherit the general key through `mergeParams`. ⛔ A session's or member's id still comes first |
| `apps/api/src/config.ts` | `requireEnv` for production-only settings | AC4.1; `admin-origin-config.test.ts` and `deployment-settings.test.ts` load a production config and need the new name |
| `apps/public/src/lib/directory.server.ts` | `buildForwardedFor(clientAddress)`; `API_ORIGIN` checked when the file loads | AC3; check the secret the same way. ⛔ `null` still means "send no header", never an empty one |
| `apps/public/{package.json,astro.config.mjs}` | no `@twt/edge` | add it as a dependency (`pnpm install`, and commit `pnpm-lock.yaml`: CI refuses a lock file that does not match) AND to `vite.ssr.noExternal`: outside that list the built server asks Node for TypeScript source and stops |
| `apps/public/tests/…`, five files | start the server in production mode | AC4.5 |
| `apps/mobile/lib/{session,worker-session}.ts` | every 4xx ends the session; `getAccessToken` gives `null` when a refresh fails | AC5.1, AC5.3. ⛔ `pay.tsx` and `ShepherdContactCard.tsx` stay as they are |
| `packages/logger/src/censor-keys.ts` | whole names only | AC4.3 |
| `scripts/provision-admin.ts` | loads the api's config | its head only (AC4.7) |
| `infra/dokploy/compose.yaml`, `scripts/image-check/*` | see 14.9 | AC4.1, AC6.1 |

### Traps
1. ⛔ **Do not set Astro's `security.allowedDomains`.** With it `Astro.clientAddress` becomes the FIRST entry of `X-Forwarded-For`, the one the visitor writes (`astro/dist/core/app/node.js`).
2. **`app.inject` is no proof for F9.** The cookie leg needs `x-forwarded-proto: https` and `COOKIE_SECURE=1`, as in production.
3. The line "incoming request" is written BEFORE any hook, so for the app it shows Cloudflare's server, and for public pages the visitor. Leave it. ⛔ Do not repair it with `rewriteUrl` or `genReqId`.
4. Node joins a header that comes twice into `a, b`. That is no address: `no_address`.
5. The secret has nothing to do with Turnstile's or the webhook's. ⛔ It is no reason to skip a sign-in, a permission check or a limit.
6. `rate-limit-key.spec.ts` counts `config: { rateLimit: limits.search }` in `routes.ts` and refuses a `keyGenerator` there: the change belongs in the plugin.
7. The counters live in each server's memory. The api runs once today; with two, each counts alone. Not changed.
8. `apps/public/tests/no-kms-in-public.test.ts` scans comments too. A plain shared secret is allowed there, a key is not.
9. The wording gate reads admin code and tests ("report", "receipt", "invoice" fail).
10. The limiter uses the real clock (`Date.now()`), and a key's minute starts at its first request: a test's `clock: () => FROZEN` does not stop it. The frozen clock is for what counts by `deps.clock`: the one audit line per minute, the limit on sending codes, and AC4.2's 10 minutes (the api by `deps.clock`; the public site has none, so its helper takes the time as an argument).

### What this story does not do
- Refuse requests that pass by Cloudflare (DL2; Row 72 (h)(iii), `D2-1.13`).
- Raise the limits for phones that share an IPv4 address (F13). `LOGIN_RATE_MAX` and its neighbours are settings; the numbers wait for real traffic. ⚠ None is passed by `compose.yaml` today.
- Limits in Cloudflare itself, or a count shared by several api servers.

### What the operator (BigDev) does later, ⛔ not this story
Make the secret, set it in Terraform (`TF_VAR_edge_auth_secret`) and in Dokploy; the check after the first deployment (AC7).

**Libraries:** none new. `@twt/edge` becomes a dependency of `apps/public`.

### From the stories before
14.9: the settings test fails for a setting that is read and not passed; the image check starts the real `compose.yaml`; labels and headers are tried with real Traefik, not only read; a guard must be removed once to see its test fail; fresh readers found faults in every round of fixes.

### References
`2026-12-31-766` · `2026-12-31-753` item 6 · `2026-08-20-143` item 9 · `2026-08-21-145` item 2 · `2026-10-10-312` AL6 and `-315` C3 · `2026-12-18-608` item 1 · `2026-12-18-610` · ADR-0010 §4 · architecture §2.11, §5.8, §5.8a (60 public searches a minute per IP) · AR-33, AR-52 · Story 14.9 F16, F17 · roster Rows 29 (5), 72 (h) · deferred-work: the forwarded key, `D2-1.13`, `R13.3a-3`, the 6.30 item on 429

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`)

### Debug Log References

Everything ran on `twt-test` (own folder, own database container); nothing on the Mac.

- **0.2** `origin/main` was still `8011fe805`: no rebase.
- **Red first.** On the old code: api 10 of 15 behaviour legs and the reader list, public 19, logger 4, app 10. ⚠ One app leg, "no request goes out without a token", first passed on the OLD code by itself: the api client keeps the `fetch` it finds when it is made, so the stand-in never reached it. The stand-in is now there before the client, with a control that the same call does go out with a good token.
- **The guards removed one by one, 25 of 25 noticed** by a test: `trustProxy` as `true` and as `false`, the hook, the general key, both renewal limits put back, the warning, each check of the secret, the address and the interval, IPv6 grouping, the public helper and a page past it, and the 429 rules of both app sessions.
- **AC6.1** `check.sh api` and `check.sh public` on freshly built images: code 0. Visitor A ten 401 then 429, B 401 in the same minute, eleven false addresses without proof ten 401 then 429.
- **AC6.2, tried once:** the real `compose.yaml`, our real images of `api` and `public`, Traefik 3.8.3 over HTTPS, a stand-in for Cloudflare that writes the two headers over whatever was sent, two visitors as two containers with addresses of their own. ⛔ Not deployed, nothing tried against Cloudflare. (`admin` and `jobs` were not started: no leg asks them.)
  - the page: A 60 times 200, then 503; B 200; A with a false `X-Forwarded-For`, a false `CF-Connecting-IP` and a guessed secret 503 five times; B still 200. ⚠ The page's words are "The directory could not be loaded", not the "temporarily unavailable" of AC6.2; the status was asked.
  - the app's sign-in: A ten 401, then 429; B 401; A with the false headers 429; B 401. Twenty renewals in a row: 401 each, none 429.
  - straight to Traefik, past Cloudflare, with a new false address each time: 429 twelve times, in the count A had used up already, because Traefik names the same real address.
  - control, another secret in the stand-in than in the settings: A used up both limits and B was refused too (429, 503); the log of both servers said `wrong_proof`, once each.
  - staff: `mfa_required` with the cookie `twt_admin_sid` (`HttpOnly`, `Secure`); the passkey options 409 `auth.no_passkey` with it, 401 `auth.no_login` without.
  - no line of any log held either secret.
- **AC4.5** the two render specs 22 of 22, the accessibility suite (as CI runs it) and the web audit: the built server starts with the made-up secret. ⛔ `real-data.pw.ts` was not run (it needs its own seeded api); it has the same line.
- **Review in this task:** one fresh reader, 9 findings, no way found for a visitor to choose the address and no leak of the secret. 7 applied (white space round the secret; four comments still telling the old rule, `abuse-rules.ts` among them; two sentences of the README; two holes in the scans; a clean-up that deleted nothing). The fixes read again: 2 more, applied (the new hook is now literally the first; a wrong reason in the honeypot's comment). ⛔ This is not the code review (`bmad-code-review`), which comes next.
- **On the final code:** both images built again, `check.sh` code 0 for both, and the trial of AC6.2 a second time with the same answers.
- **The tests, after the review:** api 388 files in three parts, each on a database of its own: 5,485 passed, 1 red; public 929; app 4,921; all other packages 33 of 33 turbo tasks (their live-database tests are skipped there: this story changes nothing they read but two names in the logger's list); lint and typecheck of the whole repo; ten root checks, `microcopy`, `friction`, `deploy-settings` among them. After the last two fixes the api's unit tests and the specs of this area again: 2,132 passed.
  - The red one is `helpline-answer.spec.ts`, "five sends, five tries": 6.46-D6, known. Another file empties the same counters on the same database; it ran in the same part. Alone, on three databases, 28 of 28. Its count goes by the claim, not by an address.
  - ⛔ `ci:local` was not run: the pull request's CI is the full gate.

### Completion Notes List

- 2026-12-31: ultimate context engine analysis completed - comprehensive developer guide created. No repo code written.
- **The rule** is in `packages/edge/src/visitor-address.ts`: what is believed, what counts together, how the setting is checked and when to warn. Both servers use the same functions, so they cannot drift.
- **The api:** `trustProxy: 1`; a first hook writes the proven address where `request.ip` reads it; every limit counts by `visitorKey(request.ip)`; records keep the whole address. Renewals have no limit of their own any more.
- **The public site:** `buildForwardedFor(headers, clientAddress)` in the four pages and the photo endpoint.
- **The app:** after a 429 the session stays; the member client gives the stored token while it is good and otherwise throws a `TypeError`. `pay.tsx` and `ShepherdContactCard.tsx` are unchanged, and tests mount both.
- **White space round `EDGE_AUTH_SECRET` is dropped** (not in the ACs, from the fresh read): a header arrives without it, so the two could never match.
- ⚠ **Seen, not changed:** a field worker's call with an expired token still goes out once without one after a 429, gets 401, and is then treated as a lost network (as AC5 words it; the session stays). And older than this story: a member renewal that answers late, after a sign-out or a new sign-in, can still overwrite or clear the newer session; `worker-session.ts` has a guard for that, `session.ts` has none.
- ADR-0042 names the key as spoofable: ⛔ not edited (AC7); since this story it is not.
- **Owed by BigDev, later:** the secret in Terraform and in Dokploy, and the check after the first deployment (roster Row 72 (h)).

### File List

**New**

- `apps/api/src/plugins/visitor-address/index.ts`
- `apps/api/tests/integration/visitor-address.spec.ts`
- `apps/api/tests/unit/visitor-address-readers.test.ts`
- `apps/mobile/tests/unit/member-session-limited-render.test.ts`
- `apps/mobile/tests/unit/member-session.test.ts`
- `apps/public/tests/visitor-address.test.ts`
- `packages/edge/src/visitor-address.ts`
- `packages/edge/tests/visitor-address.test.ts`

**Changed**

- `_bmad-output/implementation-artifacts/14-10-each-visitor-counts-as-one-visitor.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/api/.env.example`
- `apps/api/src/config.ts`
- `apps/api/src/modules/auth/field-worker/field-worker-auth.routes.ts`
- `apps/api/src/modules/auth/member/member-auth.routes.ts`
- `apps/api/src/modules/auth/member/otp-rate-limit.ts`
- `apps/api/src/modules/auth/shared/turnstile.ts`
- `apps/api/src/modules/channel-webhooks/routes.ts`
- `apps/api/src/modules/public-pages/abuse-rules.ts`
- `apps/api/src/modules/public-pages/handlers.ts`
- `apps/api/src/modules/public-pages/routes.ts`
- `apps/api/src/modules/step-up/index.ts`
- `apps/api/src/plugins/rate-limit/index.ts`
- `apps/api/src/plugins/security-headers/index.ts`
- `apps/api/src/server.ts`
- `apps/api/tests/integration/login-wall.spec.ts`
- `apps/api/tests/integration/public-pages/rate-limit-key.spec.ts`
- `apps/api/tests/unit/admin-origin-config.test.ts`
- `apps/api/tests/unit/deployment-settings.test.ts`
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/lib/session.ts`
- `apps/mobile/lib/worker-session.ts`
- `apps/mobile/tests/unit/link-target.test.ts`
- `apps/mobile/tests/unit/worker-session.test.ts`
- `apps/public/astro.config.mjs`
- `apps/public/package.json`
- `apps/public/src/lib/directory.server.ts`
- `apps/public/src/lib/sahyog-vivran.server.ts`
- `apps/public/src/lib/sahyog.server.ts`
- `apps/public/src/pages/in-memoriam.astro`
- `apps/public/src/pages/members.astro`
- `apps/public/src/pages/sahyog-vivran/[driveToken].astro`
- `apps/public/src/pages/sahyog-vivran/[driveToken]/memorial-photo.ts`
- `apps/public/src/pages/sahyog.astro`
- `apps/public/tests/a11y/axe.pw.ts`
- `apps/public/tests/directory-client.test.ts`
- `apps/public/tests/integration/public-pages/family-memorial-render.spec.ts`
- `apps/public/tests/integration/public-pages/in-memoriam-render.spec.ts`
- `apps/public/tests/real-data-test/real-data.pw.ts`
- `apps/public/tests/sahyog-vivran-client.test.ts`
- `apps/public/tests/web-audit/web-audit.pw.ts`
- `docs/launch-gate-inventory/inventory-roster.md`
- `infra/dokploy/README.md`
- `infra/dokploy/compose.yaml`
- `packages/contracts/public-pages/directory-abuse-rules.yaml`
- `packages/edge/src/index.ts`
- `packages/logger/src/censor-keys.ts`
- `packages/logger/tests/censor.test.ts`
- `pnpm-lock.yaml`
- `scripts/deploy-settings/deploy-settings.test.ts`
- `scripts/image-check/ask-api.mjs`
- `scripts/image-check/check.env`
- `scripts/provision-admin.ts`

### Change Log

- 2026-12-31: created (v1.0), DL1 to DL4 open.
- 2026-12-31: DL1 to DL4 answered, all as proposed (`2026-12-31-766`) (v1.1).
- 2026-12-31: validated (v1.2), by reading; 13 findings applied: five test files that need the secret; the sign-out test that must stay; what the public server does with a bad secret; a warning for `no_address`, one limit per reason; where the false addresses go in AC2.5 and AC6.1; how the trial signs staff in; the payment screen's words; and six smaller ones.
- 2027-01-01: rebased onto `main` `8011fe805`; validated a second time (v1.3), by reading; 8 findings applied: the first staff account's command needs the setting; the check after the first deployment in two parts (F15); the exact censored names; no call without a token after a 429, in place of a change to the payment screen alone; what has landed since; one more old comment; both directions for the scans; the trial's `deps`.
- 2027-01-01: built, Tasks 1 to 8; status review; one fresh read, 9 findings: 7 applied, 1 was this record, 1 left as AC5 words it; the fixes read again.
- 2027-01-01: code review (see Review Findings): 7 patches applied, 3 deferred (14.10-D3 to D5), 12 dismissed. ⚠ **AC5.3 as built is narrower than its words:** after a 429 the member's stored token is given only while it has more than 5 seconds left, not merely "not yet expired". It narrows the chance of a 401 for a token that lapses on the way; a phone clock that is far behind can still cause one.
- 2027-01-01: PR #467 opened, after a rebase onto `main` `1f23fa00d`. ⚠ Lines above that say "not pushed" were true when written.
- 2027-01-01: **LANDED** on `main` by fast-forward (`scripts/land.sh 467`), `1f23fa00d..9a68f1882`, 13 commits. PR run `53101890035` 57 of 57 on attempt 2: attempt 1 failed by chance in `claim-peer-mesh.test.ts` (a random id held `98765`). The run before it, `53100033434`, failed `friction-budget`: the story had no declaration, added in `9a68f1882`. main's run `53105174882` 57 of 57. Status `done`. ⛔ Not shown: Cloudflare itself, a deployment, a real phone. **Before the next deployment:** `EDGE_AUTH_SECRET` in Dokploy and the same text in Terraform, or the api does not start; then the check of `infra/dokploy/README.md`.
