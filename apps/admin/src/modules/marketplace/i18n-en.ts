// English console-chrome resolver for the partner-offer (module) admin surface — Story 12.2 (Task 8.2; AC11, AC12).
//
// The admin console is ENGLISH-FACING (the per-module `i18n-en.ts` precedent). The OFFER's own bilingual copy (name /
// description, English + Hindi) is member-facing CONTENT, authored in the wizard and validated in the domain — ⛔ this
// chrome. ⭐ Every sentence the story QUOTES lives here VERBATIM (the Policy-meaning restatements, AC11's opening line and
// step notices, AC12's ticks and author / single-admin lines, the C10 warning, the QE11 secret copy); the derivations and
// the pages read them only through `resolveEn`, and `tests/marketplace-derive.test.ts` pins them through the real resolver.
//
// `{token}` substitution only; a missing key or a missing parameter THROWS (a silent key-as-text would ship a broken page).

const EN: Record<string, string> = {
  // ── List page ──
  'module.list.title': 'Partner offers',
  'module.list.subtitle':
    'Offers a partner makes to this Pariwar’s members. An offer is written as a draft, then another admin reviews and publishes it.',
  'module.list.new': 'New offer',
  'module.list.filter': 'Show',
  'module.list.filter.all': 'All offers',
  'module.list.empty': 'No offers yet.',
  'module.list.emptyFiltered': 'No offers in this state.',
  'module.list.error': 'Could not load the offers. Try refreshing the page.',
  'module.list.more': 'Load more',
  'module.list.moreShown': '{n} more offers shown.',
  'module.list.moreShownOne': '1 more offer shown.',
  'module.list.noMore': 'No more offers.',
  'module.list.moreError': 'Could not load more offers. Try again.',
  'module.list.open': 'Open',
  'module.list.openNamed': 'Open {name}',
  'module.list.window': '{from} – {until}',

  // ── Shared ──
  'module.loading': 'Loading…',
  'module.retry': 'Try again',

  // ── States ──
  'module.state.draft': 'Draft',
  'module.state.scheduled': 'Scheduled',
  'module.state.active': 'Live',
  'module.state.archived': 'Withdrawn or ended',

  // ── Wizard chrome ──
  'module.wizard.title': 'New partner offer',
  'module.wizard.correctedTitle': 'Corrected copy of an offer',
  'module.wizard.opening':
    'Your answers stay on this page until you press Create draft. Reloading or leaving the page loses them.',
  'module.wizard.loadingFrom': 'Loading the offer to copy…',
  'module.wizard.loadFromError': 'Could not load the offer to copy.',
  'module.wizard.fromNotFound': 'The offer to copy was not found in this Pariwar. You can start a blank offer instead.',
  'module.wizard.startBlank': 'Start a blank offer',
  'module.wizard.back': 'Back',
  'module.wizard.next': 'Next',
  'module.wizard.create': 'Create draft',
  'module.wizard.creating': 'Creating…',
  'module.wizard.stepOf': 'Step {n} of {total}',
  'module.wizard.step.a': 'Partner and offer text',
  'module.wizard.step.b': 'Who is eligible',
  'module.wizard.step.c': 'Audience',
  'module.wizard.step.d': 'When it is open',
  // Story 12.5b (QE7 (A)) — step (e) asks the ROUTE first, then places (a `trust_sends` offer only); step (f) the route's fields.
  'module.wizard.step.e': 'How it reaches the partner, and places',
  'module.wizard.step.f': 'Partner hand-off',
  'module.wizard.step.summary': 'Summary',
  'module.wizard.issue': 'Please fix: {message}',
  'module.wizard.issueField': 'Please fix “{field}”: {message}',

  // ── Step (a) ──
  'module.field.partner': 'Partner',
  'module.field.nameEn': 'Offer name (English)',
  'module.field.nameHi': 'Offer name (Hindi)',
  'module.field.descriptionEn': 'Description (English)',
  'module.field.descriptionHi': 'Description (Hindi)',
  'module.reason.partner': 'Choose a partner.',
  'module.reason.nameEn': 'Enter the offer name in English.',
  'module.reason.nameHi': 'Enter the offer name in Hindi.',
  'module.reason.descriptionEn': 'Enter the description in English.',
  'module.reason.descriptionHi': 'Enter the description in Hindi.',
  'module.reason.nameTooLong': 'An offer name can be at most 120 characters.',
  'module.reason.descriptionTooLong': 'A description can be at most 2000 characters.',

  // ── Partner picker ──
  'module.partner.choose': 'Choose a partner',
  'module.partner.none': 'No partners are registered yet.',
  'module.partner.loadError': 'Could not load the partners.',
  'module.partner.new': 'Register a new partner',
  'module.partner.nameEn': 'Partner name (English)',
  'module.partner.nameHi': 'Partner name (Hindi)',
  'module.partner.save': 'Register partner',
  'module.partner.saving': 'Registering…',
  'module.partner.cancel': 'Cancel',
  'module.partner.hint': 'A partner cannot be renamed later. A misspelt partner is registered again under the right name.',
  'module.partner.nameTaken': 'A partner with this English name is already registered. Choose it from the list.',
  'module.partner.nameInvalid': 'Check both names: each needs letters, and the Hindi name needs Hindi text.',
  'module.partner.error': 'Could not register the partner. Try again.',
  'module.partner.notListed': 'The chosen partner (not in the list shown here)',

  // ── Step (b) ──
  'module.eligibility.all': 'All statuses',
  'module.eligibility.only': 'Only these statuses',
  'module.reason.eligibilityMode': 'Choose whether the offer is for every status or only some.',
  'module.reason.eligibilityStates': 'Tick at least one status.',
  'module.status.pending-kyc': 'Waiting for KYC',
  // Code review 2026-11-28 (R41 from D2, then D3; BigDev) — "Waiting for the joining fee" is false while the fee is optional.
  'module.status.pending-fee': 'Identity step done, joining not finished',
  'module.status.pending-valid': 'Lock-in over — waiting for a trustee to check identity',
  'module.status.lock-in': 'In the lock-in period',
  'module.status.active': 'Active',
  'module.status.active-in-grace': 'Active (grace period)',
  'module.status.lapsed-unpaid': 'Lapsed (unpaid)',
  // Story 3.14 (AC11; 12.2 RD5 / G18) — the lock-in now ends, so "Lock-in over" and "Active" hold members; only the grace pair can be
  // empty, and only while a Pariwar's fee is optional (3.17 DL7). Conditional — ⛔ "no member".
  'module.eligibility.graceStatusesNote':
    "Members are moved into Active (grace period), and then Lapsed (unpaid), only while a Pariwar's joining fee is required. While it is optional (the default), nobody is moved into them, so these two statuses may hold no member.",
  'module.eligibility.mayReachNoMember': "While this Pariwar's joining fee is optional, this offer may reach no member.",
  'module.eligibility.statusesLabel': 'Membership statuses',

  // ── Step (c) ──
  'module.scope.members-all': 'Every member of the Pariwar',
  'module.scope.state': 'Members in some states',
  'module.scope.district': 'Members in some districts',
  'module.scope.roleCohort': 'Targeting by role or cohort is not available.',
  'module.scope.noStates': 'A state audience is not available: this Pariwar has no published place list with states.',
  'module.scope.noDistricts': 'A district audience is not available: this Pariwar has no districts recorded.',
  'module.scope.search': 'Search places',
  'module.scope.noMatch': 'No place matches the search.',
  'module.scope.tooLong': 'Cannot be used: longer than 120 characters.',
  'module.scope.truncated':
    'This Pariwar has more districts than can be shown here. Only the first {n} are listed, so only those can be chosen.',
  'module.scope.sourceTree': 'Places from the Pariwar’s published place list.',
  'module.scope.sourceWorkplaces': 'Districts from the Pariwar’s listed workplace districts.',
  'module.scope.inState': '{district} ({state})',
  'module.scope.chosen': '{n} chosen',
  'module.scope.notListed': 'Chosen, but not in the list shown here (it may have been removed, or be past the first 200):',
  'module.scope.removeNamed': 'Remove {value}',
  'module.scope.loadError': 'Could not load the places.',
  'module.reason.scopeKind': 'Choose the audience.',
  'module.reason.scopeValues': 'Choose at least one place.',
  'module.reason.scopeTooMany': 'Choose at most 200 places.',

  // ── Step (d) ──
  'module.field.validFrom': 'Opens',
  'module.field.validUntil': 'Closes',
  'module.window.ist': 'India time: {time}',
  'module.window.browser': 'Your computer’s time: {time}',
  'module.reason.validFrom': 'Enter when the offer opens.',
  'module.reason.validUntil': 'Enter when the offer closes.',
  'module.reason.windowOrder': 'The closing time must be after the opening time.',
  'module.reason.windowYear': 'Dates before the year 2000 are not accepted.',

  // ── Step (e) — Story 12.5b: the route (⛔ default), then places ──
  'module.route.question': 'How does a member’s interest reach the partner?',
  'module.route.trust_sends': 'The Trust sends the partner the member’s details',
  'module.route.trust_sends.hint':
    'When a member registers interest, the Trust sends the partner four details: their name, mobile number, district and language.',
  'module.route.partner_form': 'The member uses the partner’s own page',
  'module.route.partner_form.hint':
    'The member opens the partner’s own page in their phone’s browser and fills it in there. The Trust sends the partner nothing about the member. This kind of offer has no places.',
  'module.field.leadRoute': 'How it reaches the partner',
  'module.reason.leadRoute': 'Choose how a member’s interest reaches the partner.',
  'module.places.none': 'No places (the partner’s own page has none)',
  'module.places.unlimited': 'Unlimited places',
  'module.places.fixed': 'A fixed number of places',
  'module.field.places': 'Number of places',
  'module.reason.placesMode': 'Choose unlimited places or a number of places.',
  'module.reason.places': 'Enter a whole number of places, 1 or more.',

  // ── Step (f) ──
  'module.field.leadUrl': 'Lead hand-off address (https://…)',
  'module.field.secretName': 'Signing key — Secret Manager secret name',
  'module.secret.copy': 'The Secret Manager secret must exist before leads are sent (a later release). This is its NAME, never the key.',
  'module.reason.leadUrl': 'Enter the lead hand-off address.',
  'module.reason.leadUrlHttps': 'The address must start with https://.',
  'module.reason.leadUrlTooLong': 'The address can be at most 4096 characters.',
  'module.reason.secretName': 'Enter the secret name.',
  'module.reason.secretNameShape': 'A secret name uses only letters, digits, - and _ (at most 255).',
  // Story 12.5b — step (f) for an offer that uses the partner's own page.
  'module.field.partnerFormUrl': 'The partner’s page (https://…)',
  'module.partnerForm.copy':
    'The page is opened exactly as written here, the same for every member. If the partner gave a code for this offer, it goes in this address. Nothing about the member is ever added to it.',
  'module.reason.partnerFormUrl': 'Enter the address of the partner’s page.',
  'module.reason.partnerFormUrlHttps': 'The address must start with https://.',
  'module.reason.partnerFormUrlTooLong': 'The address can be at most 4096 characters.',
  'module.reason.partnerFormUrlFragment': 'The address must not contain #.',

  // ── Summary (the Policy-meaning restatements — 12.1's meanings, restated, ⛔ changed) ──
  'module.summary.previewEn': 'Preview (English)',
  'module.summary.previewHi': 'Preview (Hindi)',
  'module.summary.partner': 'Partner: {name}',
  'module.summary.audience': 'Audience',
  'module.summary.eligibility': 'Statuses',
  'module.summary.window': 'Open',
  'module.summary.places': 'Places',
  'module.summary.route': 'How it reaches the partner',
  'module.audience.membersAll': 'Offered to: every member of the Pariwar',
  'module.audience.state': 'Only members whose state is one of: {places}',
  'module.audience.district': 'Only members whose district is one of: {places}',
  'module.audience.noDistrict': 'Members with no recorded workplace district are not reached by a state or district audience.',
  'module.audience.unlistedDistrict':
    'Members whose recorded workplace district is not one of the places listed here are not reached by a district audience.',
  'module.audience.matchesNobody': 'An audience that matches no member reaches nobody.',
  'module.eligibility.none': 'No status restriction — every member in the audience',
  'module.eligibility.onlyThese': 'Only members in these statuses: {statuses}',
  'module.eligibility.leftOrErased':
    'When the offer shelf opens, it will also refuse members who have left the Pariwar or whose data was erased.',
  'module.window.range': 'From {from} to {until} (India time)',
  'module.places.count': '{n} places',
  'module.places.one': '1 place',

  // ── Errors (the create / publish / withdraw codes) ──
  'module.error.manifest_invalid': 'Some offer details are not valid. The step with the problem is shown.',
  'module.error.window_ended': 'The offer window has already ended. Choose a later closing time.',
  'module.error.window_ended_detail':
    'The offer window has already ended, so this draft cannot be published. Withdraw it, then start a corrected copy with a later closing time.',
  'module.error.partner_unknown': 'That partner is not registered in this Pariwar. Choose another partner.',
  'module.error.state_scope_requires_geo_tree': 'A state audience needs a published place list with states. Choose another audience.',
  'module.error.scope_value_unknown': 'Some chosen places are not recorded for this Pariwar any more. Choose them again.',
  'module.error.scope_value_unknown_named':
    'These chosen places are not recorded for this Pariwar any more: {places}. Remove them, then choose again.',
  'module.error.placesAndMore': '{places}; and {n} more',
  'module.error.not_draft': 'Only a draft can be published. Reload the page.',
  'module.error.already_published': 'This offer has already been published. Reload the page.',
  'module.error.illegal_transition': 'This offer cannot be withdrawn from its current state. Reload the page.',
  'module.error.concurrent_change': 'This offer was changed at the same time. Reload the page.',
  'module.error.not_found': 'This offer was not found.',
  'module.error.idempotency_in_progress': 'The last attempt is still being processed. Wait a moment and try again.',
  'module.error.forbidden': 'You do not have permission to manage partner offers in this Pariwar.',
  // Story 12.5b
  'module.error.lead_route_mismatch':
    'The way you chose is not the way this offer was written to work (shown above). Choose that way to publish it. If it is not the way you want, withdraw the offer and start a corrected copy.',
  'module.error.not_partner_form': 'This offer does not use the partner’s own page.',
  'module.error.partner_form_totals_overlap':
    'These dates overlap figures already entered for another period. Enter the same dates again to correct a period, or choose dates that do not overlap.',
  'module.error.partner_form_totals_overlap_dates':
    'These dates overlap figures already entered for {from} to {until}. To correct that period, enter exactly those dates again; otherwise choose dates that do not overlap it.',
  'module.error.partner_form_totals_invalid': 'Some of the figures are not valid. Check the dates, the step names and the numbers.',
  'module.error.generic': 'Something went wrong. Try again.',

  // ── Detail page ──
  'module.detail.back': 'All offers',
  'module.detail.loadError': 'Could not load this offer.',
  'module.detail.refreshError': 'Could not refresh this offer. What you see may be out of date.',
  'module.detail.membersCannotSee': 'Members cannot see offers yet. The member offer shelf comes in a later release.',
  'module.detail.state': 'State: {state}',
  // Story 12.6 (`2026-12-04-552` QE7 (A)) — why an archived offer ended, under the state line (staff copy; `archive_reason`).
  'module.detail.archiveReason.trustee_archived': 'Withdrawn by an admin.',
  'module.detail.archiveReason.valid_until_reached': 'Ended: its end date passed.',
  'module.detail.archiveReason.slot_capacity_exhausted': 'Ended: all places were taken.',
  'module.detail.author': 'Written by {name}',
  // The Hindi name follows this text in its own `lang="hi"` element (RC18), so it is not a token here.
  'module.detail.partner': 'Partner: {en} /',
  'module.detail.leadUrl': 'Lead hand-off address: {url}',
  // Story 12.5b
  'module.detail.route': 'How it reaches the partner: {route}',
  'module.detail.partnerFormUrl': 'The partner’s page: {url}',
  'module.detail.leadsNotUsed': 'Member registrations are not used for this offer: the member goes to the partner’s own page.',
  'module.detail.publishRoute': 'How this offer reaches the partner (choose; it must be how the offer was written)',
  'module.detail.publishRouteReason': 'Choose how this offer reaches the partner.',
  'module.detail.secretName': 'Signing key secret name: {name}',
  'module.detail.notPublished': 'Not published yet.',
  'module.detail.publishedScheduled': 'Published by {name} on {at} — goes live at its opening time.',
  'module.detail.publishedActive': 'Published by {name} on {at}.',
  'module.detail.publishHeading': 'Review and publish',
  'module.detail.tick.tone':
    'I have reviewed this copy against every section of the TWT tone-review checklist (voice; register; prohibited frames; grief context; reviewer attestation), and I am not its author',
  'module.detail.tick.hindi': 'I have reviewed the Hindi text',
  'module.detail.tick.partner': 'The partner agreement for this offer is signed and includes TWT’s visual-discipline term',
  'module.detail.publish': 'Publish',
  'module.detail.publishing': 'Publishing…',
  'module.detail.published': 'Published.',
  'module.detail.created': 'Draft created.',
  'module.detail.authorCannotPublish': 'Another admin must review and publish this offer — you wrote it.',
  'module.detail.singleAdmin':
    'A Pariwar with only one admin cannot publish an offer: another admin, or a super admin granted in this Pariwar, must review and publish it.',
  'module.detail.stepUpLabel': 'publish this offer',
  'module.detail.stepUpAgain': 'The extra confirmation did not cover publishing this offer. Press Publish to start again.',
  'module.detail.withdraw': 'Withdraw this offer',
  'module.detail.withdrawing': 'Withdrawing…',
  'module.detail.withdrawn': 'Withdrawn.',
  'module.detail.correctedCopy': 'Start a corrected copy',
  'module.detail.correctedCopyHint':
    'An offer cannot be edited. To correct it, withdraw it and start a corrected copy, which is a new draft.',
  'module.detail.leadWarning':
    '{n} members registered interest in this offer. A corrected copy starts with all places free; those members can register again, and the partner may receive a second lead for the same member.',
  // ── Story 12.5b — the figures of an offer that uses the partner's own page (QE12 (A), QE13 (A); I4) ──
  'module.figures.heading': 'Figures for this offer',
  'module.figures.note':
    'Counts for this offer only — no member is named. A figure below 5 is shown as “fewer than 5”. An all-days figure is not shown when a day below 5 could be worked out from it.',
  'module.figures.fewerThan5': 'fewer than 5',
  // Review RD1 (Decision `2026-11-22-490` (1)) — an all-days figure withheld beside a day below 5 (complementary suppression).
  'module.figures.notShown': 'not shown',
  'module.figures.kind.card_shown': 'Offer shown',
  'module.figures.kind.card_opened': 'Offer opened',
  'module.figures.kind.went_to_partner': 'Went to the partner’s page',
  'module.figures.kind.came_back': 'Came back to the app',
  'module.figures.total': 'All days',
  'module.figures.caption': 'Figures for this offer: all days, then each day (India date)',
  'module.figures.byDay': 'Day (India date)',
  'module.figures.noDays': 'Nothing has been counted yet.',
  'module.figures.partner.heading': 'Figures from the partner',
  'module.figures.partner.none': 'The partner’s figures have not been entered yet.',
  'module.figures.partner.period': '{from} to {until}',
  'module.figures.partner.entered': 'Entered on {at}',
  'module.totals.heading': 'Enter the partner’s figures',
  'module.totals.hint':
    'Type in the totals the partner sent for one period: how many started, reached each step and finished, in the partner’s order. A number below 5 is kept only as “fewer than 5”. To correct a period, enter it again — the newest entry is shown.',
  'module.totals.periodStart': 'From (date)',
  'module.totals.periodEnd': 'To (date)',
  'module.totals.stageLabel': 'Step {n}: the partner’s word for it',
  'module.totals.stageFigure': 'Step {n}: how many',
  'module.totals.addStage': 'Add a step',
  'module.totals.stagesLimit': 'That is the last step: one entry holds at most {n} steps.',
  'module.totals.removeStage': 'Remove step {n}',
  'module.totals.save': 'Save the figures',
  'module.totals.saving': 'Saving…',
  'module.totals.lastStageRemoved': 'Step {n} removed.',
  'module.totals.stageRemoved': 'Step {n} removed. The steps after it are renumbered.',
  'module.totals.saved': 'The partner’s figures were saved.',
  // ── Story 12.3 (`2026-12-01-538` QE3 A, QE16 A) — the place on the members' offer list; the staff list ──
  'module.shelf.heading': 'Place on the members’ offer list',
  'module.shelf.current': 'Position {n}. Offers with a lower number come first.',
  'module.shelf.none': 'No position set. This offer comes after every offer that has one.',
  'module.shelf.label': 'Position (1 to 9999)',
  'module.shelf.save': 'Save position',
  'module.shelf.saving': 'Saving…',
  'module.shelf.saved': 'The position was saved.',
  'module.shelf.invalid': 'Enter a whole number from 1 to 9999.',
  'module.shelf.loadError': 'Could not load the position. Try refreshing the page.',
  'module.withdrawnAfterSend.heading': 'Interests withdrawn after the details were sent',
  'module.withdrawnAfterSend.note':
    'The partner already holds these details. A withdrawal made while the details were being sent is listed too. Who on staff tells the partner is not decided yet.',
  'module.withdrawnAfterSend.full': 'This list shows the latest {n} withdrawals; there may be more.',
  'module.withdrawnAfterSend.none': 'None.',
  'module.withdrawnAfterSend.caption': 'Each interest, the day its details were sent and the day it was withdrawn.',
  'module.withdrawnAfterSend.col.lead': 'Interest',
  'module.withdrawnAfterSend.col.sent': 'Details sent on',
  'module.withdrawnAfterSend.col.withdrawn': 'Withdrawn on',
  'module.withdrawnAfterSend.loadError': 'Could not load this list. Try refreshing the page.',
  'module.totals.reasonPeriod': 'Enter both dates; the second must not be before the first.',
  'module.totals.reasonYear': 'Use real dates from the year 2000 on.',
  'module.totals.reasonFigure': 'A number can be at most 2,147,483,647.',
  'module.totals.reasonStage': 'Each step needs the partner’s word for it (at most 80 characters) and a whole number.',
  'module.detail.leadWarningOne':
    '1 member registered interest in this offer. A corrected copy starts with all places free; that member can register again, and the partner may receive a second lead for the same member.',
};

/** Resolve a chrome key, substituting `{token}`s. Throws on an unknown key or a missing parameter. */
export function resolveEn(key: string, params: Readonly<Record<string, string | number>> = {}): string {
  const text = EN[key];
  if (text === undefined) throw new Error(`[marketplace i18n] unknown key '${key}'`);
  return text.replace(/\{(\w+)\}/g, (_m, name: string) => {
    const v = params[name];
    if (v === undefined) throw new Error(`[marketplace i18n] '${key}' needs the parameter '${name}'`);
    return String(v);
  });
}

/** Every key — the copy test walks them (each resolves; no stray brace once its params are given). */
export const MODULE_EN_KEYS: readonly string[] = Object.keys(EN);
