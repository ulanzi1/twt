// packages/i18n/src/catalog.ts
//
// The in-memory translation catalog (Story 2.1, AC2). Translation keys live as data
// files at `locales/{hi,en}/{domain}.json`; this module STATICALLY imports them into
// a typed in-memory map the resolver reads.
//
// Why static imports (not fs reads): `packages/i18n` must run unchanged in the browser
// (apps/admin / Vite), React Native (apps/mobile / Metro), Astro SSR (apps/public,
// Story 2.5+) and Node — none of which can read the filesystem at runtime the way a
// build script can. JSON imports are supported by every one of those bundlers/runtimes,
// stay tree-shakeable, and pull in NO heavy i18n runtime (no i18next/react-intl).
//
// ADDING A DOMAIN: add the `{hi,en}/<domain>.json` pair, then add the two imports +
// the two registry lines below. This is deliberately explicit/reviewable (no magic
// glob) and is the only manual step — the build-time parity gate (scripts/check-parity.ts)
// then enforces Hindi parity on the new domain automatically.
//
// ⛔⚠ AND HERE IS THE TRAP THAT MANUAL STEP CREATES — READ IT BEFORE ADDING A DOMAIN.
// The parity gate walks the `locales/` DIRECTORY, ⛔ not this registry. So a domain whose JSON pair
// exists but whose two registry lines were forgotten passes `i18n:check-parity` GREEN while every
// `t()` call against it THROWS `[i18n] unknown namespace` at runtime.
// ⭐ THAT EXACT DEFECT SHIPPED. Story 11a.2 added `locales/{en,hi}/members.json` and had
// `members.astro` call `t(..., { namespace: 'members' })`, but never registered `members` here —
// so `/members` threw on EVERY REQUEST on `main`, with a green parity gate, and no test caught it
// because every test hand-built a `MembersLabels` fixture and bypassed the resolver. Found and
// fixed at Story 11a.3 by `apps/public/tests/members-copy.test.ts`, which exercises the REAL `t()`
// path. ⛔ If you add a domain, add BOTH registry lines AND a test that resolves a real key.

import enAppLinks from '../locales/en/app-links.json';
import enClaim from '../locales/en/claim.json';
import enCloseOfCycle from '../locales/en/close-of-cycle.json';
import enCommon from '../locales/en/common.json';
import enContribution from '../locales/en/contribution.json';
import enFieldWorker from '../locales/en/field_worker.json';
// Story 13.3a — the field worker APP's copy (the worker screens; ⛔ the server-text `field_worker` namespace).
import enFieldWorkerApp from '../locales/en/field_worker_app.json';
// Story 12.5b (QE14) — the partner's-own-page notice (`-486` R5).
import enMarketplace from '../locales/en/marketplace.json';
import enHelpdesk from '../locales/en/helpdesk.json';
import enMemorial from '../locales/en/memorial.json';
import enKnownPeople from '../locales/en/known_people.json';
import enNomineeLink from '../locales/en/nominee_link.json';
import enMemberDriveDetail from '../locales/en/member-drive-detail.json';
import enMemberDriveList from '../locales/en/member-drive-list.json';
import enMembers from '../locales/en/members.json';
import enBanners from '../locales/en/banners.json';
import enPolls from '../locales/en/polls.json';
import enNoticeboard from '../locales/en/noticeboard.json';
import enNiyamavali from '../locales/en/niyamavali.json';
import enNomineeConsole from '../locales/en/nominee-console.json';
import enPoolOnboarding from '../locales/en/pool-onboarding.json';
import enSahyogDrive from '../locales/en/sahyog-drive.json';
import enSahyogShared from '../locales/en/sahyog-shared.json';
import enInMemoriam from '../locales/en/in-memoriam.json';
import enSahyogVivran from '../locales/en/sahyog-vivran.json';
import enTerms from '../locales/en/terms.json';
import enPrivacy from '../locales/en/privacy.json';
import enWorkplace from '../locales/en/workplace.json';
import enDesignation from '../locales/en/designation.json';
import hiAppLinks from '../locales/hi/app-links.json';
import hiClaim from '../locales/hi/claim.json';
import hiCloseOfCycle from '../locales/hi/close-of-cycle.json';
import hiCommon from '../locales/hi/common.json';
import hiContribution from '../locales/hi/contribution.json';
import hiFieldWorker from '../locales/hi/field_worker.json';
// Story 13.3a — the field worker APP's copy (the worker screens; ⛔ the server-text `field_worker` namespace).
import hiFieldWorkerApp from '../locales/hi/field_worker_app.json';
import hiMarketplace from '../locales/hi/marketplace.json';
import hiHelpdesk from '../locales/hi/helpdesk.json';
import hiMemorial from '../locales/hi/memorial.json';
import hiKnownPeople from '../locales/hi/known_people.json';
import hiNomineeLink from '../locales/hi/nominee_link.json';
import hiMemberDriveDetail from '../locales/hi/member-drive-detail.json';
import hiMemberDriveList from '../locales/hi/member-drive-list.json';
import hiMembers from '../locales/hi/members.json';
import hiBanners from '../locales/hi/banners.json';
import hiPolls from '../locales/hi/polls.json';
import hiNoticeboard from '../locales/hi/noticeboard.json';
import hiNiyamavali from '../locales/hi/niyamavali.json';
import hiNomineeConsole from '../locales/hi/nominee-console.json';
import hiPoolOnboarding from '../locales/hi/pool-onboarding.json';
import hiSahyogDrive from '../locales/hi/sahyog-drive.json';
import hiSahyogShared from '../locales/hi/sahyog-shared.json';
import hiInMemoriam from '../locales/hi/in-memoriam.json';
import hiSahyogVivran from '../locales/hi/sahyog-vivran.json';
import hiTerms from '../locales/hi/terms.json';
import hiPrivacy from '../locales/hi/privacy.json';
import hiWorkplace from '../locales/hi/workplace.json';
import hiDesignation from '../locales/hi/designation.json';

import type { Locale } from './locale.js';

/** A single domain's flat key→string map for one locale. */
export type Catalog = Record<string, string>;

const catalogs: Record<Locale, Record<string, Catalog>> = {
  en: { common: enCommon, niyamavali: enNiyamavali, terms: enTerms, privacy: enPrivacy, claim: enClaim, contribution: enContribution, 'close-of-cycle': enCloseOfCycle, 'pool-onboarding': enPoolOnboarding, 'nominee-console': enNomineeConsole, helpdesk: enHelpdesk, banners: enBanners, polls: enPolls, members: enMembers, noticeboard: enNoticeboard, 'sahyog-drive': enSahyogDrive, 'sahyog-shared': enSahyogShared, 'in-memoriam': enInMemoriam, 'sahyog-vivran': enSahyogVivran, 'member-drive-list': enMemberDriveList, 'member-drive-detail': enMemberDriveDetail, 'app-links': enAppLinks, workplace: enWorkplace, designation: enDesignation, known_people: enKnownPeople, nominee_link: enNomineeLink, memorial: enMemorial, field_worker: enFieldWorker, field_worker_app: enFieldWorkerApp, marketplace: enMarketplace },
  hi: { common: hiCommon, niyamavali: hiNiyamavali, terms: hiTerms, privacy: hiPrivacy, claim: hiClaim, contribution: hiContribution, 'close-of-cycle': hiCloseOfCycle, 'pool-onboarding': hiPoolOnboarding, 'nominee-console': hiNomineeConsole, helpdesk: hiHelpdesk, banners: hiBanners, polls: hiPolls, members: hiMembers, noticeboard: hiNoticeboard, 'sahyog-drive': hiSahyogDrive, 'sahyog-shared': hiSahyogShared, 'in-memoriam': hiInMemoriam, 'sahyog-vivran': hiSahyogVivran, 'member-drive-list': hiMemberDriveList, 'member-drive-detail': hiMemberDriveDetail, 'app-links': hiAppLinks, workplace: hiWorkplace, designation: hiDesignation, known_people: hiKnownPeople, nominee_link: hiNomineeLink, memorial: hiMemorial, field_worker: hiFieldWorker, field_worker_app: hiFieldWorkerApp, marketplace: hiMarketplace },
};

/** The domain (namespace) names that have at least one locale catalog. */
export const KNOWN_NAMESPACES: readonly string[] = ['common', 'niyamavali', 'terms', 'privacy', 'claim', 'contribution', 'close-of-cycle', 'pool-onboarding', 'nominee-console', 'helpdesk', 'banners', 'polls', 'members', 'noticeboard', 'sahyog-drive', 'sahyog-shared', 'in-memoriam', 'sahyog-vivran', 'member-drive-list', 'member-drive-detail', 'app-links', 'workplace', 'designation', 'known_people', 'nominee_link', 'memorial', 'field_worker', 'field_worker_app', 'marketplace'];

/** Look up a `{locale}/{namespace}` catalog, or `undefined` if it is not registered. */
export function getCatalog(locale: Locale, namespace: string): Catalog | undefined {
  return catalogs[locale][namespace];
}
