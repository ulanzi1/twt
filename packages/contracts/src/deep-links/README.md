# `packages/contracts/src/deep-links/`

Transport-layer contracts for the **deep-link** URL grammar per architecture line 4555-4556 + Sprint Change Proposal Item 12 (epics line 525) — canonical URL formation for cross-frontend deep links (mobile ↔ public ↔ admin), share-tokens, content-id parameter grammar.

## Landing Story

The substantive grammar (`DeepLinkTarget`, `formatDeepLink`, `deepLinkTargetForAlert`, `parseDeepLink`) landed at **Story 5.2** — populated into push payloads by `@twt/channels`' renderer. **Its one consumer is the app's push tap** (Story 5.15, `apps/mobile/lib/push-tap.ts`): the link travels as data in the message (`data.deepLink`), and the app turns it into a page when a member taps. ⚠ The app does not register the `twt` scheme, so the phone itself opens nothing with it. `apps/public/` has no deep-link landing routes, and `apps/admin/` generates no deep-links. For another Pariwar's link the app opens Home, ⛔ not the change-over that architecture §4.7 item 2 asks for: it holds one Pariwar for each sign-in.

`alert_published` may name its page with `opens` (`alerts/alert.ts`): `polls/<id>` or `membership`. `renewals` is no longer made and stays in the grammar for messages sent before Story 5.15.

## Discipline reminders

- **`.strict()` default.** Every `z.object({...})` MUST end with `.strict()` per architecture §Format patterns line 3824-3826. The `_common/strict.ts` runtime helper + the Story 1.16a friction-budget ESLint rule (deferred per `_bmad-output/implementation-artifacts/deferred-work.md` D6-1.4) jointly police drift.
- **Tenant scoping.** Deep-links resolve to tenant-scoped endpoints under `/api/v1/p/<pariwar_id>/...` or to global Pariwar-Passport surfaces under `/api/v1/global/...` per URL grammar; the grammar itself is global metadata.
- **No type-shadowing.** Per architecture §Naming patterns line 3719-3723 + Top-10 anti-pattern #2: do NOT redeclare these types elsewhere to shadow contracts here — consume, don't copy.
- **Import path.** There is **no** `@twt/contracts/deep-links` subpath export wired (no `exports` map entry on this package) — mirrors the same not-wired posture as kyc/audit/rbac. Consume via the top-level barrel: `import type { DeepLinkTarget } from '@twt/contracts'`.
- **A separate grammar: `app-links/`.** Story 6.30's `https://` app links (`<origin>/peer-request?c=<code>` — Android App Links / iOS Universal Links, opened by the OS) live in `packages/contracts/src/app-links/`, ⛔ not here. This `twt://` push grammar is untouched by 6.30 (`2026-10-10-312` AL13): since Story 5.15 its consumer is the push tap (above), which also checks the id that `parseDeepLink` does not; the app's scheme is still the prototype's `twtp05`.
