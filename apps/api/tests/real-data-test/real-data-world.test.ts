// ⭐ Story 11b.8 (Task 5.2; AC5, AC6; DL5) — THE REAL DATA TEST WORLD, and the first COMMITTED launcher for it.
//
// ⛔ NOT part of any per-PR suite: `describe.skipIf(process.env.REAL_DATA_TEST !== '1')` — the unit and live-DB runs collect
// this file and skip it. It is run BY HAND, one posture per invocation:
//
//   REAL_DATA_TEST=1 REAL_DATA_POSTURE=i  DATABASE_URL=<a THROWAWAY test database> \
//     pnpm --filter @twt/api exec vitest run tests/real-data-test/real-data-world.test.ts
//
// and then, while it listens, `REAL_DATA_POSTURE=i pnpm --filter @twt/public test:real-data` (the Playwright harness,
// `apps/public/tests/real-data-test/real-data.pw.ts`) reads the manifest this writes, measures, and writes the done-file
// this waits for. Posture `ii` is a second invocation (a second Pariwar, a second API boot — DL2: the memorial switch is
// per API process and the clause row is per Pariwar, while the public server binds ONE Pariwar at boot).
//
// ⭐ WHAT IT BUILDS (DL5) — SYNTHETIC ONLY, in a fresh Pariwar per invocation, through the real API stack:
//   · 326 drives: 6 LIVE (one current cycle, an alert `live` with its freeze committed), 200 CLOSED and 120 VERIFIED (pool
//     state `settled` — ⚠ which has ⛔ NO producer in production, `packages/domain/src/pool/public-read.ts`; seeded here so the
//     Verified section is populated, and said so in the manifest) across 40 past cycles of 8 pools, each with its own
//     `closedAt` spread over ~8 months, the district posting back-dated before it, the pool index running PER CYCLE (A…H),
//     `P-YYYY-MM-NNN` identifiers, and a nominee account-holder name on every drive. Through `seedDrives`
//     (`../integration/public-pages/_fixture.ts`, the helper `sahyog-drive.spec.ts` proves);
//   · ONE live drive with 330 CONFIRMED contributors, each a real `members` row + a `member_kyc_profiles` row (an encrypted
//     name) with the SAME `memberId` in its `contribution.confirmed` payload — 6 deliberately UNNAMED (no KYC row), two
//     pairs of DUPLICATE full names (S4; one pair across the page-1/page-2 seam), one 200-character Latin name; and the
//     nominee holder name on that drive is 200 characters (the message-block overflow, DL4 rule 2);
//   · the emulator member (AC8): `active` through the real event chain, a valid Indian mobile + blind index, in that live
//     drive's roster; assigned (376) ≥ confirmed (330);
//   · posture (ii) only: the publication clause + its pin + every deceased member's acceptance (TEST DATABASE ONLY), the
//     memorial switch ON, and a memorial world (`seedMemorialWorld` with `intoPariwar`): one memorial Sent through the real
//     handover + multipart Send (photo + kinship), APPROVED through the real review route; one approved then TAKEN DOWN
//     through the real domain writers.
//   · posture (i): ⛔ NO clause row; the API booted with `MEMORIAL_AUTHORSHIP_ENABLED: '0'` and that ASSERTED.
// ⚠ RAW INSERTS, STATED (the manifest's `rawInserts` lists them): every `contribution.confirmed` event (the real writers — the
// reconciliation matcher and self-verify — need statements and UTRs), contributor `members` rows, `member_pool_assignments`,
// `cycle_freeze_commits`, the `alerts` row, and (for the memorial worlds' pools) the close event, posting and bank row —
// as the existing specs do. Real writers: `projectMemberState` (the emulator member), the KYC envelope, the mobile envelope +
// blind index, the nominee declaration, handover, Send, review decision, take-down.
// ⛔ NEVER a real person's data. Names are realistic Latin-script Indian full names from a fixed generator (a short blocklist
// of public figures is refused); `EnglishScriptName` is asserted on every one.
//
// ⚠ Boot (stated in the manifest): `buildTestDeps` (via `createReviewHarness`) — the in-process FAKE KMS and ⛔ NO KMS audit
// hook (the real `createDeps` installs one per `decryptDek`); a capturing audit sink; the rate ceilings PINNED (the real
// `SEARCH_RATE_MAX` is 60/min per IP and an API 4xx renders `/sahyog`'s rejection view, ⛔ rows).

import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isEnglishScriptName } from '@twt/contracts';
import { alert as alertDomain, encryption, ids, member as memberDomain, memorial, pool as poolDomain, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { encryptNomineeBankField } from '../../src/modules/claims/nominee-bank-crypto.js';
import { closeScopeTx, openScopeTx } from '../../src/modules/multi-tenant/scope-tx.js';
import { __resetDirectoryAbuseCounters } from '../../src/modules/public-pages/index.js';
import { hasDatabase, type TestApp } from '../integration/_setup.js';
import { createReviewHarness, handover, jpegWithGps, send, sendFields, type MemorialWorld, type Part, seedMemorialWorld } from '../integration/memorial/_fixture.js';
import { seedDrives, type SeedDriveSpec } from '../integration/public-pages/_fixture.js';

const ENABLED = process.env['REAL_DATA_TEST'] === '1';
/**
 * ⚠ EXACTLY `i` or `ii` (unset = `i`). A typo (`II`, `2`, `ii `) used to run posture (i) — the memorial switch off, no clause row — and
 * record it as a valid (i) run (code review 2026-12-19). Checked only when the run is enabled, so a plain `vitest run` still imports.
 */
const POSTURE_RAW = process.env['REAL_DATA_POSTURE'] ?? 'i';
if (process.env['REAL_DATA_TEST'] === '1' && POSTURE_RAW !== 'i' && POSTURE_RAW !== 'ii') {
  throw new Error(`REAL_DATA_POSTURE must be exactly "i" or "ii", got ${JSON.stringify(POSTURE_RAW)}`);
}
const POSTURE = POSTURE_RAW === 'ii' ? 'ii' : 'i';
/** A positive whole number from the environment, or `fallback` when unset; anything else throws (a NaN wait is a 5 h hang). */
function envWholeNumber(name: string, fallback: number, min: number): number {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) throw new Error(`${name} must be a whole number >= ${String(min)}, got ${JSON.stringify(raw)}`);
  return n;
}
/** How long the API stays up waiting for the harness's done-file (default 4 h). */
const WAIT_MS = process.env['REAL_DATA_TEST'] === '1' ? envWholeNumber('REAL_DATA_WAIT_MS', 4 * 60 * 60 * 1000, 1) : 0;
/**
 * Story 11b.8 Task 7 (AC8, the emulator pass) — a FIXED port for the API (the app's `EXPO_PUBLIC_API_URL` is
 * `http://10.0.2.2:3000`, the emulator's alias for the host's loopback). Unset ⇒ a random port, as the harness run uses. When
 * set, a read-only control server on `port + 1` answers `GET /otp` with the last sign-in code the fake delivery sent (test
 * deps send no SMS), so a member can sign in on the device. ⛔ Never in a real environment: this file runs only under vitest.
 */
const FIXED_PORT = process.env['REAL_DATA_TEST'] === '1' ? envWholeNumber('REAL_DATA_PORT', 0, 0) : 0;

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
export const EVIDENCE_DIR = join(repoRoot, '_bmad-output', 'research', 'epic-11b-validation-gates-evidence', 'real-data');
const MANIFEST = join(EVIDENCE_DIR, `manifest-${POSTURE}.json`);
const DONE_FILE = join(EVIDENCE_DIR, `done-${POSTURE}`);
const API_CLOSE = join(EVIDENCE_DIR, `api-close-${POSTURE}.json`);

/** ⭐ The ceilings PINNED for the run (DL5) — recorded in the manifest from the BOOTED config, ⛔ from this literal. */
const RATE_ENV = {
  RATE_LIMIT_MAX: '100000',
  READ_RATE_MAX: '100000',
  SEARCH_RATE_MAX: '100000',
  WRITE_RATE_MAX: '100000',
  LOGIN_RATE_MAX: '100000',
  STEP_UP_RATE_MAX: '100000',
};

// ── Synthetic names (Latin script; ⛔ never a real person) ──────────────────────────────────────────────────────────────
const MALE_FIRST = ['Rajesh', 'Suresh', 'Ramesh', 'Mahesh', 'Dinesh', 'Anil', 'Sunil', 'Manoj', 'Santosh', 'Ashok', 'Vijay', 'Sanjay', 'Arun', 'Pankaj', 'Rakesh', 'Mukesh', 'Umesh', 'Naresh', 'Pramod', 'Vinod', 'Shailendra', 'Ravindra', 'Birendra', 'Dharmendra', 'Upendra', 'Arvind', 'Kamlesh', 'Rajiv', 'Alok', 'Amit', 'Ajay', 'Abhishek', 'Ranjit', 'Navin', 'Satish', 'Shyam', 'Gopal', 'Krishna', 'Mohan', 'Jitendra', 'Lalan', 'Deepak', 'Sudhir', 'Hemant', 'Brajesh'];
const FEMALE_FIRST = ['Sunita', 'Anita', 'Rekha', 'Kiran', 'Pushpa', 'Savita', 'Meena', 'Usha', 'Asha', 'Nirmala', 'Kanchan', 'Poonam', 'Neelam', 'Archana', 'Sarita', 'Manju', 'Renu', 'Shobha', 'Lalita', 'Geeta', 'Sushma', 'Kavita', 'Pratibha', 'Mamta', 'Vandana', 'Rashmi', 'Shanti', 'Indu', 'Madhu', 'Sangita', 'Bindu', 'Pinki', 'Rinku', 'Suman', 'Nisha'];
const MALE_MIDDLE = ['Kumar', 'Prasad', 'Nath', 'Chandra', 'Narayan', 'Kant', 'Shankar', 'Mohan', 'Bihari', 'Ranjan', 'Bhushan', 'Kishore'];
const FEMALE_MIDDLE = ['Kumari', 'Devi', 'Rani'];
const SURNAMES = ['Singh', 'Yadav', 'Sinha', 'Prasad', 'Mishra', 'Jha', 'Pandey', 'Thakur', 'Sharma', 'Choudhary', 'Mandal', 'Paswan', 'Mahto', 'Gupta', 'Verma', 'Srivastava', 'Tiwari', 'Ojha', 'Pathak', 'Rai', 'Sahni', 'Kushwaha', 'Ansari', 'Das', 'Roy', 'Dubey', 'Upadhyay', 'Mehta', 'Chaurasia', 'Rajak'];
/** ⛔ Public figures a generator over common Bihar names could otherwise produce — refused outright. */
const BLOCKLIST = new Set(['Manoj Kumar Jha', 'Vijay Kumar Sinha', 'Sanjay Kumar Jha', 'Vijay Kumar Choudhary', 'Ashok Kumar Choudhary', 'Ram Kripal Yadav', 'Rajiv Ranjan Singh', 'Nand Kishore Yadav', 'Ravi Shankar Prasad', 'Sushil Kumar Modi']);
const DISTRICTS = ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 'Nalanda', 'Saran', 'Vaishali', 'Begusarai', 'Rohtas', 'Samastipur'];

/** 200-character Latin names (DL4 rule 2 — the overflow case). Lengths asserted below. */
const LONG_CONTRIBUTOR_NAME =
  'Venkata Lakshmi Narasimha Subrahmanya Sri Ramachandra Murthy Ananthapadmanabha Krishnamacharya Raghavendra Srinivasa Gopalakrishna Hanumantha Rao Bhattacharya Chakravarty Mukhopadhyay Vishwanathan Pai';
const LONG_NOMINEE_NAME =
  'Bhagyalakshmi Venkata Naga Durgamba Satyavati Annapurna Kameswari Rajyalakshmi Subbalakshmi Sitamahalakshmi Padmavathi Varalakshmi Bhuvaneswari Kanakadurga Tripurasundari Somayajula Venkatasubramanian';

/** The scenario names (DL6) — reserved: the generator never produces them by chance. */
const S = {
  s1Deceased: 'Ramesh Prasad Yadav',
  s1NomineeA: 'Sunita Devi Yadav',
  s1NomineeB: 'Kanchan Kumari Yadav',
  s2Deceased: 'Savita Kumari Sinha',
  s2Nominee: 'Rajiv Ranjan Sinha Verma',
  s3Deceased: 'Lalita Devi Thakur',
  s3Nominee: 'Pramod Kumar Thakur',
  s4Seam: 'Kiran Kumari Yadav',
  s4SamePage: 'Ajay Kumar Mishra',
  liveDeceased: 'Mahesh Prasad Gupta',
  emulatorMember: 'Pooja Kumari Verma',
  memorialApproved: 'Kamla Devi Pathak',
  memorialTakenDown: 'Jagdish Narayan Ojha',
} as const;
const RESERVED = new Set<string>(Object.values(S));

/** Deterministic PRNG (mulberry32) — the world's SHAPE is reproducible; its ids are fresh per run. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class NameGen {
  private readonly used = new Set<string>(RESERVED);
  constructor(private readonly r: () => number) {}
  private pick<T>(xs: readonly T[]): T {
    return xs[Math.floor(this.r() * xs.length)]!;
  }
  /** A unique, realistic full name — first + middle + surname. */
  next(): string {
    for (let i = 0; i < 1000; i += 1) {
      const female = this.r() < 0.5;
      const name = female
        ? `${this.pick(FEMALE_FIRST)} ${this.pick(FEMALE_MIDDLE)} ${this.pick(SURNAMES)}`
        : `${this.pick(MALE_FIRST)} ${this.pick(MALE_MIDDLE)} ${this.pick(SURNAMES)}`;
      if (this.used.has(name) || BLOCKLIST.has(name)) continue;
      this.used.add(name);
      return name;
    }
    throw new Error('[real-data] name generator exhausted');
  }
  shuffle<T>(xs: T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.r() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  int(lo: number, hi: number): number {
    return lo + Math.floor(this.r() * (hi - lo + 1));
  }
  district(): string {
    return this.pick(DISTRICTS);
  }
}

function assertName(n: string): string {
  if (!isEnglishScriptName(n) || n.length > 200) throw new Error(`[real-data] not an EnglishScriptName: ${n}`);
  return n;
}

// ── IST helpers — the SAME arithmetic `apps/public/src/pages/sahyog.astro` uses for its filter bounds ──────────────────
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const istDay = (d: Date): string => new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
const istDayStart = (day: string): Date => new Date(new Date(`${day}T00:00:00.000Z`).getTime() - IST_OFFSET_MS);
const istDayEnd = (day: string): Date => new Date(new Date(`${day}T23:59:59.999Z`).getTime() - IST_OFFSET_MS);
const istMonth = (d: Date): string => istDay(d).slice(0, 7);

const DAY = 24 * 60 * 60 * 1000;

/** One drive of the world, as the ORACLE models it (the manifest's expected sequences are computed from these). */
interface WorldDrive {
  poolId: string;
  publicToken: string;
  status: 'live' | 'closed' | 'settled';
  closedAt: Date | null;
  district: string;
  poolIndex: number;
  letterCode: string;
  canonicalIdentifier: string;
  deceasedName: string;
  nomineeName: string;
  confirmedCount: number;
  assignedCount: number;
  cycle: number;
}

interface FilterCase {
  readonly key: string;
  /** The `/sahyog` query the visitor types (YYYY-MM-DD dates, as the page's form submits them). */
  readonly query: Record<string, string>;
  readonly tokens: string[];
}

/** `/sahyog`'s ruled order: live first (pool id DESC), then close/settle instant DESC, pool id DESC. */
function sahyogOrder(a: WorldDrive, b: WorldDrive): number {
  const aLive = a.closedAt === null ? 1 : 0;
  const bLive = b.closedAt === null ? 1 : 0;
  if (aLive !== bLive) return bLive - aLive;
  if (a.closedAt !== null && b.closedAt !== null && a.closedAt.getTime() !== b.closedAt.getTime()) {
    return b.closedAt.getTime() - a.closedAt.getTime();
  }
  return a.poolId < b.poolId ? 1 : a.poolId > b.poolId ? -1 : 0;
}

function poolIndexFromLetter(code: string): number | null {
  if (!/^[A-Z]{1,6}$/.test(code)) return null;
  let n = 0;
  for (const ch of code) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** The listing predicate, modelled (`sahyogDrivePredicate` in `packages/domain/src/pool/public-read.ts`). */
function matches(d: WorldDrive, q: Record<string, string>): boolean {
  if (q['district'] !== undefined && d.district.trim().toLowerCase() !== q['district'].trim().toLowerCase()) return false;
  if (q['closedFrom'] !== undefined && d.status !== 'live' && (d.closedAt === null || d.closedAt < istDayStart(q['closedFrom']))) return false;
  if (q['closedTo'] !== undefined && d.status !== 'live' && (d.closedAt === null || d.closedAt > istDayEnd(q['closedTo']))) return false;
  if (q['poolCode'] !== undefined) {
    const idx = poolIndexFromLetter(q['poolCode'].toUpperCase());
    if (!(d.canonicalIdentifier === q['poolCode'] || (idx !== null && d.poolIndex === idx))) return false;
  }
  return true;
}

async function inScope<T>(t: Pick<TestApp, 'deps'>, pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<T>): Promise<T> {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const out = await fn(scopeTx);
    await closeScopeTx(scopeTx, true);
    return out;
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
}

/** Multi-row VALUES placeholders: `rows` tuples of `cols` params each, with optional per-tuple casts. */
function values(rows: number, cols: number, casts: readonly string[] = []): string {
  const out: string[] = [];
  let p = 1;
  for (let r = 0; r < rows; r += 1) {
    const cells: string[] = [];
    for (let c = 0; c < cols; c += 1) cells.push(`$${p++}${casts[c] ?? ''}`);
    out.push(`(${cells.join(',')})`);
  }
  return out.join(',');
}

/** ⭐ The chunk size of every bulk insert (`apps/jobs/tests/pool-cohort-seed.ts`'s `SEED_CHUNK_SIZE`). */
const CHUNK = 500;

async function chunked<T>(rows: readonly T[], fn: (chunk: readonly T[]) => Promise<void>): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) await fn(rows.slice(i, i + CHUNK));
}

/** Real `members` rows (+ a Tier-1 KYC name when `name !== null`) — chunked, own-committing. */
async function seedPeople(t: TestApp, pariwarId: string, people: readonly { memberId: string; name: string | null }[]): Promise<void> {
  const pid = ids.pariwarId(pariwarId);
  await chunked(people, async (chunk) => {
    const kycRows: (typeof schema.memberKycProfiles.$inferInsert)[] = [];
    for (const p of chunk) {
      if (p.name === null) continue;
      kycRows.push({
        memberId: ids.memberId(p.memberId),
        pariwarId: pid,
        nameCiphertext: await encryption.encryptKycField(assertName(p.name), pariwarId, t.deps.encryption),
        dobCiphertext: await encryption.encryptKycField('1975-06-01', pariwarId, t.deps.encryption),
        verificationStrength: 'aadhaar_kyc' as const,
        source: 'digilocker' as const,
      });
    }
    await inScope(t, pariwarId, async (s) => {
      // `state` + `state_event_version` are literals per tuple (the INSERT is unguarded — the state-writer trigger guards
      // UPDATE only; `pool-cohort-seed.ts` and `seedDrives` write `active` the same way).
      const tuples = chunk.map((_, i) => `($${String(i * 2 + 1)}, $${String(i * 2 + 2)}, 'active', 1)`).join(',');
      await s.client.query(
        `INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ${tuples}`,
        chunk.flatMap((p) => [p.memberId, pariwarId]),
      );
      if (kycRows.length > 0) await s.tx.insert(schema.memberKycProfiles).values(kycRows);
    });
  });
}

/** `contribution.confirmed` events, one per member, at consecutive `event_version`s on one stream (raw — stated). */
async function seedConfirmations(t: TestApp, pariwarId: string, poolId: string, memberIds: readonly string[], at: Date): Promise<void> {
  const stream = randomUUID();
  const rows = memberIds.map((memberId, i) => ({ memberId, version: i + 1 }));
  await chunked(rows, async (chunk) => {
    await inScope(t, pariwarId, async (s) => {
      await s.client.query(
        `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
         VALUES ${values(chunk.length, 7, ['', '', '', '::jsonb', '', '', '::timestamptz'])}`,
        chunk.flatMap((r) => [
          randomUUID(),
          stream,
          'contribution.confirmed',
          JSON.stringify({ poolId, memberId: r.memberId }),
          r.version,
          pariwarId,
          new Date(at.getTime() + r.version * 60_000).toISOString(),
        ]),
      );
    });
  });
}

async function seedAssignments(t: TestApp, pariwarId: string, poolId: string, cycleId: string, memberIds: readonly string[], at: Date): Promise<void> {
  await chunked(memberIds, async (chunk) => {
    await inScope(t, pariwarId, async (s) => {
      const r = await s.client.query(
        `INSERT INTO member_pool_assignments (pool_id, member_id, pariwar_id, cycle_id, assigned_at)
         VALUES ${values(chunk.length, 5, ['', '', '', '', '::timestamptz'])}`,
        chunk.flatMap((m) => [poolId, m, pariwarId, cycleId, at.toISOString()]),
      );
      if (r.rowCount !== chunk.length) throw new Error(`[real-data] roster insert wrote ${String(r.rowCount)} of ${String(chunk.length)}`);
    });
  });
  // ⭐ The FROZEN roster — the pool snapshot IS the assignment the member card, the "View contributors" entry and the contributor
  // list read (`resolveAssignedPoolWithRosterForMember` → `listCycleBindingCandidates` → the latest `pool_snapshots` row);
  // `member_pool_assignments` alone feeds the counts (the meter's denominator). Found at the Task 7 emulator pass: without it the
  // emulator member answered `{ assigned: false }` and Home suppressed all three entries. Written as the sibling specs write it
  // (`contributions/member-name-form-parity.spec.ts`: `serializePoolSnapshot` → `schema.poolSnapshots`).
  await inScope(t, pariwarId, async (s) => {
    const row = (
      await s.client.query<{ pool_index: number; support_category: string; benefit_mechanism: string; fixed_amount: number; current_state: string }>(
        'SELECT pool_index, support_category, benefit_mechanism, fixed_amount, current_state FROM pools WHERE pool_id = $1',
        [poolId],
      )
    ).rows[0]!;
    const snapshot = poolDomain.serializePoolSnapshot({
      poolId,
      pariwarId,
      cycleId,
      poolIndex: row.pool_index,
      supportCategory: row.support_category as never,
      benefitMechanism: row.benefit_mechanism as never,
      fixedAmount: row.fixed_amount,
      currentState: row.current_state as never,
      memberAssignments: memberIds.map((m) => ({ member_id: m })),
    });
    await s.tx.insert(schema.poolSnapshots).values({
      poolId: ids.poolId(poolId),
      pariwarId: ids.pariwarId(pariwarId),
      formatVersion: snapshot.format_version,
      schemaVersion: snapshot.schema_version,
      integrityHash: snapshot.integrity_hash,
      stateEventVersion: 1,
      snapshot,
    });
  });
}

/** A valid Indian mobile (10 digits, leading 8 — ⛔ never `91…` / `0…` prefixed), random per run (the blind index is global). */
function randomMobile(): string {
  return `87${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
}

async function giveMobile(t: TestApp, pariwarId: string, memberId: string): Promise<string> {
  const mobile = randomMobile();
  const normalized = encryption.normalizeMobile(mobile);
  if (normalized === null) throw new Error(`[real-data] not a valid Indian mobile: ${mobile}`);
  await inScope(t, pariwarId, async (s) => {
    await s.client.query(
      `INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`,
      [memberId, pariwarId, await encryption.encryptMobile(normalized, t.deps.encryption), await encryption.mobileBlindIndex(mobile, t.deps.encryption)],
    );
  });
  return mobile;
}

describe.skipIf(!ENABLED || !hasDatabase)(`Story 11b.8 — the Real Data Test world, posture (${POSTURE})`, () => {
  it(
    'builds the world, writes the manifest, LISTENS for the browser run, and closes on the done-file',
    async () => {
      // ⭐ A THROWAWAY database only (AC12: the publication clause row and the memorial switch exist nowhere else). `hasDatabase` is
      // just "`DATABASE_URL` is set", so the host is checked here: a remote database is refused. ⚠ Honest limit — this cannot tell a
      // loopback DEV database (`:5432`) from a throwaway one; the refusal names the port so the person reading it can.
      const dbUrl = new URL(process.env['DATABASE_URL'] ?? '');
      if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(dbUrl.hostname)) {
        throw new Error(`the Real Data world seeds only a throwaway LOOPBACK database; DATABASE_URL points at host "${dbUrl.hostname}" port "${dbUrl.port}"`);
      }
      const startedAt = Date.now();
      mkdirSync(EVIDENCE_DIR, { recursive: true });
      for (const stale of [MANIFEST, DONE_FILE, API_CLOSE]) rmSync(stale, { force: true });

      // ⭐ The boot. Posture (i): the switch OFF, ASSERTED (`memorial-gates.spec.ts`'s check); posture (ii): ON.
      const env: NodeJS.ProcessEnv = { ...RATE_ENV, MEMORIAL_AUTHORSHIP_ENABLED: POSTURE === 'ii' ? '1' : '0' };
      const h = await createReviewHarness({ env });
      const t = h.t;
      let control: Server | null = null; // Task 7 — the OTP read-out (only with REAL_DATA_PORT)
      try {
        expect(t.deps.config.memorialAuthorshipEnabled).toBe(POSTURE === 'ii');
        const kmsAuditHookPresent = (t.deps.encryption.kms as { auditHook?: unknown }).auditHook !== undefined;
        expect(kmsAuditHookPresent).toBe(false);

        const dbNow = new Date(((await t.pool.query<{ now: Date }>('SELECT now() AS now')).rows[0]!).now);
        const dbVersion = (await t.pool.query<{ v: string }>('SHOW server_version')).rows[0]?.v ?? null;
        expect(LONG_CONTRIBUTOR_NAME.length).toBe(200);
        expect(LONG_NOMINEE_NAME.length).toBe(200);
        for (const n of [LONG_CONTRIBUTOR_NAME, LONG_NOMINEE_NAME, ...Object.values(S)]) assertName(n);

        const pariwarId = randomUUID();
        const gen = new NameGen(rng(POSTURE === 'ii' ? 0x11b8002 : 0x11b8001));
        const authorised = POSTURE === 'ii';

        // ── 1. The drives (326): 40 past cycles × 8 pools + one current cycle of 6 live pools ───────────────────────────
        const PAST_CYCLES = 40;
        const POOLS_PER_CYCLE = 8;
        const SETTLED_CYCLES = 15; // the oldest 15 cycles ⇒ 120 Verified drives
        const LIVE_POOLS = 6;
        const monthSeq = new Map<string, number>();
        const nextCanonical = (committedAt: Date): string => {
          const m = istMonth(committedAt);
          const n = (monthSeq.get(m) ?? 0) + 1;
          monthSeq.set(m, n);
          return `P-${m}-${String(n).padStart(3, '0')}`;
        };

        interface Planned { spec: SeedDriveSpec; cycle: number; cycleId: string; committedAt: Date; status: WorldDrive['status'] }
        const planned: Planned[] = [];
        const cycleIds: string[] = [];
        const cycleCommittedAt: Date[] = [];
        for (let c = 0; c < PAST_CYCLES; c += 1) {
          const cycleId = randomUUID();
          const committedAt = new Date(dbNow.getTime() - (6 + (PAST_CYCLES - 1 - c) * 6) * DAY);
          cycleIds.push(cycleId);
          cycleCommittedAt.push(committedAt);
          for (let j = 0; j < POOLS_PER_CYCLE; j += 1) {
            const status: WorldDrive['status'] = c < SETTLED_CYCLES ? 'settled' : 'closed';
            planned.push({
              cycle: c,
              cycleId,
              committedAt,
              status,
              spec: {
                legalName: gen.next(),
                district: gen.district(),
                poolState: status,
                authorised,
                canonicalIdentifier: nextCanonical(committedAt),
                publicToken: poolDomain.mintPoolPublicToken(),
                nomineeName: gen.next(),
                closedAt: new Date(committedAt.getTime() + 3 * DAY + j * 41 * 60_000),
                cycleId,
                poolIndex: j,
              },
            });
          }
        }
        const currentCycleId = randomUUID();
        const currentCommittedAt = new Date(dbNow.getTime() - 2 * DAY);
        cycleIds.push(currentCycleId);
        cycleCommittedAt.push(currentCommittedAt);
        for (let j = 0; j < LIVE_POOLS; j += 1) {
          planned.push({
            cycle: PAST_CYCLES,
            cycleId: currentCycleId,
            committedAt: currentCommittedAt,
            status: 'live',
            spec: {
              legalName: j === 0 ? S.liveDeceased : gen.next(),
              district: j === 0 ? 'Bhagalpur' : gen.district(),
              poolState: 'live',
              authorised,
              canonicalIdentifier: nextCanonical(currentCommittedAt),
              publicToken: poolDomain.mintPoolPublicToken(),
              nomineeName: j === 0 ? LONG_NOMINEE_NAME : gen.next(),
              cycleId: currentCycleId,
              poolIndex: j,
            },
          });
        }
        // ⭐ The scenario drives (DL6) — placed on chosen pools of chosen cycles.
        const at = (cycle: number, index: number): Planned => planned.find((p) => p.cycle === cycle && p.spec.poolIndex === index)!;
        Object.assign(at(30, 1).spec, { legalName: S.s1Deceased, district: 'Patna', nomineeName: S.s1NomineeA });
        Object.assign(at(12, 3).spec, { legalName: S.s1Deceased, district: 'Gaya', nomineeName: S.s1NomineeB });
        Object.assign(at(25, 0).spec, { legalName: S.s2Deceased, district: 'Muzaffarpur', nomineeName: S.s2Nominee });
        Object.assign(at(33, 4).spec, { legalName: S.s2Deceased, district: 'Muzaffarpur', nomineeName: S.s2Nominee });
        Object.assign(at(20, 2).spec, { legalName: S.s3Deceased, district: 'Darbhanga', nomineeName: S.s3Nominee });
        for (const p of planned) {
          assertName(p.spec.legalName);
          assertName(p.spec.nomineeName!);
        }

        const seeded: { poolId: string; memberId: string; claimCaseId: string }[] = [];
        for (let i = 0; i < planned.length; i += 40) {
          const slice = planned.slice(i, i + 40);
          const r = await seedDrives(t, slice.map((p) => p.spec), { pariwarId });
          slice.forEach((_, k) => seeded.push({ poolId: r.poolIds[k]!, memberId: r.memberIds[k]!, claimCaseId: r.claimCaseIds[k]! }));
        }

        // The freeze commits (raw — stated) and the current cycle's LIVE alert with its freeze committed.
        await inScope(t, pariwarId, async (s) => {
          for (let c = 0; c < cycleIds.length; c += 1) {
            const claimIds = planned.map((p, k) => (p.cycle === c ? seeded[k]!.claimCaseId : null)).filter((x): x is string => x !== null);
            await s.client.query(
              `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, committed_at)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [cycleIds[c], pariwarId, randomUUID(), 'Seeded Trustee', claimIds, cycleCommittedAt[c]!.toISOString()],
            );
          }
          await s.client.query("SET LOCAL app.alert_state_writer = 'on'");
          await s.tx.insert(schema.alerts).values({
            alertId: alertDomain.deriveAlertId(currentCycleId),
            cycleId: ids.cycleFreezeCommitId(currentCycleId),
            pariwarId: ids.pariwarId(pariwarId),
            poolCount: LIVE_POOLS,
            currentState: 'live',
            stateEventVersion: 3,
            createdByActor: randomUUID(),
          });
          await s.client.query("SET LOCAL app.alert_state_writer = 'off'");
        });

        // ── 2. People: the main live drive's 330 contributors + 45 not-yet + the emulator member; 5 × 60 for the other live
        //       drives. Every past drive's roster and confirmations are drawn from these (disjoint within a cycle). ────────
        const LIVE_CONTRIBUTORS = 330;
        const UNNAMED_AT = new Set([16, 87, 148, 202, 259, 310]);
        const DUP_SEAM = [49, 50]; // page 1's last row and page 2's first row at the default 50
        const DUP_SAME_PAGE = [60, 75];
        const LONG_AT = 120;
        const contributorNames: (string | null)[] = [];
        for (let i = 0; i < LIVE_CONTRIBUTORS; i += 1) {
          if (UNNAMED_AT.has(i)) contributorNames.push(null);
          else if (DUP_SEAM.includes(i)) contributorNames.push(S.s4Seam);
          else if (DUP_SAME_PAGE.includes(i)) contributorNames.push(S.s4SamePage);
          else if (i === LONG_AT) contributorNames.push(LONG_CONTRIBUTOR_NAME);
          else contributorNames.push(gen.next());
        }
        const contributors = contributorNames.map((name) => ({ memberId: randomUUID(), name }));
        const notYet = Array.from({ length: 45 }, () => ({ memberId: randomUUID(), name: gen.next() }));
        const others = Array.from({ length: 5 * 60 }, () => ({ memberId: randomUUID(), name: gen.next() }));
        await seedPeople(t, pariwarId, [...contributors, ...notYet, ...others]);

        // The emulator member — ACTIVE through the REAL event chain (`getMemberStateAt` replays `events_log`), a KYC name,
        // a mobile identity, and a seat in the main live drive's roster.
        const emulatorMemberId = randomUUID();
        await inScope(t, pariwarId, async (s) => {
          const project = (eventType: string, payload: Record<string, unknown>) =>
            memberDomain.projectMemberState(s.client, {
              memberId: ids.memberId(emulatorMemberId),
              pariwarId: ids.pariwarId(pariwarId),
              eventType: eventType as Parameters<typeof memberDomain.projectMemberState>[1]['eventType'],
              actorId: emulatorMemberId,
              payload,
            });
          const a = (from: string | null, to: string, trigger: string, actor: 'member' | 'system') => ({ from_state: from, to_state: to, trigger, actor });
          await project('member.signup_initiated', a(null, 'pending-kyc', 'signup', 'member'));
          await project('member.kyc_completed', a('pending-kyc', 'pending-fee', 'kyc', 'member'));
          await project('member.vyawastha_shulk_paid', { ...a('pending-fee', 'lock-in', 'fee_paid', 'member'), utr: 'UTR11B8000001', amount_inr: 110 });
          await project('member.lock_in_expired', { ...a('lock-in', 'active', 'lock_in_expired', 'system'), kyc_verified: true });
          await s.tx.insert(schema.memberKycProfiles).values({
            memberId: ids.memberId(emulatorMemberId),
            pariwarId: ids.pariwarId(pariwarId),
            nameCiphertext: await encryption.encryptKycField(S.emulatorMember, pariwarId, t.deps.encryption),
            dobCiphertext: await encryption.encryptKycField('1984-02-11', pariwarId, t.deps.encryption),
            verificationStrength: 'aadhaar_kyc',
            source: 'digilocker',
          });
        });
        const emulatorMobile = await giveMobile(t, pariwarId, emulatorMemberId);

        // ── 3. Rosters + confirmations ───────────────────────────────────────────────────────────────────────────────
        const world: WorldDrive[] = planned.map((p, k) => ({
          poolId: seeded[k]!.poolId,
          publicToken: p.spec.publicToken!,
          status: p.status,
          closedAt: p.spec.closedAt ?? null,
          district: p.spec.district!,
          poolIndex: p.spec.poolIndex!,
          letterCode: poolDomain.poolLetterCode(p.spec.poolIndex!),
          canonicalIdentifier: p.spec.canonicalIdentifier!,
          deceasedName: p.spec.legalName,
          nomineeName: p.spec.nomineeName!,
          confirmedCount: 0,
          assignedCount: 0,
          cycle: p.cycle,
        }));
        const mainLive = world.find((d) => d.cycle === PAST_CYCLES && d.poolIndex === 0)!;
        const mainRoster = [...contributors.map((c) => c.memberId), ...notYet.map((c) => c.memberId), emulatorMemberId];
        await seedAssignments(t, pariwarId, mainLive.poolId, currentCycleId, mainRoster, currentCommittedAt);
        await seedConfirmations(t, pariwarId, mainLive.poolId, contributors.map((c) => c.memberId), currentCommittedAt);
        mainLive.assignedCount = mainRoster.length;
        mainLive.confirmedCount = contributors.length;
        for (let j = 1; j < LIVE_POOLS; j += 1) {
          const d = world.find((w) => w.cycle === PAST_CYCLES && w.poolIndex === j)!;
          const roster = others.slice((j - 1) * 60, j * 60).map((o) => o.memberId);
          const confirmed = roster.slice(0, gen.int(30, 55));
          await seedAssignments(t, pariwarId, d.poolId, currentCycleId, roster, currentCommittedAt);
          await seedConfirmations(t, pariwarId, d.poolId, confirmed, currentCommittedAt);
          d.assignedCount = roster.length;
          d.confirmedCount = confirmed.length;
        }
        const everyone = [...contributors, ...notYet, ...others].map((p) => p.memberId);
        for (let c = 0; c < PAST_CYCLES; c += 1) {
          const shuffled = gen.shuffle(everyone);
          const drives = world.filter((w) => w.cycle === c);
          for (const [j, d] of drives.entries()) {
            const roster = shuffled.slice(j * 80, j * 80 + gen.int(60, 80));
            const confirmed = roster.slice(0, Math.floor(roster.length * (0.6 + gen.int(0, 40) / 100)));
            await seedAssignments(t, pariwarId, d.poolId, cycleIds[c]!, roster, cycleCommittedAt[c]!);
            await seedConfirmations(t, pariwarId, d.poolId, confirmed, cycleCommittedAt[c]!);
            d.assignedCount = roster.length;
            d.confirmedCount = confirmed.length;
          }
        }

        // ── 4. Posture (ii): the memorial world (real Send + real review + real take-down) ─────────────────────────────
        const memorials: { world: MemorialWorld; deceasedName: string; outcome: 'approved' | 'taken_down'; mobile: string }[] = [];
        if (POSTURE === 'ii') {
          const KINSHIP = [
            { relation: 'wife', name: 'सुनयना देवी', inPhoto: true },
            { relation: 'son', name: 'अमरेन्द्र कुमार' },
            { relation: 'son', name: 'धीरेन्द्र कुमार' },
            { relation: 'daughter', name: 'प्रियंवदा कुमारी' },
          ];
          const BODY = 'माँ हमेशा सबकी मदद करती थीं। गाँव के बच्चों को पढ़ाना उन्हें सबसे प्रिय था।\n\nहम उन्हें रोज़ याद करते हैं।';
          for (const [k, spec] of [
            { name: S.memorialApproved, outcome: 'approved' as const, district: 'Nalanda', daysAgo: 20 },
            { name: S.memorialTakenDown, outcome: 'taken_down' as const, district: 'Saran', daysAgo: 52 },
          ].entries()) {
            const w = await seedMemorialWorld(t, { intoPariwar: pariwarId, poolState: 'closed', legalName: spec.name });
            const closedAt = new Date(dbNow.getTime() - spec.daysAgo * DAY + k * 60_000);
            const nominee = gen.next();
            // ⚠ RAW (stated): `seedMemorialWorld` writes ⛔ no close event, posting, bank row or acceptance — added here so the
            // memorial drives read like the rest of the world (a closed pool with no close event sorts as an anomaly).
            await inScope(t, pariwarId, async (s) => {
              await s.client.query(
                `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
                 VALUES ($1, 'pool.closed', '{}'::jsonb, 1, $2, $3)`,
                [w.poolId, pariwarId, closedAt.toISOString()],
              );
              await s.client.query(
                `INSERT INTO member_postings (posting_id, member_id, pariwar_id, district, is_retirement, created_at)
                 VALUES ($1, $2, $3, $4, false, $5::timestamptz - interval '10 days')`,
                [randomUUID(), w.memberId, pariwarId, spec.district, closedAt.toISOString()],
              );
              await s.client.query(
                `INSERT INTO claim_nominee_bank_accounts
                   (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext,
                    account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
                 VALUES ($1, $2, 1, $3, $4, $5, 'Test Bank', 'Test Branch')`,
                [w.claimCaseId, pariwarId, await encryptNomineeBankField(nominee, pariwarId, t.deps.encryption), 'ct-acct-1', 'ct-ifsc-1'],
              );
              const tc = await s.client.query<{ tc_version_id: string }>(
                `SELECT pc.tc_version_id FROM terms_and_conditions_pinned_clauses pc
                   JOIN clause_versions cv ON cv.clause_version_id = pc.clause_version_id
                  WHERE pc.pariwar_id = $1 AND cv.clause_id = $2 LIMIT 1`,
                [pariwarId, poolDomain.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID],
              );
              await s.client.query(
                `INSERT INTO consent_records (pariwar_id, subject_id, consent_type, consent_artifact_ref,
                                              granted_via_actor, consent_payload, granted_at, revoked_at)
                 VALUES ($1, $2, 'tc_acceptance', $3, 'member_self', '{}'::jsonb, now() - interval '1 day', NULL)`,
                [pariwarId, w.memberId, tc.rows[0]!.tc_version_id],
              );
            });
            await handover(t, w);
            const parts: Part[] = [
              ...sendFields({ body: BODY, altText: 'घर के आँगन में परिवार के साथ' }),
              { kind: 'file', name: 'photo', filename: 'm.jpg', contentType: 'image/jpeg', bytes: jpegWithGps() },
              { kind: 'field', name: 'kinship', value: JSON.stringify(KINSHIP) },
            ];
            const sent = await send(t, w, parts);
            expect(sent.status, JSON.stringify(sent.body)).toBe(201);
            const submissionId = sent.body['submissionId'] as string;
            const panel = await h.staff(pariwarId, 'trustee_panel', 'Seeded Panel Member');
            const decided = await panel.inject({ method: 'POST', url: `/api/v1/p/${pariwarId}/memorial-reviews/${submissionId}/decision`, payload: { action: 'approved' } });
            expect(decided.statusCode, decided.body).toBe(200);
            if (spec.outcome === 'taken_down') {
              const operator = randomUUID();
              await inScope(t, pariwarId, async (s) => {
                const req = await memorial.recordMemorialTakedownRequest(s.tx, {
                  pariwarId: ids.pariwarId(pariwarId),
                  poolId: ids.poolId(w.poolId),
                  shownSubmissionId: submissionId,
                  firstContactAt: new Date(Date.now() - 3600_000),
                  actorId: ids.userId(operator),
                  actorDisplay: 'Seeded Helpline Operator',
                });
                if (!req.ok) throw new Error(`take-down record: ${req.refusal}`);
                const out = await memorial.decideMemorialTakedown(s.tx, {
                  pariwarId: ids.pariwarId(pariwarId),
                  requestId: req.request.requestId,
                  outcome: 'taken_down',
                  actorId: ids.userId(operator),
                  actorDisplay: 'Seeded Helpline Operator',
                });
                if (!out.ok) throw new Error(`take-down decide: ${out.refusal}`);
              });
            }
            const token = (await t.pool.query<{ public_token: string }>('SELECT public_token FROM pools WHERE pool_id = $1', [w.poolId])).rows[0]!.public_token;
            world.push({
              poolId: w.poolId,
              publicToken: token,
              status: 'closed',
              closedAt,
              district: spec.district,
              poolIndex: 0,
              letterCode: 'A',
              canonicalIdentifier: (await t.pool.query<{ c: string }>('SELECT pool_canonical_identifier AS c FROM pools WHERE pool_id = $1', [w.poolId])).rows[0]!.c,
              deceasedName: spec.name,
              nomineeName: nominee,
              confirmedCount: 0,
              assignedCount: 0,
              cycle: -1,
            });
            memorials.push({ world: w, deceasedName: spec.name, outcome: spec.outcome, mobile: await giveMobile(t, pariwarId, w.memberId) });
          }
        }

        // ── 5. The clause row: present in (ii) ONLY — asserted, ⛔ assumed ──────────────────────────────────────────────
        const clauseRows = Number(
          (await t.pool.query<{ n: string }>(
            'SELECT count(*)::text AS n FROM clause_versions WHERE pariwar_id = $1 AND clause_id = $2',
            [pariwarId, poolDomain.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID],
          )).rows[0]!.n,
        );
        expect(clauseRows).toBe(POSTURE === 'ii' ? 1 : 0);

        // ── 6. The oracle: expected sequences ─────────────────────────────────────────────────────────────────────────
        const ordered = [...world].sort(sahyogOrder);
        const s1 = [at(30, 1), at(12, 3)].map((p) => world[planned.indexOf(p)]!);
        const s2 = [at(25, 0), at(33, 4)].map((p) => world[planned.indexOf(p)]!);
        const s3 = world[planned.indexOf(at(20, 2))]!;
        const windowFrom = istDay(world.find((d) => d.cycle === 20 && d.poolIndex === 0)!.closedAt!);
        const windowTo = istDay(world.find((d) => d.cycle === 27 && d.poolIndex === 7)!.closedAt!);
        const filterQueries: { key: string; query: Record<string, string> }[] = [
          { key: 'district=Patna', query: { district: 'Patna' } },
          { key: `closedFrom=${windowFrom}&closedTo=${windowTo}`, query: { closedFrom: windowFrom, closedTo: windowTo } },
          { key: 'poolCode=C', query: { poolCode: 'C' } },
          { key: `poolCode=${s2[1]!.canonicalIdentifier}`, query: { poolCode: s2[1]!.canonicalIdentifier } },
        ];
        const filters: FilterCase[] = filterQueries.map((f) => ({ ...f, tokens: ordered.filter((d) => matches(d, f.query)).map((d) => d.publicToken) }));

        // ── 7. Self-check the oracle against the API ITSELF (in-process) — recorded, ⛔ thrown: a disagreement is data ─────
        const apiCheck: { list: string; match: boolean; firstDiffAt: number | null }[] = [];
        const walk = async (query: Record<string, string>, limit: number): Promise<string[]> => {
          const out: string[] = [];
          for (let page = 1; page <= 200; page += 1) {
            const qs = new URLSearchParams({ ...query, page: String(page), limit: String(limit) });
            if (qs.get('closedFrom') !== null) qs.set('closedFrom', istDayStart(query['closedFrom']!).toISOString());
            if (qs.get('closedTo') !== null) qs.set('closedTo', istDayEnd(query['closedTo']!).toISOString());
            const r = await t.app.inject({ method: 'GET', url: `/api/v1/p/${pariwarId}/public-pages/sahyog-drive?${qs.toString()}` });
            expect(r.statusCode, r.body).toBe(200);
            const body = r.json() as { items: { publicToken: string }[]; total: number };
            out.push(...body.items.map((i) => i.publicToken));
            if (page * limit >= body.total) break;
          }
          return out;
        };
        const diffAt = (a: readonly unknown[], b: readonly unknown[]): number | null => {
          for (let i = 0; i < Math.max(a.length, b.length); i += 1) if (a[i] !== b[i]) return i;
          return null;
        };
        {
          const got = await walk({}, 25);
          const exp = ordered.map((d) => d.publicToken);
          apiCheck.push({ list: '/sahyog', match: diffAt(got, exp) === null, firstDiffAt: diffAt(got, exp) });
          for (const f of filters) {
            const g = await walk(f.query, 25);
            apiCheck.push({ list: `/sahyog?${f.key}`, match: diffAt(g, f.tokens) === null, firstDiffAt: diffAt(g, f.tokens) });
          }
          const names: (string | null)[] = [];
          for (let page = 1; page <= 20; page += 1) {
            const r = await t.app.inject({ method: 'GET', url: `/api/v1/p/${pariwarId}/public-pages/sahyog-vivran/${mainLive.publicToken}?page=${String(page)}` });
            expect(r.statusCode, r.body).toBe(200);
            const body = r.json() as { items: { name: string | null }[]; total: number; limit: number };
            names.push(...body.items.map((i) => i.name));
            if (page * body.limit >= body.total) break;
          }
          apiCheck.push({ list: `/sahyog-vivran/${mainLive.publicToken}`, match: diffAt(names, contributorNames) === null, firstDiffAt: diffAt(names, contributorNames) });
        }
        __resetDirectoryAbuseCounters();

        // ── 8. Listen, write the manifest, wait for the harness ───────────────────────────────────────────────────────
        await t.app.listen({ port: FIXED_PORT, host: '127.0.0.1' });
        const port = (t.app.server.address() as AddressInfo).port;
        control =
          FIXED_PORT === 0
            ? null
            : createServer((req, res) => {
                const code = req.url === '/otp' ? (t.stepUpDelivery.last?.code ?? null) : null;
                res.writeHead(code === null ? 404 : 200, { 'content-type': 'text/plain' });
                res.end(code ?? '');
              }).listen(FIXED_PORT + 1, '127.0.0.1');
        const seededMs = Date.now() - startedAt;
        const tokenRow = (d: WorldDrive) => ({
          token: d.publicToken,
          status: d.status,
          district: d.district,
          closedAt: d.closedAt?.toISOString() ?? null,
          closedDayIst: d.closedAt === null ? null : istDay(d.closedAt),
          letterCode: d.letterCode,
          canonicalIdentifier: d.canonicalIdentifier,
          deceasedName: d.deceasedName,
          nomineeName: d.nomineeName,
        });
        const manifest = {
          story: '11b.8',
          kind: 'real-data-test-world',
          posture: POSTURE,
          runId: randomUUID(),
          writtenAt: new Date().toISOString(),
          dbNow: dbNow.toISOString(),
          dbVersion,
          pariwarId,
          apiOrigin: `http://127.0.0.1:${String(port)}`,
          seedDurationMs: seededMs,
          boot: {
            depsBuilder: 'buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)',
            nodeEnv: 'test',
            kms: 'in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)',
            kmsAuditHookPresent,
            auditSink: 'CapturingAuditSink (in memory)',
            memorialAuthorshipEnabled: t.deps.config.memorialAuthorshipEnabled,
            publicationClauseRows: clauseRows,
            rateCeilings: {
              globalRateMax: t.deps.config.globalRateMax,
              readRateMax: t.deps.config.readRateMax,
              searchRateMax: t.deps.config.searchRateMax,
              writeRateMax: t.deps.config.writeRateMax,
              loginRateMax: t.deps.config.loginRateMax,
              stepUpRateMax: t.deps.config.stepUpRateMax,
            },
          },
          counts: {
            drives: world.length,
            live: world.filter((d) => d.status === 'live').length,
            closed: world.filter((d) => d.status === 'closed').length,
            verified: world.filter((d) => d.status === 'settled').length,
            pastCycles: PAST_CYCLES,
            poolsPerPastCycle: POOLS_PER_CYCLE,
            liveContributors: LIVE_CONTRIBUTORS,
            liveContributorsUnnamed: UNNAMED_AT.size,
            liveRoster: mainRoster.length,
            namedMembers: contributors.filter((c) => c.name !== null).length + notYet.length + others.length + 1,
            confirmationEvents: world.reduce((n, d) => n + d.confirmedCount, 0),
            rosterRows: world.reduce((n, d) => n + d.assignedCount, 0),
            memorials: memorials.length,
          },
          notes: [
            'SYNTHETIC data only — names from a fixed Latin-script generator; no real member, contributor or nominee data.',
            "Verified = pool state 'settled', which has NO producer in production (packages/domain/src/pool/public-read.ts); seeded here so the Verified section is populated.",
            'contribution.confirmed events are RAW inserts (the real writers — reconciliation matcher, self-verify — need statements and UTRs), as the existing specs do.',
            'The throttle (harness) covers the browser <-> SSR hop only; SSR -> this API is local and unthrottled; names decrypt on the in-process fake KMS.',
          ],
          rawInserts: [
            'members rows of contributors / roster members (+ member_kyc_profiles via the KYC envelope)',
            'contribution.confirmed events_log rows',
            'member_pool_assignments',
            'cycle_freeze_commits',
            'alerts (the current cycle, live)',
            "seedDrives' members / claims / pools / postings / close events / nominee bank rows / (ii) clause + pin + acceptances",
            '(ii) the memorial pools: close event, posting, nominee bank row, acceptance',
          ],
          realWriters: [
            'projectMemberState (the emulator member: signup -> kyc -> fee -> lock-in expired => active)',
            'encryptKycField / encryptMobile / mobileBlindIndex',
            "encryptNomineeBankField (the nominee's name, the class the real bank-details writer uses)",
            '(ii) POST /api/v1/member/nominees, handover OTP, multipart Send (photo + kinship), POST memorial-reviews decision (trustee_panel), recordMemorialTakedownRequest + decideMemorialTakedown',
          ],
          apiCrossCheck: apiCheck,
          expected: {
            sahyog: { pageSize: 25, tokens: ordered.map((d) => d.publicToken) },
            sections: Object.fromEntries(world.map((d) => [d.publicToken, d.status === 'settled' ? 'verified' : d.status])),
            filters,
            vivran: { token: mainLive.publicToken, pageSize: 50, contributors: contributorNames },
          },
          drives: ordered.map(tokenRow),
          scenarios: {
            s1: { deceasedName: S.s1Deceased, drives: s1.map(tokenRow), separatingFilter: 'district' },
            s2: { deceasedName: S.s2Deceased, district: 'Muzaffarpur', drives: s2.map(tokenRow), separatingFilter: 'poolCode (canonical identifier) or closedFrom/closedTo' },
            s3: { drive: tokenRow(s3), findBy: { district: s3.district, closedFrom: istDay(s3.closedAt!), closedTo: istDay(s3.closedAt!) } },
            s4: { token: mainLive.publicToken, duplicates: [{ name: S.s4Seam, positions: DUP_SEAM }, { name: S.s4SamePage, positions: DUP_SAME_PAGE }] },
            s5: { drive: tokenRow(s1[0]!), listQuery: { district: 'Patna', lang: 'hi' } },
            s6: {
              live: mainLive.publicToken,
              closed: world.find((d) => d.status === 'closed' && d.cycle === 35)!.publicToken,
              verified: world.find((d) => d.status === 'settled' && d.cycle === 5)!.publicToken,
            },
            longNames: { contributorAt: LONG_AT, contributor: LONG_CONTRIBUTOR_NAME, nomineeOnLiveDrive: LONG_NOMINEE_NAME },
          },
          deviceMembers: {
            emulator: { memberId: emulatorMemberId, name: S.emulatorMember, mobile: emulatorMobile, liveDriveToken: mainLive.publicToken },
            memorial: memorials.map((m) => ({ memberId: m.world.memberId, name: m.deceasedName, outcome: m.outcome, mobile: m.mobile, token: world.find((d) => d.poolId === m.world.poolId)!.publicToken })),
          },
          doneFile: DONE_FILE,
        };
        writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
        console.info(`[real-data] posture (${POSTURE}) seeded in ${String(Math.round(seededMs / 1000))}s; API at ${manifest.apiOrigin}; manifest ${MANIFEST}; waiting for ${DONE_FILE}`);

        const auditBefore = t.auditSink.events.length;
        const deadline = Date.now() + WAIT_MS;
        while (!existsSync(DONE_FILE)) {
          if (Date.now() > deadline) throw new Error(`[real-data] the harness never wrote ${DONE_FILE}`);
          await new Promise((r) => setTimeout(r, 2000));
        }

        // ── 9. What the run cost the API (the abuse counters fire on the walks — DL5: record them) ──────────────────────
        const tally: Record<string, number> = {};
        for (const e of t.auditSink.events.slice(auditBefore)) {
          const k = `${e.type} ${String((e as { resourceLocator?: string }).resourceLocator ?? '').split(':').slice(0, 2).join(':')}`;
          tally[k] = (tally[k] ?? 0) + 1;
        }
        writeFileSync(
          API_CLOSE,
          JSON.stringify({ posture: POSTURE, runId: manifest.runId, closedAt: new Date().toISOString(), auditEventsDuringRun: tally, listenedMs: Date.now() - startedAt - seededMs }, null, 2) + '\n',
          'utf-8',
        );
      } finally {
        control?.close();
        await h.close();
      }
    },
    5 * 60 * 60 * 1000,
  );
});
