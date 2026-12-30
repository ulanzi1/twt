// Seeded-role-bundle unit tests — Story 1.8 (AC-3, Task 7.1c + 7.1d).
//
// (c) referential integrity — every role's permission keys ∈ PERMISSION_CATALOG.
// (d) seed idempotency — seedRoles() re-applied is deterministic / a no-op.

import { describe, expect, it } from 'vitest';

import {
  DEPRECATED_KEY_SUCCESSOR,
  PERMISSION_CATALOG,
  SEED_PERMISSION_KEYS,
  isCatalogKey,
  isDeprecatedKey,
} from '../../src/rbac/permissions.js';
import {
  bundleForRole,
  defaultRoleBundles,
  seedRoles,
  type SeededRole,
} from '../../src/rbac/roles.js';
import { hasPermission } from '../../src/rbac/check.js';
import { SCOPE_DIMENSIONS, type GeoTreeResolver } from '../../src/rbac/scope.js';

const SEEDED_ROLES: SeededRole[] = [
  'super_admin',
  'pariwar_admin',
  'state_trustee',
  'district_admin',
  'block_admin',
  'finance_officer',
  'it_cell',
  'media_comms',
  'field_worker',
  'verifier',
  'auditor',
  'helpline_operator',
  // Story 10.18 — the 13th seeded role. Renamed from TWELVE_ROLES to SEEDED_ROLES so the
  // next role addition does not have to rename it again.
  'trustee_panel',
];

/**
 * Does `role`'s seeded bundle carry `key`?
 *
 * ⚠⚠ WHY THIS EXISTS (code review 2026-09-22). The pattern used throughout this file is
 * `(bundleForRole(role)?.permissions as readonly string[]).includes(KEY)`. The `?.` returns
 * `undefined` for an unknown or removed role, the `as` casts that straight past the compiler, and
 * `.includes` then throws **`TypeError: Cannot read properties of undefined`**. ⇒ deleting or
 * renaming a seeded role turns these tests into a stack trace about `undefined` instead of a
 * failure that says which role vanished — the least useful possible report of a real regression.
 * ⭐ This asserts the bundle EXISTS first, by name.
 *
 * ⚠ The sibling tests in this file still carry the raw pattern; converting them is ⛔ not Story
 * 6.18's to do, and this helper is here for whoever does.
 */
function holds(role: SeededRole, key: string): boolean {
  const bundle = bundleForRole(role);
  expect(bundle, `no seeded bundle for role '${role}' — the role was renamed or removed`).toBeDefined();
  return (bundle!.permissions as readonly string[]).includes(key);
}

describe('defaultRoleBundles — the seeded roles (FR-46)', () => {
  it('defines exactly the 13 named roles', () => {
    expect(defaultRoleBundles).toHaveLength(13);
    expect(defaultRoleBundles.map((b) => b.role).sort()).toEqual([...SEEDED_ROLES].sort());
  });

  it('every scopeCeiling is a canonical scope dimension', () => {
    for (const bundle of defaultRoleBundles) {
      expect(SCOPE_DIMENSIONS).toContain(bundle.scopeCeiling);
    }
  });

  it('REFERENTIAL INTEGRITY: every permission key in every bundle ∈ PERMISSION_CATALOG', () => {
    for (const bundle of defaultRoleBundles) {
      for (const key of bundle.permissions) {
        expect(isCatalogKey(key)).toBe(true);
      }
    }
  });

  it('Super Admin is the only global role and carries the FULL catalog', () => {
    const globalRoles = defaultRoleBundles.filter((b) => b.scopeCeiling === 'global');
    expect(globalRoles.map((b) => b.role)).toEqual(['super_admin']);
    expect([...globalRoles[0]!.permissions].sort()).toEqual(
      [...PERMISSION_CATALOG.keys].sort(),
    );
  });

  it('Field Worker scope is self (FR-53 field_worker_self) — proves the enum needs self', () => {
    expect(bundleForRole('field_worker')?.scopeCeiling).toBe('self');
  });

  it('Block Admin exists at block scope — proves the enum needs block', () => {
    expect(bundleForRole('block_admin')?.scopeCeiling).toBe('block');
  });

  it('sparse/empty bundles are allowed (media_comms)', () => {
    // helpline_operator gained member.view_validity at Story 4.6; finance_officer gained
    // reconciliation.review at Story 9.8 (the FR-50 "designated reconciliation reviewer"); field_worker gained its
    // three `self` keys at Story 13.3a (edited ON PURPOSE — `-555` Q3 A); media_comms keeps an empty bundle at v1.
    for (const role of ['media_comms'] as const) {
      expect(bundleForRole(role)?.permissions).toEqual([]);
    }
  });

  it('finance_officer carries the Story 9.8 reconciliation review key at pariwar ceiling (FR-50)', () => {
    const bundle = bundleForRole('finance_officer');
    expect(bundle?.permissions.map((p) => String(p))).toContain('reconciliation.review');
    expect(bundle?.scopeCeiling).toBe('pariwar');
  });

  it('bundleForRole returns undefined for an unknown role (fail-closed at the lookup)', () => {
    expect(bundleForRole('nonexistent_role')).toBeUndefined();
  });

  it('Story 4.6 — member.view_validity is granted to exactly the read-capable FR-46 roles', () => {
    const KEY = 'member.view_validity';
    // The read-capable set (D5): admin surfaces + verifier/auditor/helpline + super_admin (full catalog).
    const readCapable = [
      'super_admin',
      'pariwar_admin',
      'state_trustee',
      'district_admin',
      'block_admin',
      'verifier',
      'auditor',
      'helpline_operator',
    ].sort();
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(readCapable);
    // The non-read roles (finance_officer, it_cell, media_comms, field_worker) do NOT hold it.
    for (const role of ['finance_officer', 'it_cell', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.21 — member.data_rights is granted ONLY to pariwar_admin (+ super_admin auto-derived)', () => {
    const KEY = 'member.data_rights';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // `super_admin` is NEVER written into a grant list — its bundle IS `PERMISSION_CATALOG.keys`, so it
    // auto-derives. Assert what the resolver returns, not what roles.ts spells out.
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // ⛔ helpline_operator FILES a data-rights request (helpdesk.create) but does NOT execute it — the
    // AC3 intake/fulfilment separation. district_admin and state_trustee are rank-order blocked in
    // OPPOSITE directions against this key's `pariwar` dimension (scope.ts §RANK-ORDER), and neither
    // exclusion is an oversight.
    // ⭐ trustee_panel is excluded BY RULING, not merely pending one. Decision `2026-08-14-109`
    // clause 7 (Escalation 10 / consent-sheet Row 7) ruled that **NO DPDPA action inherently requires
    // Trustee Panel authority**, and clause 8 that where Trustee authority applies for some other
    // governance reason, the **Trustee decides and an authorised administrator executes** — authority
    // attaches to the DECISION, never the EXECUTION. `pariwar_admin` is that administrator.
    // ⚠ The exclusion is therefore SETTLED, not provisional. It remains non-structural: trustee_panel
    // sits at a `pariwar` ceiling and COULD satisfy this check — it simply must not hold this key.
    // ⛔ If this assertion fails because trustee_panel was added, that grant CONTRADICTS a ratified
    // ruling. Do not "fix" the test; revert the grant, or supersede `2026-08-14-109` clause 7 first.
    for (const role of ['helpline_operator', 'district_admin', 'state_trustee', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 4.8 code review — validity.invalidate_cache is granted ONLY to pariwar_admin (+ super_admin)', () => {
    const KEY = 'validity.invalidate_cache';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // Every OTHER read-capable role (incl. state_trustee, district_admin, block_admin, verifier,
    // auditor, helpline_operator) may still read validity but may NOT force a tenant-wide invalidation.
    // state_trustee in particular COULD NOT hold it even if granted: its `state` scopeCeiling is
    // structurally narrower than the `pariwar`-dimension check this action requires.
    for (const role of [
      'state_trustee',
      'district_admin',
      'block_admin',
      'verifier',
      'auditor',
      'helpline_operator',
      'trustee_panel',
    ] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.3 — helpdesk.create is granted to helpline_operator + pariwar_admin (+ super_admin); district_admin DEFERRED', () => {
    const KEY = 'helpdesk.create';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // helpline_operator (the SM-1 C3 actor) + pariwar_admin (both `pariwar` ceiling) + super_admin (full catalog).
    expect(holders).toEqual(['helpline_operator', 'pariwar_admin', 'super_admin']);
    // district_admin is DELIBERATELY NOT granted: helpdesk.create is a pariwar-dimension key, and a
    // `district`-ceiling grant can never satisfy a pariwar check (the state_trustee-at-pariwar asymmetry) —
    // seeding it would be an inert/false capability. The check.test.ts scope proof pins WHY it can't work.
    for (const role of ['district_admin', 'state_trustee', 'block_admin', 'verifier', 'auditor', 'finance_officer', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.4 — helpdesk.respond is granted to the default-policy target roles (+ super_admin); district_admin DEFERRED', () => {
    const KEY = 'helpdesk.respond';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The four DEFAULT_ROUTING_POLICY target roles (all `pariwar` ceiling) + super_admin (full catalog).
    expect(holders).toEqual(['finance_officer', 'helpline_operator', 'it_cell', 'pariwar_admin', 'super_admin']);
    // district_admin is DELIBERATELY NOT granted — same pariwar-dimension asymmetry as helpdesk.create
    // (a `district`-ceiling grant can never satisfy a pariwar check). check.test.ts pins WHY.
    for (const role of ['district_admin', 'state_trustee', 'block_admin', 'verifier', 'auditor', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  describe('Story 11b.18 — pariwar.manage_drive_target is refused for every role', () => {
    const REMOVED_KEY = 'pariwar.manage_drive_target';
    const PARIWAR = '11111111-1111-1111-1111-111111111111';

    it('⛔ no seeded bundle names it', () => {
      const holders = defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(REMOVED_KEY))
        .map((b) => b.role);
      expect(holders).toEqual([]);
    });

    it.each(SEEDED_ROLES)('%s: refused at a scope that allows the same grant a key the role holds', (role) => {
      const bundle = bundleForRole(role);
      if (bundle === undefined) throw new Error(`no bundle for ${role}`);
      const dimension = bundle.scopeCeiling;
      const value = dimension === 'global' ? null : dimension === 'pariwar' ? PARIWAR : `node-${dimension}`;
      const grant = { pariwarId: PARIWAR, role, scopeDimension: dimension, scopeValue: value };
      const resource = { dimension, value, pariwarId: PARIWAR };

      // The control: the grant and the scope are good. Without it a mistake in either would also read as "refused".
      const held = bundle.permissions[0];
      if (held === undefined) {
        expect(role, 'the only seeded role that holds no key').toBe('media_comms');
      } else {
        expect(hasPermission([grant], held, resource)).toBe(true);
      }
      expect(hasPermission([grant], REMOVED_KEY, resource)).toBe(false);
    });

    it.each(['super_admin', 'pariwar_admin'] as const)(
      '%s, the two who held it: refused at the Pariwar the old route checked',
      (role) => {
        const grant = {
          pariwarId: PARIWAR,
          role,
          scopeDimension: role === 'super_admin' ? 'global' : 'pariwar',
          scopeValue: role === 'super_admin' ? null : PARIWAR,
        } as const;
        const resource = { dimension: 'pariwar', value: PARIWAR, pariwarId: PARIWAR } as const;
        expect(hasPermission([grant], 'pariwar.manage_custom_fields', resource)).toBe(true); // the control
        expect(hasPermission([grant], REMOVED_KEY, resource)).toBe(false);
      },
    );
  });

  it('Story 6.20 — the four nominee-history keys each have exactly ONE granted role (+ super_admin by construction)', () => {
    // Decision `2026-09-21-241` §2 — count, dimension, holder and reuse-check are committed there.
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    // (1) `-235` Y — the DISTRICT ADMIN decides which declaration versions stand.
    expect(holdersOf('claim.determine_nominee_declaration')).toEqual(['district_admin', 'super_admin']);
    // (2)/(3) `-236` Z — first District Admin, then Pariwar Admin.
    expect(holdersOf('claim.approve_nominee_correction_district')).toEqual(['district_admin', 'super_admin']);
    expect(holdersOf('claim.approve_nominee_correction_pariwar')).toEqual(['pariwar_admin', 'super_admin']);
    // (4) CC2 (`-237` cl.3) — the helpline operator raises on the family's behalf.
    expect(holdersOf('claim.raise_nominee_correction')).toEqual(['helpline_operator', 'super_admin']);
  });

  it('Story 6.22 (`2026-11-01-438` item 5) — the flag is the helpline operator\'s, the finding the District Admin\'s (+ derived super_admin)', () => {
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    // `-238` cl. 3 — "operator flags → District Admin verifies and confirms": two keys, two holders.
    expect(holdersOf('claim.flag_fraud')).toEqual(['helpline_operator', 'super_admin']);
    expect(holdersOf('claim.record_fraud_finding')).toEqual(['district_admin', 'super_admin']);
    // Story 6.22f (`2026-12-25-638` item 1; `-637` Q2) — the close admits the Pariwar Admin too (the domain applies the one ruled case).
    expect(holdersOf('claim.close_fraud_flag')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Story 13.1 (`-441` Q1 A) — the District Admin (own district) and the Pariwar Admin (the fill-in).
    expect(holdersOf('field_worker.register')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Story 13.1a (`2026-11-04-446` AD6; `-443` Q4 A) — the Pariwar Admin approves; both officers read a code and see workers.
    expect(holdersOf('field_worker.approve')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holdersOf('field_worker.read_code')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    expect(holdersOf('field_worker.view')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Story 13.4 (`2026-12-10-576` RP1; both confirmed by the Panel's `-577` Q3 A) — the per-member lines + flags are F3 A's readers
    // (`-522`); the counts also the District Admin's (own district, gated by the route).
    expect(holdersOf('field_worker.read_brought_in')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holdersOf('field_worker.read_brought_in_counts')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Story 13.6 (QE6 A; `-630` Q4 A) — `-454` Q7 A's holders, and ⛔ anyone else (the `field_worker` role above all — QE8 A).
    expect(holdersOf('field_worker.read_signals')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    expect(holdersOf('field_worker.review_signal')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Story 13.6a (`2026-12-29-722` Q1 B, Q2 A) — the people a worker cannot reach: the list, the answer, the number; ⛔ anyone else.
    for (const key of ['field_worker.read_reach_checks', 'field_worker.close_reach_check', 'member.reveal_mobile_for_reach_check']) {
      expect(holdersOf(key), key).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    }
  });

  it('Story 14.1a (PQ4 B, `-595` item 5; `-598` DL2 "D-two", DL11 A) — the Panel records (trustee_panel), two Pariwar Admins carry it out (pariwar_admin); neither holds the other\'s key', () => {
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    expect(holdersOf('disaster.declare')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holdersOf('disaster.record_decision')).toEqual(['super_admin', 'trustee_panel']);
    const bundle = (role: string) => defaultRoleBundles.find((b) => b.role === role)!;
    // ⛔ A carrier records the decision it carries out; ⛔ a trustee signs a window resting on the Panel's decision (N3).
    expect((bundle('pariwar_admin').permissions as readonly string[]).includes('disaster.record_decision')).toBe(false);
    expect((bundle('trustee_panel').permissions as readonly string[]).includes('disaster.declare')).toBe(false);
    expect(bundle('pariwar_admin').scopeCeiling).toBe('pariwar');
    expect(bundle('trustee_panel').scopeCeiling).toBe('pariwar');
  });

  it('Story 6.22d (`-622` DL3 A; `-240` cl. 5; `-477` Q5 A) — the Pariwar Admin refers, a Trustee Panel member imposes, the Super Admin lifts; the officers view', () => {
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    expect(holdersOf('member.refer_fraud_ban')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holdersOf('member.impose_fraud_ban')).toEqual(['super_admin', 'trustee_panel']);
    // ⛔ role bundle: only the derived super_admin lifts.
    expect(holdersOf('member.lift_fraud_ban')).toEqual(['super_admin']);
    // ⛔ district_admin: a district ceiling never passes a pariwar check.
    expect(holdersOf('member.view_fraud_bans')).toEqual(['pariwar_admin', 'super_admin', 'trustee_panel']);
  });

  it('Story 6.22d (AC2) — the restore and appeal-decide keys are held by exactly super_admin and trustee_panel (the ban\'s back doors, G13)', () => {
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    expect(holdersOf('member.restore_terminated')).toEqual(['super_admin', 'trustee_panel']);
    expect(holdersOf('member.decide_moderation_appeal')).toEqual(['super_admin', 'trustee_panel']);
  });

  it('Story 6.19b (keys (1) and (7)) — claim.record_correction_letter and claim.change_correction_must_act have ONE holder each, district_admin (+ derived super_admin)', () => {
    for (const key of ['claim.record_correction_letter', 'claim.change_correction_must_act']) {
      const holders = defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
      expect(holders).toEqual(['district_admin', 'super_admin']);
    }
  });

  it('Story 6.19c (keys (2)–(6), (8)) — each key\'s exact holders; (4) and (5) are super_admin ONLY; ⛔ never state_trustee', () => {
    const holdersOf = (key: string) =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
    expect(holdersOf('claim.request_correction_closure')).toEqual(['district_admin', 'super_admin']);
    expect(holdersOf('claim.decide_correction_closure')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holdersOf('claim.decide_escalated_closure')).toEqual(['super_admin']);
    expect(holdersOf('claim.review_escalated_closure')).toEqual(['super_admin']);
    expect(holdersOf('claim.confirm_refile')).toEqual(['district_admin', 'helpline_operator', 'super_admin']);
    expect(holdersOf('claim.record_no_correction_needed')).toEqual(['district_admin', 'super_admin']);
    for (const key of [
      'claim.request_correction_closure',
      'claim.decide_correction_closure',
      'claim.decide_escalated_closure',
      'claim.review_escalated_closure',
      'claim.confirm_refile',
      'claim.record_no_correction_needed',
    ]) {
      expect(holds('state_trustee', key)).toBe(false);
    }
  });

  it('Story 6.21a (D13) — claim.review_death_certificate has ONE holder, district_admin (+ derived super_admin); ⛔ never a verifier or state_trustee', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('claim.review_death_certificate'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'super_admin']);
    expect(holds('verifier', 'claim.review_death_certificate')).toBe(false);
    expect(holds('state_trustee', 'claim.review_death_certificate')).toBe(false);
  });

  it('Story 6.39 (DL7) — claim.check_membership has ONE holder, district_admin (+ derived super_admin); ⛔ never a verifier, a pariwar_admin, a helpline_operator or a state_trustee', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('claim.check_membership'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'super_admin']);
    for (const role of ['verifier', 'pariwar_admin', 'helpline_operator', 'state_trustee'] as const) {
      expect(holds(role, 'claim.check_membership'), role).toBe(false);
    }
  });

  it('Story 6.39a (DL8) — claim.record_fee_bank_date has ONE holder, finance_officer at its pariwar ceiling (+ derived super_admin)', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('claim.record_fee_bank_date'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['finance_officer', 'super_admin']);
    expect(defaultRoleBundles.find((b) => b.role === 'finance_officer')!.scopeCeiling).toBe('pariwar');
    for (const role of ['district_admin', 'pariwar_admin', 'verifier', 'helpline_operator', 'state_trustee'] as const) {
      expect(holds(role, 'claim.record_fee_bank_date'), role).toBe(false);
    }
  });

  it('⭐ Story 6.39a (N7) — ⛔ role that holds the membership check, a P1 approval, the final vote or the R9 vote holds the bank-date key, except super_admin — computed from the bundles, ⛔ a hand-typed list', () => {
    const DECIDING = ['claim.check_membership', 'claim.approve', 'cycle.freeze', 'claim.r9_vote'];
    // Each deciding key has a holder (else the pin is vacuous).
    for (const key of DECIDING) {
      expect(defaultRoleBundles.some((b) => b.role !== 'super_admin' && (b.permissions as readonly string[]).includes(key)), key).toBe(true);
    }
    const both = defaultRoleBundles
      .filter((b) => b.role !== 'super_admin')
      .filter((b) => (b.permissions as readonly string[]).includes('claim.record_fee_bank_date'))
      .filter((b) => DECIDING.some((k) => (b.permissions as readonly string[]).includes(k)))
      .map((b) => b.role);
    expect(both).toEqual([]);
  });

  it('⭐ Story 6.39d (DL9) — claim.enter_renewal_reference: district_admin + trustee_panel (+ derived super_admin); ⛔ no ordinary role holds it AND the bank-date key', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('claim.enter_renewal_reference'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'super_admin', 'trustee_panel']);
    const both = defaultRoleBundles.filter(
      (b) =>
        b.role !== 'super_admin' &&
        (b.permissions as readonly string[]).includes('claim.enter_renewal_reference') &&
        (b.permissions as readonly string[]).includes('claim.record_fee_bank_date'),
    );
    expect(both).toEqual([]);
  });

  it('Story 3.13 (DL6) — member.validate_identity: district_admin + pariwar_admin (+ derived super_admin); ⛔ any other role', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('member.validate_identity'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
  });

  it('Story 3.13 (DL6a; `-502` Q3 B) — member.reveal_mobile_for_identity_check: district_admin, pariwar_admin, verifier, helpline_operator (+ derived super_admin); ⛔ field_worker / block_admin (deferred — an inert grant is refused)', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('member.reveal_mobile_for_identity_check'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'helpline_operator', 'pariwar_admin', 'super_admin', 'verifier']);
    for (const role of ['field_worker', 'block_admin'] as const) {
      expect(holds(role, 'member.reveal_mobile_for_identity_check'), role).toBe(false);
    }
  });

  it('Story 6.20 — ⛔ no role but super_admin can both RAISE and APPROVE, or give BOTH approval steps', () => {
    // ⭐ The structural half of D7's "two DIFFERENT people": no ordinary bundle carries both steps, so a
    // single grant can never walk a correction from raise to applied. (The domain writer additionally
    // refuses the same ACTOR on both steps — that is a different property: one human can hold two
    // roles.) ⛔ And the District Admin never raises alone (CC2).
    const RAISE = 'claim.raise_nominee_correction';
    const DA = 'claim.approve_nominee_correction_district';
    const PA = 'claim.approve_nominee_correction_pariwar';
    for (const b of defaultRoleBundles) {
      if (b.role === 'super_admin') continue;
      const p = b.permissions as readonly string[];
      expect(p.includes(DA) && p.includes(PA), `${b.role} holds both approval steps`).toBe(false);
      expect(p.includes(RAISE) && (p.includes(DA) || p.includes(PA)), `${b.role} raises and approves`).toBe(false);
    }
    // ⛔ NOT state_trustee on any of the four (RANK-ORDER BLOCKED on the pariwar keys; the 6.10
    // `claim.verify` disposition on the district keys).
    for (const key of [RAISE, DA, PA, 'claim.determine_nominee_declaration']) {
      expect(holds('state_trustee', key), `state_trustee must not hold ${key}`).toBe(false);
    }
  });

  it('Story 6.18 — claim.view_nominee_name_check is granted to the FOUR seeing roles (+ super_admin)', () => {
    const VIEW_KEY = 'claim.view_nominee_name_check';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(VIEW_KEY))
      .map((b) => b.role)
      .sort();
    // `2026-09-19-226`: cl.1 gives the helpline_operator the DUTY to make sure the names match at
    // filing (⭐ the grant IS the duty — an operator who cannot see the declared nominee beside the
    // account holder name cannot discharge it); cl.3 makes the district_admin the reviewer; cl.4
    // makes the pariwar_admin's approval FINAL; the verifier already reads the console.
    expect(holders).toEqual([
      'district_admin',
      'helpline_operator',
      'pariwar_admin',
      'super_admin',
      'verifier',
    ]);
    // ⛔ NOT state_trustee — the 6.10 `claim.verify` disposition is FOLLOWED, not re-litigated:
    // ADR-0038 made a state grant REACHABLE at a district target and 6.10 still declined it. `-226`
    // cl.5 names DA / PA / Super Admin as the highlight's audience; the State Trustee is not in it.
    for (const role of ['state_trustee', 'block_admin', 'auditor', 'finance_officer', 'it_cell', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(VIEW_KEY)).toBe(false);
    }
  });

  it('Story 6.18 — only district_admin is GRANTED claim.check_nominee_name, and the three SEEING roles are not', () => {
    // ⚠ RE-TITLED 2026-09-22. It read *"is district_admin ONLY"* while asserting
    // `['district_admin', 'super_admin']` — the title contradicted its own assertion. ⭐ Both are
    // right once stated precisely: `district_admin` is the only role GRANTED the key in
    // `roles.ts`; `super_admin`'s bundle IS `PERMISSION_CATALOG.keys`, so it holds every key by
    // CONSTRUCTION and appears here without anyone naming it (the same note the 11b.13 test below
    // already makes). "ONLY" was a claim about the grant, printed as a claim about the holders.
    const CHECK_KEY = 'claim.check_nominee_name';
    const VIEW_KEY = 'claim.view_nominee_name_check';
    const holdersOf = (key: string): string[] =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();

    // ⭐⭐ THE REGRESSION THIS TEST EXISTS TO PREVENT: the READ key quietly carrying the VERDICT.
    // `2026-09-19-226` cl.3 — *"Mismatch is reviewed by District Admin"* — and cl.5 —
    // *"District Admin cannot proceed unless reason for name mismatch is selected."* AC1 made that
    // split STRUCTURAL: two catalog keys, ⛔ not one key plus a role check inside a route handler.
    expect(holdersOf(CHECK_KEY)).toEqual(['district_admin', 'super_admin']);

    // ⭐ The three roles that SEE but must never JUDGE. helpline_operator is the load-bearing one:
    // cl.1's duty is discharged at FILING, and letting the filer also record the Trust's verdict
    // would collapse cl.1 into cl.3 and let them clear their own work. pariwar_admin's cl.4
    // authority is the FINAL APPROVAL, exercised through `cycle.freeze`, ⛔ never a second check.
    for (const role of ['helpline_operator', 'pariwar_admin', 'verifier'] as const) {
      expect(holds(role, VIEW_KEY), `${role} must SEE the check`).toBe(true);
      expect(holds(role, CHECK_KEY), `${role} must NOT be able to record one`).toBe(false);
    }
    for (const role of ['state_trustee', 'block_admin', 'auditor', 'finance_officer', 'it_cell', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect(holds(role, CHECK_KEY), `${role} must NOT hold the check key`).toBe(false);
    }

    // ⭐⭐ THE TWO KEYS ARE GENUINELY DIFFERENT HOLDER SETS, asserted as a set relation rather than
    // claimed in a comment. ⚠ This line used to read `district_admin holds VIEW_KEY` — true, and
    // ⛔ not the property. Two keys granted to the IDENTICAL set would have passed it, which is
    // exactly the collapse AC1 exists to prevent.
    const viewHolders = holdersOf(VIEW_KEY);
    const checkHolders = holdersOf(CHECK_KEY);
    expect(checkHolders.every((r) => viewHolders.includes(r)), 'a checker who cannot see').toBe(true);
    expect(viewHolders.length).toBeGreaterThan(checkHolders.length);
    expect(viewHolders.filter((r) => !checkHolders.includes(r))).toEqual(
      ['helpline_operator', 'pariwar_admin', 'verifier'].sort(),
    );
  });

  it('Story 6.23a (NW17) — approval_warning_reason.manage is super_admin ONLY, derived (⛔ no roles.ts const)', () => {
    const KEY = 'approval_warning_reason.manage';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['super_admin']);
    expect(defaultRoleBundles).toHaveLength(13); // ⛔ no new role
  });

  describe('Story 6.36c (`2026-10-14-330` SW9 A / SW16) — the workplace list and the campaign keys', () => {
    const holdersOfKey = (key: string) =>
      defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();

    it('workplace.manage is super_admin ONLY, derived (⛔ no roles.ts const) — ONLY the Super Admin adds to the list', () => {
      expect(holdersOfKey('workplace.manage')).toEqual(['super_admin']);
    });

    it('workplace.review and known_people.run_campaign are pariwar_admin + derived super_admin', () => {
      expect(holdersOfKey('workplace.review')).toEqual(['pariwar_admin', 'super_admin']);
      expect(holdersOfKey('known_people.run_campaign')).toEqual(['pariwar_admin', 'super_admin']);
    });

    it('⛔ district_admin, state_trustee, block_admin or district_verifier on any of the three', () => {
      for (const key of ['workplace.manage', 'workplace.review', 'known_people.run_campaign']) {
        const holders = holdersOfKey(key);
        for (const role of ['district_admin', 'state_trustee', 'block_admin', 'district_verifier']) {
          expect(holders, `${role} holds ${key}`).not.toContain(role);
        }
      }
      expect(defaultRoleBundles).toHaveLength(13); // ⛔ no new role
    });
  });

  it('Story 5.8b — degraded_mode.switch_bridge_sms is super_admin ONLY (derived), and pariwar_admin does NOT hold it', () => {
    const KEY = 'degraded_mode.switch_bridge_sms';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // `2026-10-28-414` Q1 A: the Panel named the Super Admin — ⛔ the declaring pariwar_admin (who holds
    // pariwar.declare_degraded_mode, roles.test above) switches the Trust-wide text.
    expect(holders).toEqual(['super_admin']);
    expect((bundleForRole('pariwar_admin')?.permissions as readonly string[]).includes(KEY)).toBe(false);
    // A global-scope grant satisfies the global check; a pariwar_admin grant never does.
    const resource = { dimension: 'global', value: null, pariwarId: '00000000-0000-0000-0000-000000000000' } as const;
    const sa = { pariwarId: '11111111-1111-1111-1111-111111111111', role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;
    const pa = { pariwarId: '11111111-1111-1111-1111-111111111111', role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: '11111111-1111-1111-1111-111111111111' } as const;
    expect(hasPermission([sa], KEY, resource)).toBe(true);
    expect(hasPermission([pa], KEY, resource)).toBe(false);
    // Code review 2026-10-28 (second pass), AC12 — CONTAINMENT: the ROLE is not enough. A super_admin grant at `pariwar` scope is
    // narrower than the global target, so it FAILS the global check ([[project_rbac_geo_scope_containment]]).
    const saNarrow = { ...sa, scopeDimension: 'pariwar', scopeValue: sa.pariwarId } as const;
    expect(hasPermission([saNarrow], KEY, resource)).toBe(false);
    expect(hasPermission([saNarrow, pa], KEY, resource)).toBe(false);
  });

  it('Story 11b.13 — pariwar.manage_drive_target_visibility is super_admin ONLY, and pariwar_admin does NOT hold it', () => {
    const VISIBILITY_KEY = 'pariwar.manage_drive_target_visibility';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(VISIBILITY_KEY))
      .map((b) => b.role)
      .sort();
    // `2026-09-04-190` cl.7(c) reserves the reveal to the Trust. ⛔ A `pariwar_admin` must NEVER hold this. (Until Story 11b.18 that
    // role held a second key, for setting the target; the target is calculated now, and that key is gone.)
    expect(holders).toEqual(['super_admin']);
    expect((bundleForRole('pariwar_admin')?.permissions as readonly string[]).includes(VISIBILITY_KEY)).toBe(false);
    // ⭐ AND super_admin holds it WITHOUT a bundle edit — `roles.ts` never names this key. Its
    // bundle IS `PERMISSION_CATALOG.keys`, so a super_admin-only key appears in the catalog and
    // never in a hand-written list (the manage_nominee_bank_masking /
    // manage_public_name_presentation precedent, neither of which appears in roles.ts either).
    expect((bundleForRole('super_admin')?.permissions as readonly string[]).includes(VISIBILITY_KEY)).toBe(true);
    for (const role of ['pariwar_admin', 'district_admin', 'state_trustee', 'block_admin', 'verifier', 'auditor', 'finance_officer', 'it_cell', 'helpline_operator', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(VISIBILITY_KEY)).toBe(false);
    }
  });

  it('Story 10.5 — news.manage is granted ONLY to pariwar_admin (+ super_admin); media_comms + district_admin NOT granted', () => {
    const KEY = 'news.manage';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // PO-confirmed 2026-07-30: pariwar_admin only (+ super_admin, full catalog). media_comms stays dormant.
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // media_comms is NOT granted in v1 (its bundle stays empty); district_admin is DEFERRED (a `district`-
    // ceiling grant can never satisfy the pariwar-dimension check — check.test.ts pins WHY).
    for (const role of ['media_comms', 'district_admin', 'state_trustee', 'block_admin', 'verifier', 'auditor', 'finance_officer', 'it_cell', 'helpline_operator', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.7 — member.export_roster is granted to district_admin + pariwar_admin (+ super_admin); NOT deferred', () => {
    const KEY = 'member.export_roster';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The FIRST truly district-capable read key that is NOT deferred: district_admin holds it at its
    // `district` ceiling (an exact-node self-district match needs no geo-tree), pariwar_admin at pariwar
    // (sees the whole tenant); super_admin auto-derives (full catalog).
    expect(holders).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    // Distinct from member.view_validity — a roster EXPORT is its own read authority; roles that read a
    // single member's validity but should not export a roster do not inherit it.
    for (const role of ['state_trustee', 'block_admin', 'verifier', 'auditor', 'finance_officer', 'it_cell', 'helpline_operator', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.8 — feature_flag.view is granted to pariwar_admin + auditor (+ super_admin); district_admin DEFERRED', () => {
    const KEY = 'feature_flag.view';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // prd.md:892 — "flag inventory is visible to Pariwar Admin role and above". auditor holds it because
    // a flag flip changes production behaviour: an auditor who cannot see which flags are live cannot
    // audit a flag-gated behaviour change.
    expect(holders).toEqual(['auditor', 'pariwar_admin', 'super_admin']);
    // district_admin DEFERRED: the gate is `dimension: 'pariwar'`, and a district-ceiling grant can never
    // satisfy a pariwar-dimension check — granting it would seed an INERT capability (the 10.3/10.4/10.5
    // asymmetry). Contrast 10.7's member.export_roster, which is district-DIMENSION and genuinely capable.
    for (const role of ['district_admin', 'block_admin', 'state_trustee', 'verifier', 'finance_officer', 'it_cell', 'helpline_operator', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.8 — feature_flag.flip is NARROWER than .view: pariwar_admin only (+ super_admin), NOT auditor', () => {
    const KEY = 'feature_flag.flip';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // ⚠ THE ASYMMETRY IS THE PROPERTY (Decision 7). FR-58C makes inventory visibility deliberately
    // BROADER than flip authority — "no secret flags" is transparency, flipping is governance. A single
    // umbrella `feature_flag.manage` key would collapse the two and destroy exactly what FR-58C names.
    // So auditor MUST hold .view and MUST NOT hold .flip; if this ever equalises, the split has been lost.
    expect((bundleForRole('auditor')?.permissions as readonly string[]).includes('feature_flag.view')).toBe(true);
    expect((bundleForRole('auditor')?.permissions as readonly string[]).includes(KEY)).toBe(false);
    for (const role of ['district_admin', 'block_admin', 'state_trustee', 'verifier', 'finance_officer', 'it_cell', 'helpline_operator', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 10.9 — banner.manage is granted ONLY to pariwar_admin (+ super_admin); district_admin DEFERRED', () => {
    const KEY = 'banner.manage';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The same holder set as news.manage: the tenant's content-authoring authority. ONE key — unlike
    // 10.8's flags there is no transparency property forcing the read broader than the write, so there
    // is deliberately no `banner.view` to hold separately.
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // district_admin DEFERRED: the gate is `dimension: 'pariwar'`, and a district-ceiling grant can never
    // satisfy a pariwar-dimension check — granting it would seed an INERT capability (the 10.3/10.4/10.5/
    // 10.8 asymmetry). check.test.ts pins WHY. state_trustee excluded for the mirror-image reason (its
    // 'state' ceiling is BROADER than 'pariwar', and containment is asymmetric in either direction).
    for (const role of ['district_admin', 'block_admin', 'state_trustee', 'verifier', 'auditor', 'finance_officer', 'it_cell', 'helpline_operator', 'media_comms', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 5.3 — pariwar.configure_channels is granted ONLY to pariwar_admin (+ super_admin)', () => {
    const KEY = 'pariwar.configure_channels';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // A PARIWAR-WIDE config action — state_trustee's narrower `state` ceiling cannot satisfy it even if
    // granted (same rationale as validity.invalidate_cache).
    expect((bundleForRole('state_trustee')?.permissions as readonly string[]).includes(KEY)).toBe(false);
  });

  it('Story 5.8 — pariwar.declare_degraded_mode is granted ONLY to pariwar_admin (+ super_admin)', () => {
    const KEY = 'pariwar.declare_degraded_mode';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // The AC's "trustees" resolves to pariwar_admin — state_trustee's `state` ceiling cannot hold a
    // `pariwar`-scoped grant (same rationale as pariwar.configure_channels / validity.invalidate_cache).
    expect((bundleForRole('state_trustee')?.permissions as readonly string[]).includes(KEY)).toBe(false);
  });

  it('Story 6.13 (D-B) — cycle.freeze is granted ONLY to pariwar_admin (+ super_admin), NOT state_trustee', () => {
    const KEY = 'cycle.freeze';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // The story's "State Trustee" actor DEFERS to Epic 3 — a `state`-ceiling grant cannot satisfy a
    // pariwar-dimension check pre-Epic-3 (the 6.7 block_admin / 6.10 state_trustee deferral precedent). v1
    // gates on pariwar_admin acting as Trustee-Lite; NO inert state_trustee grant is seeded.
    expect((bundleForRole('state_trustee')?.permissions as readonly string[]).includes(KEY)).toBe(false);
  });

  it('Story 6.14 (D-B) — claim.r9_vote is granted ONLY to pariwar_admin (+ super_admin), NOT state_trustee', () => {
    const KEY = 'claim.r9_vote';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // Same Trustee-Lite posture as cycle.freeze — direct state_trustee gating DEFERRED to the Epic-3 geo-tree
    // resolver; NO inert state_trustee grant is seeded.
    expect((bundleForRole('state_trustee')?.permissions as readonly string[]).includes(KEY)).toBe(false);
  });

  it('Story 6.3 — claim.file is granted ONLY to helpline_operator (+ super_admin)', () => {
    const KEY = 'claim.file';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['helpline_operator', 'super_admin']);
    // The intake/FILE key is distinct from the verifier/trustee APPROVE key: roles that may
    // APPROVE a claim (pariwar_admin, state_trustee, district_admin) do NOT gain intake-filing in v1.
    for (const role of ['pariwar_admin', 'state_trustee', 'district_admin', 'verifier', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.17 — claim.conduct_ground_inspection is granted to block_admin AND district_admin (+ super_admin)', () => {
    const KEY = 'claim.conduct_ground_inspection';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // ⚠ THIS IS THE v1-DEFERRAL PIN, AND IT MOVES. Do NOT confuse it with the RANK-ORDER pin in
    // check.test.ts, which is byte-frozen and stays green (a BLOCK grant can never satisfy a
    // DISTRICT-dimension check — still true, and Story 6.17 routed around it rather than lifting it).
    //
    // Story 6.7 shipped `district_admin` only and recorded block_admin DEFERRED, on the reasoning
    // that a block-scoped grant cannot satisfy the D6 `dimension: 'district'` gate. That reasoning
    // was correct about the GATE and wrong about the CONCLUSION: the fix was never a resolver, it
    // was a different gate. Story 6.17 made the authorization DIMENSION a property of the ROW —
    // a block-tagged assignment (`claim_ground_inspections.block != null`) is checked at
    // `dimension: 'block'`, which authorizes block_admin by EXACT-NODE match and district_admin by
    // district→block ANCESTRY; a legacy row (`block == null`) is still checked at
    // `dimension: 'district'`. See roles.ts / permissions.ts and Decision `2026-08-13-104`.
    // ⛔ block_admin's scopeCeiling stays 'block' — no district-scoped grant is issued to it.
    expect(holders).toEqual(['block_admin', 'district_admin', 'super_admin']);
    expect((bundleForRole('block_admin')?.permissions as readonly string[]).includes(KEY)).toBe(true);
    // The ceiling is the other half of AC2 — granting the key must not have widened the role's scope.
    expect(bundleForRole('block_admin')?.scopeCeiling).toBe('block');
    // NOT the verifier/trustee/pariwar APPROVE roles, and NOT field_worker (deferred to Epic 12).
    for (const role of ['pariwar_admin', 'state_trustee', 'verifier', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.7 — claim.override_ground_inspection is granted ONLY to pariwar_admin (+ super_admin)', () => {
    const KEY = 'claim.override_ground_inspection';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The D6 supervisor override — a pariwar-ceiling authority above the district inspector.
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    // The district inspector role itself does NOT hold the override (it acts as itself, not over peers).
    for (const role of ['district_admin', 'block_admin', 'state_trustee', 'verifier', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.8 code review — claim.manage_nominee_bank is granted ONLY to helpline_operator (+ super_admin)', () => {
    const KEY = 'claim.manage_nominee_bank';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['helpline_operator', 'super_admin']);
    // Replaces an initial claim.file reuse — pariwar_admin (an APPROVE-capable role) does NOT gain
    // ordinary nominee-bank collection/edit, the same posture as claim.file itself.
    for (const role of ['pariwar_admin', 'state_trustee', 'district_admin', 'verifier', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.8 code review — claim.correct_nominee_bank is granted to helpline_operator AND pariwar_admin (+ super_admin)', () => {
    const KEY = 'claim.correct_nominee_bank';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // helpline_operator: preserves the exact pre-review capability (claim.file previously gated
    // both ordinary collection AND correction). pariwar_admin: the supervisor-escalation grant —
    // the claim.override_ground_inspection rationale — though a pure pariwar_admin still cannot
    // reach the route without ALSO holding claim.manage_nominee_bank (it does not carry that key).
    expect(holders).toEqual(['helpline_operator', 'pariwar_admin', 'super_admin']);
    for (const role of ['state_trustee', 'district_admin', 'verifier', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.9 — claim.manage_dpdpa_consent is granted to helpline_operator AND pariwar_admin (+ super_admin)', () => {
    const KEY = 'claim.manage_dpdpa_consent';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The DPDPA consent REVOCATION key (D5a) — the RECORD path reuses claim.file (consent capture is
    // part of filing). helpline_operator honors a family's later takedown request; pariwar_admin is
    // the supervisor-escalation grant (the claim.manage_nominee_bank/override_ground_inspection shape).
    expect(holders).toEqual(['helpline_operator', 'pariwar_admin', 'super_admin']);
    for (const role of ['state_trustee', 'district_admin', 'verifier', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
  });

  it('Story 6.10 — claim.verify is granted to district_admin AND verifier (+ super_admin); NOT state_trustee (D3a)', () => {
    const KEY = 'claim.verify';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The verifier-console READ key. Anita (district_admin) + verifier hold it — both `district`
    // ceiling, so the dimension:'district' gate is meaningful. + super_admin (full catalog).
    expect(holders).toEqual(['district_admin', 'super_admin', 'verifier']);
    // D3a — state_trustee is NOT granted claim.verify: a `state`-ceiling grant cannot satisfy a
    // district-dimension check under the deny-deeper geo resolver (Epic 3). Their concealment-detail +
    // escalation decisions live in the dedicated 6.13/6.15 State-Trustee surfaces (the block_admin
    // deferral precedent). block_admin / pariwar_admin / field_worker do not hold it either.
    for (const role of ['state_trustee', 'block_admin', 'pariwar_admin', 'field_worker', 'trustee_panel'] as const) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
    }
    // Distinct from the pre-existing claim.approve WRITE (the 6.11 adjudication action) — a role may
    // hold the READ key without the WRITE and vice-versa; verifier holds verify but NOT approve.
    expect((bundleForRole('verifier')?.permissions as readonly string[]).includes('claim.approve')).toBe(false);
  });

  it('Story 6.9 code review — no seeded non-catalog role holds claim.file WITHOUT claim.manage_dpdpa_consent', () => {
    // The RECORD-vs-REVOKE permission split (D5a) is only meaningful if SOME actor can hold claim.file
    // alone: otherwise "claim.file is insufficient to revoke" is unfalsifiable against real grants (the
    // live-DB dpdpa-consent-helpline.spec.ts NOTE documents this exact gap — no seeded role currently
    // demonstrates it). This structurally confirms every claim.file holder (besides the full-catalog
    // super_admin) also holds claim.manage_dpdpa_consent today, and stands as the trip-wire: if a future
    // role ever gains claim.file without claim.manage_dpdpa_consent, this test starts failing and should
    // be read as a prompt to add the live-DB negative test the helpline spec's NOTE describes.
    const fileHolders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('claim.file'))
      .filter((b) => b.role !== 'super_admin')
      .map((b) => b.role);
    for (const role of fileHolders) {
      expect((bundleForRole(role)?.permissions as readonly string[]).includes('claim.manage_dpdpa_consent')).toBe(
        true,
      );
    }
  });

  it('Story 10.18 — member.moderate holders are exactly pariwar_admin + trustee_panel (+ super_admin)', () => {
    const KEY = 'member.moderate';
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();
    // The post-10.18 holder set, pinned. `trustee_panel` is the Niyamavali §8.7 body (Decision
    // `2026-08-10-096`); `pariwar_admin` RETAINS the key because clause 3 ruled Panel authority
    // CONCURRENT, not exclusive — this story removes no grant. `super_admin` holds the full catalog.
    // `verifier` is here DELIBERATELY: it holds the key at a `district` ceiling against a
    // pariwar-dimension gate, so the grant is INERT. Decision `2026-08-10-096` clause 7 ruled it a
    // deferral-with-acceptance-condition rather than a removal. See the DEFERRAL PIN in check.test.ts
    // for the scope algebra, and the assertion below for the catalog-dependent half.
    expect(holders).toEqual(['pariwar_admin', 'super_admin', 'trustee_panel', 'verifier']);
  });

  it('Story 10.18 AC6 GATE — member.suspend is DEPRECATED: its holder set is FROZEN, no new grant may appear', () => {
    // ── WHY THIS IS A TEST AND NOT A scripts/ GATE ────────────────────────────────────────────────
    // AC6 permits either. This is a test because the thing it inspects is an IMPORTED DATA STRUCTURE
    // (`defaultRoleBundles`), not a source tree. The `scripts/<name>/check.ts` gates in this repo exist
    // for invariants that must SCAN FILES (governance-boundary, friction-budget) — those cannot be
    // expressed as a unit test because their subject is text across many files. This one has full type
    // access to its subject in-process, needs no runner, no root `package.json` entry, and no
    // `ci-local.sh` registration, and it runs in the existing `test` job on every CI run.
    //
    // ── IT IS A WHOLE-STATE SCAN, NOT A GIT-DIFF ──────────────────────────────────────────────────
    // Per the repo standard (`scripts/governance-boundary/check.ts`): it recomputes the ENTIRE holder
    // set from the live bundles every run. It therefore cannot miss a violation added earlier on the
    // branch, and cannot wrongly pass one that is already merged.
    const KEY = 'member.suspend';
    expect(isDeprecatedKey(KEY)).toBe(true); // the machine-readable marker, not a comment
    expect(DEPRECATED_KEY_SUCCESSOR[KEY]).toBe('member.moderate'); // every deprecated key names a successor

    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(KEY))
      .map((b) => b.role)
      .sort();

    // The FROZEN baseline: the four explicit grants that predate the deprecation, plus super_admin,
    // whose bundle is `permissions: PERMISSION_CATALOG.keys` and therefore holds every catalog key —
    // it appears here like any other holder, because this set is collected FROM the bundles.
    expect(
      holders,
      `\n  member.suspend is DEPRECATED (Story 10.18; successor: member.moderate) and its holder set is FROZEN.\n` +
        `  Expected: block_admin, district_admin, pariwar_admin, state_trustee, super_admin\n` +
        `  Actual:   ${holders.join(', ')}\n` +
        `\n` +
        `  If you ADDED a holder: don't. Grant 'member.moderate' instead — that is the key the moderation\n` +
        `  routes actually gate on, and the one the Niyamavali §8.7 Trustee Panel holds.\n` +
        `  If you REMOVED a holder: removal is a SEPARATE, later catalog bump, taken only once no live\n` +
        `  grant references the key. Deprecation freezes the set; it does not shrink it.\n` +
        `\n` +
        `  ⚠ THIS GATE'S REACH IS THE DECLARATIVE BUNDLES ONLY. It inspects 'defaultRoleBundles'. There is\n` +
        `  NO SQL seed inserting role_grants rows, NO production caller of seedRoles(), and NO admin route\n` +
        `  that writes role_grants — the Story-1.9+ role-admin surface was never built — and static CI has\n` +
        `  no database. A grant written directly to the role_grants TABLE would NOT be caught here.\n` +
        `  Re-trigger: the first story that builds a role_grants write path must extend this assertion.\n`,
    ).toEqual(['block_admin', 'district_admin', 'pariwar_admin', 'state_trustee', 'super_admin']);
  });

  it('Story 10.18 — member.suspend stays ENFORCEABLE: deprecation marks intent, it does not remove the key', () => {
    // ⛔ DEPRECATED ≠ REMOVED. Three properties that must survive the deprecation, each asserted so a
    // later "cleanup" that deletes the key fails loudly rather than silently revoking four live grants.
    expect(isCatalogKey('member.suspend')).toBe(true); // still in the catalog
    expect(PERMISSION_CATALOG.keys).toContain('member.suspend'); // still enumerated
    expect(SEED_PERMISSION_KEYS).toContain('member.suspend'); // still in the source tuple
    // And the successor is a real catalog key, not a hopeful string.
    expect(isCatalogKey(DEPRECATED_KEY_SUCCESSOR['member.suspend'])).toBe(true);
  });

  it('Story 10.18 DEFERRAL PIN (catalog-dependent): verifier STILL HOLDS member.moderate, inertly', () => {
    // ⚠ This assertion is the catalog-dependent half of a revert-sanity PAIR. Its partner in
    // check.test.ts proves the scope algebra with a SYNTHETIC bundle, which makes that proof
    // catalog-INDEPENDENT — it passes identically whether or not this grant exists. Only this
    // assertion can observe the grant itself, so removing `verifier`'s key must fail HERE.
    const verifier = bundleForRole('verifier');
    expect((verifier?.permissions as readonly string[]).includes('member.moderate')).toBe(true);
    expect(verifier?.scopeCeiling).toBe('district');
    // ACCEPTANCE CONDITION (Decision `2026-08-10-096` clause 7): this grant becomes meaningful only if
    // a moderation target gains a server-derived district AND the gate moves to `dimension: 'district'`
    // — never by widening the pariwar gate to a role whose ceiling cannot satisfy it.
  });

  it('⭐ Story 7.21 — the two contribution-amount keys are held by trustee_panel ALONE (and by super_admin, by derivation)', () => {
    // Trustee-ratified `2026-12-27-673` Q2 A: "Two trustees. One enters it, another approves it. A Pariwar Admin or Super Admin can do
    // neither." It supersedes `2026-08-16-123` cl.1 in part (Story 10.13 held these keys on both roles).
    // ⚠ `super_admin` holds every key by derivation; the domain and migration 0269 refuse it by GRANT (fixed-amount-proposals.spec.ts).
    for (const KEY of ['pool.fixed_amount_set', 'pool.fixed_amount_emergency'] as const) {
      expect(isCatalogKey(KEY)).toBe(true);
      const holders = defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(KEY))
        .map((b) => b.role)
        .sort();
      expect(holders).toEqual(['super_admin', 'trustee_panel']);
      // ⛔ NOT state_trustee / district_admin: a state/district-ceiling grant can NEVER satisfy the `pariwar`-dimension check these keys are
      // gated at (rank order, not a missing resolver), so the grant would be INERT ON ARRIVAL.
      for (const role of ['pariwar_admin', 'state_trustee', 'district_admin', 'block_admin', 'verifier', 'auditor'] as const) {
        expect((bundleForRole(role)?.permissions as readonly string[]).includes(KEY)).toBe(false);
      }
    }
    expect(bundleForRole('trustee_panel')?.scopeCeiling).toBe('pariwar');
    // A Pariwar Admin still approves drives, and so still SEES the amount page (`2026-12-29-707` DL2 A).
    expect((bundleForRole('pariwar_admin')?.permissions as readonly string[]).includes('cycle.freeze')).toBe(true);
  });

  it('⭐ Story 7.22 — survey.approve is held by trustee_panel ALONE (and by super_admin, by derivation); survey.manage stays with pariwar_admin', () => {
    // `2026-12-27-674` S2 A, S3 A: a trustee approves every poll, two decide after it; the Pariwar Admin writes it (`2026-12-30-730` DL9 A).
    const holders = (key: string) => defaultRoleBundles.filter((b) => (b.permissions as readonly string[]).includes(key)).map((b) => b.role).sort();
    expect(isCatalogKey('survey.approve')).toBe(true);
    expect(holders('survey.approve')).toEqual(['super_admin', 'trustee_panel']);
    expect(holders('survey.manage')).toEqual(['pariwar_admin', 'super_admin']);
  });
});

describe('seedRoles — idempotent + deterministic (AC-3)', () => {
  it('re-applying produces structurally identical bundles every time', () => {
    const a = seedRoles();
    const b = seedRoles();
    expect(a).toEqual(b);
    expect(a).toEqual(defaultRoleBundles);
  });

  it('returns a fresh DEEP COPY — inner permission arrays are new instances, not shared refs', () => {
    // Proves the FR-44 editability path is safe: a caller that replaces a bundle's
    // permissions on the returned copy cannot corrupt the canonical default,
    // because every bundle object AND its permissions array is a fresh instance.
    const seeded = seedRoles();
    const seededAuditor = seeded.find((b) => b.role === 'auditor')!;
    const defaultAuditor = defaultRoleBundles.find((b) => b.role === 'auditor')!;
    expect(seededAuditor.permissions).toEqual(defaultAuditor.permissions); // same contents
    expect(seededAuditor.permissions).not.toBe(defaultAuditor.permissions); // different instance
    expect(seededAuditor).not.toBe(defaultAuditor); // different bundle object
  });
});

describe('Story 11b.4 — `memorial.review` (`2026-10-24-398` MA7; `-391` Confirm 1 A)', () => {
  const PARIWAR = '11111111-1111-1111-1111-111111111111';

  it('is held by `trustee_panel` and `super_admin` ONLY — ⛔ not the Trustee-Lite `pariwar_admin`', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('memorial.review'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['super_admin', 'trustee_panel']);
    expect(bundleForRole('trustee_panel')?.scopeCeiling).toBe('pariwar');
  });

  it('is LIVE for `trustee_panel` on the `pariwar` dimension (⛔ inert on arrival — footguns #18)', () => {
    const resource = { pariwarId: PARIWAR, dimension: 'pariwar', value: PARIWAR } as const;
    const grant = { pariwarId: PARIWAR, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: PARIWAR } as const;
    expect(hasPermission([grant], 'memorial.review', resource)).toBe(true);
    // Another Pariwar's Panel grant never reaches this Pariwar's memorials.
    const other = { ...grant, pariwarId: '22222222-2222-2222-2222-222222222222', scopeValue: '22222222-2222-2222-2222-222222222222' };
    expect(hasPermission([other], 'memorial.review', resource)).toBe(false);
    // ⛔ A `pariwar_admin` grant does not satisfy it.
    expect(hasPermission([{ ...grant, role: 'pariwar_admin' }], 'memorial.review', resource)).toBe(false);
  });
});

describe('Story 11b.4a — `memorial.takedown` (`2026-10-27-412` MP6)', () => {
  const PARIWAR = '11111111-1111-1111-1111-111111111111';

  it('is held by `helpline_operator` and `super_admin` ONLY — ⛔ not the Panel, ⛔ not `pariwar_admin`', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('memorial.takedown'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['helpline_operator', 'super_admin']);
    expect(bundleForRole('helpline_operator')?.scopeCeiling).toBe('pariwar');
  });

  it('is LIVE for `helpline_operator` on the `pariwar` dimension (⛔ inert on arrival — footguns #18); ⛔ for `trustee_panel` / `pariwar_admin`', () => {
    const resource = { pariwarId: PARIWAR, dimension: 'pariwar', value: PARIWAR } as const;
    const grant = { pariwarId: PARIWAR, role: 'helpline_operator', scopeDimension: 'pariwar', scopeValue: PARIWAR } as const;
    expect(hasPermission([grant], 'memorial.takedown', resource)).toBe(true);
    const other = { ...grant, pariwarId: '22222222-2222-2222-2222-222222222222', scopeValue: '22222222-2222-2222-2222-222222222222' };
    expect(hasPermission([other], 'memorial.takedown', resource)).toBe(false);
    expect(hasPermission([{ ...grant, role: 'trustee_panel' }], 'memorial.takedown', resource)).toBe(false);
    expect(hasPermission([{ ...grant, role: 'pariwar_admin' }], 'memorial.takedown', resource)).toBe(false);
  });
});

describe('Story 6.33 — the questionnaire chain keys (`2026-10-30-421` QE6 (A); `-422` Q1 A)', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const holders = (key: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();

  it('propose + approve: `pariwar_admin` (Trustee-Lite) + derived super_admin; publish: super_admin ONLY', () => {
    expect(holders('questionnaire.propose')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holders('questionnaire.approve')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holders('questionnaire.publish')).toEqual(['super_admin']);
  });

  it('⛔ `state_trustee` holds ANY of the three — its `state` ceiling can never satisfy a pariwar check (scope.ts §RANK-ORDER), so a grant would be INERT', () => {
    const st = bundleForRole('state_trustee')!;
    for (const key of ['questionnaire.propose', 'questionnaire.approve', 'questionnaire.publish']) {
      expect((st.permissions as readonly string[]).includes(key)).toBe(false);
    }
    expect(st.scopeCeiling).toBe('state');
    // …and the reason, proven: even a state_trustee grant row could ⛔ pass the pariwar-dimension check.
    const resource = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    expect(hasPermission([{ pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'MP' }], 'claim.approve', resource)).toBe(false);
  });

  it('propose / approve are LIVE for pariwar_admin on the pariwar dimension (⛔ inert on arrival); ⛔ another Pariwar', () => {
    const resource = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
    const other = { ...pa, pariwarId: '22222222-2222-2222-2222-222222222222', scopeValue: '22222222-2222-2222-2222-222222222222' };
    for (const key of ['questionnaire.propose', 'questionnaire.approve']) {
      expect(hasPermission([pa], key, resource)).toBe(true);
      expect(hasPermission([other], key, resource)).toBe(false);
      expect(hasPermission([{ ...pa, role: 'trustee_panel' }], key, resource)).toBe(false);
    }
  });

  it('publish is LIVE for a GLOBAL super_admin grant; ⛔ pariwar_admin; ⛔ a super_admin grant narrowed to a Pariwar', () => {
    const resource = { dimension: 'global', value: null, pariwarId: '00000000-0000-0000-0000-000000000000' } as const;
    const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;
    expect(hasPermission([sa], 'questionnaire.publish', resource)).toBe(true);
    expect(hasPermission([{ pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P }], 'questionnaire.publish', resource)).toBe(false);
    expect(hasPermission([{ ...sa, scopeDimension: 'pariwar', scopeValue: P }], 'questionnaire.publish', resource)).toBe(false);
  });
});


describe('Story 12.2 — `module.manage` (`2026-11-01-433` QE2)', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const holders = (key: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();

  it('held by `pariwar_admin` + derived super_admin ONLY — ⛔ district_admin / state_trustee / trustee_panel', () => {
    expect(holders('module.manage')).toEqual(['pariwar_admin', 'super_admin']);
    for (const role of ['district_admin', 'state_trustee', 'trustee_panel'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes('module.manage')).toBe(false);
    }
  });

  it('LIVE for pariwar_admin on the pariwar dimension; ⛔ another Pariwar; a narrower grant is INERT', () => {
    const resource = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
    const other = { ...pa, pariwarId: '22222222-2222-2222-2222-222222222222', scopeValue: '22222222-2222-2222-2222-222222222222' };
    expect(hasPermission([pa], 'module.manage', resource)).toBe(true);
    expect(hasPermission([other], 'module.manage', resource)).toBe(false);
    expect(hasPermission([{ pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' }], 'module.manage', resource)).toBe(false);
  });
});


describe('Story 13.1 — `field_worker.register` (`2026-11-03-441` Q1 A; `-442` QE10)', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const holders = (key: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
  const at = (district: string) => ({ pariwarId: P, dimension: 'district', value: district }) as const;
  // Patna ∈ Bihar — a geo tree in force, under which a state grant CAN reach a district target (scope.ts rule 5).
  const BIHAR: GeoTreeResolver = {
    contains: (a, d) => a.dimension === 'state' && a.value === 'Bihar' && (d.value === 'Patna' || d.value === 'Gaya'),
  };

  it('held by district_admin + pariwar_admin + derived super_admin ONLY — ⛔ state_trustee / trustee_panel / field_worker', () => {
    expect(holders('field_worker.register')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    for (const role of ['state_trustee', 'trustee_panel', 'field_worker'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes('field_worker.register'), role).toBe(false);
    }
  });

  it('the `field_worker` bundle holds EXACTLY its five `self` keys (Story 13.3a’s three, Story 13.9’s `self_register` and Story 13.6a’s `self_ask_reach_check`)', () => {
    expect((bundleForRole('field_worker')!.permissions as readonly string[]).slice().sort()).toEqual([
      'field_worker.self_ask_reach_check',
      'field_worker.self_plan',
      'field_worker.self_read',
      'field_worker.self_read_members',
      'field_worker.self_register',
    ]);
    expect(bundleForRole('field_worker')!.scopeCeiling).toBe('self');
  });

  it('POSITIVE: a district_admin grant AUTHORIZES at its OWN district and FAILS at another (exact bytes)', () => {
    const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
    expect(hasPermission([da], 'field_worker.register', at('Patna'))).toBe(true);
    expect(hasPermission([da], 'field_worker.register', at('Gaya'))).toBe(false);
    expect(hasPermission([da], 'field_worker.register', at('patna'))).toBe(false);
    expect(hasPermission([da], 'field_worker.register', at('Patna '))).toBe(false);
  });

  it('POSITIVE: a pariwar_admin grant authorizes at ANY district of its Pariwar (the fill-in); ⛔ another Pariwar', () => {
    const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
    for (const d of ['Patna', 'Gaya', 'Anything']) expect(hasPermission([pa], 'field_worker.register', at(d)), d).toBe(true);
    const other = '22222222-2222-2222-2222-222222222222';
    expect(hasPermission([{ ...pa, pariwarId: other, scopeValue: other }], 'field_worker.register', at('Patna'))).toBe(false);
  });

  it('⛔ state_trustee is refused because its BUNDLE lacks the key — WITH and WITHOUT a geo tree in force', () => {
    const st = { pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'Bihar' } as const;
    expect(hasPermission([st], 'field_worker.register', at('Patna'))).toBe(false);
    expect(hasPermission([st], 'field_worker.register', at('Patna'), { resolver: BIHAR })).toBe(false);
    // CONTROL: the same grant DOES reach Patna under the tree for a key its bundle holds — so the refusal above is the bundle.
    expect(hasPermission([st], 'claim.approve', at('Patna'), { resolver: BIHAR })).toBe(true);
  });
});


describe('Story 13.1a — `field_worker.approve` / `.read_code` / `.view` (`2026-11-04-446` AD6; WHO approves: `-443` Q4 A)', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const OTHER = '22222222-2222-2222-2222-222222222222';
  const holders = (key: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const BIHAR: GeoTreeResolver = {
    contains: (a, d) => a.dimension === 'state' && a.value === 'Bihar' && (d.value === 'Patna' || d.value === 'Gaya'),
  };
  const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
  const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
  const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;

  it('the holders, exactly — approve: pariwar_admin (+ super_admin); read_code and view: district_admin + pariwar_admin (+ super_admin)', () => {
    expect(holders('field_worker.approve')).toEqual(['pariwar_admin', 'super_admin']);
    expect(holders('field_worker.read_code')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    expect(holders('field_worker.view')).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
    for (const role of ['state_trustee', 'trustee_panel', 'helpline_operator', 'field_worker'] as const) {
      for (const key of ['field_worker.approve', 'field_worker.read_code', 'field_worker.view']) {
        expect((bundleForRole(role)!.permissions as readonly string[]).includes(key), `${role} ${key}`).toBe(false);
      }
    }
    // Story 13.3a (ON PURPOSE): the `field_worker` bundle is no longer empty — it holds ONLY its three `self` keys.
    expect((bundleForRole('field_worker')!.permissions as readonly string[]).every((k) => k.startsWith('field_worker.self_'))).toBe(true);
    expect(defaultRoleBundles).toHaveLength(13);
  });

  it('approve: POSITIVE for pariwar_admin at any district and super_admin; ⛔ district_admin even in its OWN district; ⛔ another Pariwar', () => {
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], 'field_worker.approve', at(d)), d).toBe(true);
    expect(hasPermission([sa], 'field_worker.approve', at('Patna'))).toBe(true);
    expect(hasPermission([da], 'field_worker.approve', at('Patna'))).toBe(false);
    expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], 'field_worker.approve', at('Patna'))).toBe(false);
  });

  it.each(['field_worker.read_code', 'field_worker.view'])('%s: POSITIVE for district_admin in its OWN district (exact bytes) and FAILS in another; pariwar_admin anywhere; super_admin', (key) => {
    expect(hasPermission([da], key, at('Patna'))).toBe(true);
    expect(hasPermission([da], key, at('Gaya'))).toBe(false);
    expect(hasPermission([da], key, at('patna'))).toBe(false);
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], key, at(d)), d).toBe(true);
    expect(hasPermission([sa], key, at('Gaya'))).toBe(true);
    expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], key, at('Patna'))).toBe(false);
  });

  it('view at the PARIWAR dimension (the list with no district named, AD4 b): pariwar_admin passes; a district_admin grant does NOT', () => {
    const pariwarTarget = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    expect(hasPermission([pa], 'field_worker.view', pariwarTarget)).toBe(true);
    expect(hasPermission([da], 'field_worker.view', pariwarTarget)).toBe(false);
  });

  it.each(['field_worker.approve', 'field_worker.read_code', 'field_worker.view'])('%s: ⛔ state_trustee (its BUNDLE lacks it, with and without a geo tree), trustee_panel, helpline_operator, field_worker', (key) => {
    const st = { pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'Bihar' } as const;
    expect(hasPermission([st], key, at('Patna'))).toBe(false);
    expect(hasPermission([st], key, at('Patna'), { resolver: BIHAR })).toBe(false);
    expect(hasPermission([st], 'claim.approve', at('Patna'), { resolver: BIHAR })).toBe(true); // CONTROL: the tree reaches Patna
    for (const role of ['trustee_panel', 'helpline_operator'] as const) {
      expect(hasPermission([{ pariwarId: P, role, scopeDimension: 'pariwar', scopeValue: P }], key, at('Patna')), role).toBe(false);
    }
  });
});

describe('Story 13.1c — `field_worker.move` (`2026-11-07-453` AD5; WHO: `-443` Q1 A, confirmed `-454` Q7 A)', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const OTHER = '22222222-2222-2222-2222-222222222222';
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
  const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
  const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;

  it('the holders, exactly: pariwar_admin (+ super_admin); ⛔ every other role; the bundle count stays 13', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes('field_worker.move'))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['pariwar_admin', 'super_admin']);
    for (const role of ['district_admin', 'state_trustee', 'trustee_panel', 'helpline_operator', 'field_worker'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes('field_worker.move'), role).toBe(false);
    }
    expect(defaultRoleBundles).toHaveLength(13);
  });

  it('POSITIVE for pariwar_admin at any district and super_admin; ⛔ district_admin even in its OWN district; ⛔ another Pariwar', () => {
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], 'field_worker.move', at(d)), d).toBe(true);
    expect(hasPermission([sa], 'field_worker.move', at('Gaya'))).toBe(true);
    expect(hasPermission([da], 'field_worker.move', at('Patna'))).toBe(false);
    expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], 'field_worker.move', at('Patna'))).toBe(false);
  });
});

describe.each(['field_worker.suspend', 'field_worker.reactivate', 'field_worker.terminate', 'field_worker.read_log'])(
  'Story 13.1c — `%s` (`2026-11-07-453` AD5; confirmed `-454` Q7 A)',
  (key) => {
    const P = '11111111-1111-1111-1111-111111111111';
    const OTHER = '22222222-2222-2222-2222-222222222222';
    const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
    const BIHAR: GeoTreeResolver = {
      contains: (a, d) => a.dimension === 'state' && a.value === 'Bihar' && (d.value === 'Patna' || d.value === 'Gaya'),
    };
    const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
    const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
    const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;

    it('the holders, exactly: district_admin + pariwar_admin (+ super_admin); ⛔ every other role; the bundle count stays 13', () => {
      const holders = defaultRoleBundles
        .filter((b) => (b.permissions as readonly string[]).includes(key))
        .map((b) => b.role)
        .sort();
      expect(holders).toEqual(['district_admin', 'pariwar_admin', 'super_admin']);
      for (const role of ['state_trustee', 'trustee_panel', 'helpline_operator', 'field_worker'] as const) {
        expect((bundleForRole(role)!.permissions as readonly string[]).includes(key), role).toBe(false);
      }
      expect(defaultRoleBundles).toHaveLength(13);
    });

    it('POSITIVE for district_admin in its OWN district (exact bytes) and FAILS in another; pariwar_admin anywhere; super_admin; ⛔ another Pariwar', () => {
      expect(hasPermission([da], key, at('Patna'))).toBe(true);
      expect(hasPermission([da], key, at('Gaya'))).toBe(false);
      expect(hasPermission([da], key, at('patna'))).toBe(false);
      for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], key, at(d)), d).toBe(true);
      expect(hasPermission([sa], key, at('Gaya'))).toBe(true);
      expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], key, at('Patna'))).toBe(false);
    });

    it('⛔ state_trustee (its BUNDLE lacks it, with and without a geo tree), trustee_panel, helpline_operator', () => {
      const st = { pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'Bihar' } as const;
      expect(hasPermission([st], key, at('Patna'))).toBe(false);
      expect(hasPermission([st], key, at('Patna'), { resolver: BIHAR })).toBe(false);
      expect(hasPermission([st], 'claim.approve', at('Patna'), { resolver: BIHAR })).toBe(true); // CONTROL: the tree reaches Patna
      for (const role of ['trustee_panel', 'helpline_operator'] as const) {
        expect(hasPermission([{ pariwarId: P, role, scopeDimension: 'pariwar', scopeValue: P }], key, at('Patna')), role).toBe(false);
      }
    });
  },
);

describe.each([
  ['field_worker.request_move', ['district_admin', 'super_admin']],
  ['field_worker.answer_move_request', ['district_admin', 'super_admin']],
  ['field_worker.settle_move_request', ['pariwar_admin', 'super_admin']],
  ['field_worker.read_move_requests', ['district_admin', 'pariwar_admin', 'super_admin']],
] as const)('Story 13.1d — `%s` (`2026-11-08-458` AD5; confirmed `-459` Q1 A)', (key, expected) => {
  const P = '11111111-1111-1111-1111-111111111111';
  const OTHER = '22222222-2222-2222-2222-222222222222';
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const BIHAR: GeoTreeResolver = {
    contains: (a, d) => a.dimension === 'state' && a.value === 'Bihar' && (d.value === 'Patna' || d.value === 'Gaya'),
  };
  const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
  const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
  const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;
  const daHolds = (expected as readonly string[]).includes('district_admin');
  const paHolds = (expected as readonly string[]).includes('pariwar_admin');

  it('the holders, exactly; ⛔ every other role; the bundle count stays 13', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual([...expected]);
    for (const role of ['state_trustee', 'trustee_panel', 'helpline_operator', 'field_worker'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes(key), role).toBe(false);
    }
    expect(defaultRoleBundles).toHaveLength(13);
  });

  it('district_admin only in its OWN district (exact bytes), if a holder; pariwar_admin anywhere, if a holder; super_admin; ⛔ another Pariwar', () => {
    expect(hasPermission([da], key, at('Patna'))).toBe(daHolds);
    expect(hasPermission([da], key, at('Gaya'))).toBe(false);
    expect(hasPermission([da], key, at('patna'))).toBe(false);
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], key, at(d)), d).toBe(paHolds);
    expect(hasPermission([sa], key, at('Gaya'))).toBe(true);
    expect(hasPermission([{ ...da, pariwarId: OTHER }], key, at('Patna', OTHER))).toBe(daHolds);
    expect(hasPermission([{ ...da, pariwarId: OTHER }], key, at('Patna'))).toBe(false);
    expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], key, at('Patna'))).toBe(false);
  });

  // A narrower grant never satisfies a wider-dimension gate (checklist 3; code review CR5): the Pariwar-wide page of
  // `field_worker.read_move_requests` is gated at the PARIWAR dimension, and a District Admin's district grant does not reach it.
  it('⛔ a district grant never satisfies a PARIWAR-dimension gate — the Pariwar Admin does, if a holder', () => {
    const wide = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    expect(hasPermission([da], key, wide), 'district_admin').toBe(false);
    expect(hasPermission([pa], key, wide), 'pariwar_admin').toBe(paHolds);
    expect(hasPermission([sa], key, wide), 'super_admin').toBe(true);
  });

  it('⛔ state_trustee (its BUNDLE lacks it, with and without a geo tree), trustee_panel, helpline_operator', () => {
    const st = { pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'Bihar' } as const;
    expect(hasPermission([st], key, at('Patna'))).toBe(false);
    expect(hasPermission([st], key, at('Patna'), { resolver: BIHAR })).toBe(false);
    expect(hasPermission([st], 'claim.approve', at('Patna'), { resolver: BIHAR })).toBe(true); // CONTROL: the tree reaches Patna
    for (const role of ['trustee_panel', 'helpline_operator'] as const) {
      expect(hasPermission([{ pariwarId: P, role, scopeDimension: 'pariwar', scopeValue: P }], key, at('Patna')), role).toBe(false);
    }
  });
});

// Story 13.1f (`2026-11-16-464` AD10; BigDev's Q-1 A / Q-4 A; the Panel's confirm is note Q5 — roster Row 52 (a)). The two keys held by
// the Pariwar Admin alone share 13.1d's table shape; `_as_panel` and `read_ending_appeals` get their OWN describes (13.1d's table
// hard-codes `trustee_panel` as a non-holder, and both are trustee_panel's).
describe.each([
  ['field_worker.undo_ending', ['pariwar_admin', 'super_admin']],
  ['field_worker.hear_ending_appeal', ['pariwar_admin', 'super_admin']],
  // Story 13.3e (`2026-12-09-571` item 2, widened by the Panel's `-573` Q3 B — a super admin too; catalog v69) — the same shape: the
  // Pariwar Admin, and the super admin by derivation.
  ['field_worker.give_new_number', ['pariwar_admin', 'super_admin']],
] as const)('Story 13.1f — `%s` (`2026-11-16-464` AD10)', (key, expected) => {
  const P = '11111111-1111-1111-1111-111111111111';
  const OTHER = '22222222-2222-2222-2222-222222222222';
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
  const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
  const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;

  it('the holders, exactly; ⛔ every other role (trustee_panel included); the bundle count stays 13', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual([...expected]);
    for (const role of ['district_admin', 'state_trustee', 'trustee_panel', 'helpline_operator', 'field_worker'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes(key), role).toBe(false);
    }
    expect(defaultRoleBundles).toHaveLength(13);
  });

  it('pariwar_admin anywhere in its Pariwar; super_admin; ⛔ a District Admin, a trustee, another Pariwar', () => {
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([pa], key, at(d)), d).toBe(true);
    expect(hasPermission([da], key, at('Patna'))).toBe(false);
    expect(hasPermission([sa], key, at('Gaya'))).toBe(true);
    expect(hasPermission([{ pariwarId: P, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: P }], key, at('Patna'))).toBe(false);
    expect(hasPermission([{ ...pa, pariwarId: OTHER, scopeValue: OTHER }], key, at('Patna'))).toBe(false);
  });
});

describe('Story 13.1f — `field_worker.hear_ending_appeal_as_panel` (`2026-11-16-464` AD9, AD10; Q-1 A, Q-4 A)', () => {
  const key = 'field_worker.hear_ending_appeal_as_panel';
  const P = '11111111-1111-1111-1111-111111111111';
  const OTHER = '22222222-2222-2222-2222-222222222222';
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const tp = { pariwarId: P, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: P } as const;

  it('the only bundles that list it are trustee_panel\'s and super_admin\'s (a super admin derives every key but never ACTS as the Panel — AD9); the bundle count stays 13', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['super_admin', 'trustee_panel']);
    expect(defaultRoleBundles).toHaveLength(13);
  });

  it('⭐ a trustee_panel PARIWAR grant passes the DISTRICT-dimension check (G12) — any district; ⛔ another Pariwar', () => {
    for (const d of ['Patna', 'Gaya']) expect(hasPermission([tp], key, at(d)), d).toBe(true);
    expect(hasPermission([{ ...tp, pariwarId: OTHER, scopeValue: OTHER }], key, at('Patna'))).toBe(false);
  });

  it('⛔ pariwar_admin, district_admin, state_trustee, helpline_operator — the Panel hears as itself', () => {
    for (const g of [
      { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P },
      { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' },
      { pariwarId: P, role: 'state_trustee', scopeDimension: 'state', scopeValue: 'Bihar' },
      { pariwarId: P, role: 'helpline_operator', scopeDimension: 'pariwar', scopeValue: P },
    ] as const) {
      expect(hasPermission([g], key, at('Patna')), g.role).toBe(false);
    }
  });

  it('trustee_panel does NOT hold the Pariwar Admin\'s keys: ⛔ undo_ending, ⛔ hear_ending_appeal', () => {
    expect(hasPermission([tp], 'field_worker.undo_ending', at('Patna'))).toBe(false);
    expect(hasPermission([tp], 'field_worker.hear_ending_appeal', at('Patna'))).toBe(false);
  });
});

describe('Story 13.1f — `field_worker.read_ending_appeals` (`2026-11-16-464` AD10, AD13)', () => {
  const key = 'field_worker.read_ending_appeals';
  const P = '11111111-1111-1111-1111-111111111111';
  const at = (district: string, pariwarId = P) => ({ pariwarId, dimension: 'district', value: district }) as const;
  const da = { pariwarId: P, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' } as const;
  const pa = { pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P } as const;
  const tp = { pariwarId: P, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: P } as const;

  it('the holders, exactly: district_admin, pariwar_admin, trustee_panel (+ super_admin); ⛔ state_trustee, helpline_operator, field_worker', () => {
    const holders = defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role)
      .sort();
    expect(holders).toEqual(['district_admin', 'pariwar_admin', 'super_admin', 'trustee_panel']);
    for (const role of ['state_trustee', 'helpline_operator', 'field_worker'] as const) {
      expect((bundleForRole(role)!.permissions as readonly string[]).includes(key), role).toBe(false);
    }
  });

  it('district_admin only in its OWN district; pariwar_admin and trustee_panel anywhere; ⛔ a district grant at the PARIWAR dimension', () => {
    expect(hasPermission([da], key, at('Patna'))).toBe(true);
    expect(hasPermission([da], key, at('Gaya'))).toBe(false);
    for (const d of ['Patna', 'Gaya']) {
      expect(hasPermission([pa], key, at(d)), d).toBe(true);
      expect(hasPermission([tp], key, at(d)), d).toBe(true);
    }
    const wide = { pariwarId: P, dimension: 'pariwar', value: P } as const;
    expect(hasPermission([da], key, wide)).toBe(false);
    expect(hasPermission([pa], key, wide)).toBe(true);
    expect(hasPermission([tp], key, wide)).toBe(true);
  });
});

describe('Story 14.3 — `breach.manage` (`2026-11-20-467` DL3): the trust-wide breach register, Super Admin only', () => {
  const P = '11111111-1111-1111-1111-111111111111';
  const key = 'breach.manage';
  const holders = (k: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(k))
      .map((b) => b.role)
      .sort();

  it('is held by `super_admin` ONLY (derived) — no other bundle, and in particular not `auditor`', () => {
    expect(holders(key)).toEqual(['super_admin']);
    expect((bundleForRole('auditor')!.permissions as readonly string[]).includes(key)).toBe(false);
  });

  it('no `dpo` role is minted (`2026-08-14-106` item 8 stands): the bundle count stays 13 and no bundle is named for a DPO', () => {
    expect(defaultRoleBundles).toHaveLength(13);
    expect(defaultRoleBundles.map((b) => b.role as string).filter((r) => /dpo|data_protection/i.test(r))).toEqual([]);
  });

  it('is LIVE for a GLOBAL super_admin grant; refused for a pariwar_admin, an auditor, and a super_admin grant narrowed to a Pariwar', () => {
    const resource = { dimension: 'global', value: null, pariwarId: '00000000-0000-0000-0000-000000000000' } as const;
    const sa = { pariwarId: P, role: 'super_admin', scopeDimension: 'global', scopeValue: null } as const;
    expect(hasPermission([sa], key, resource)).toBe(true);
    expect(hasPermission([{ pariwarId: P, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P }], key, resource)).toBe(false);
    expect(hasPermission([{ pariwarId: P, role: 'auditor', scopeDimension: 'global', scopeValue: null }], key, resource)).toBe(false);
    expect(hasPermission([{ ...sa, scopeDimension: 'pariwar', scopeValue: P }], key, resource)).toBe(false);
  });
});

describe('Story 13.3a — the field worker’s `self` keys (AC6; `-555` Q3 A; Story 13.9’s fourth, `2026-12-29-709` Q3 A)', () => {
  const holders = (key: string) =>
    defaultRoleBundles
      .filter((b) => (b.permissions as readonly string[]).includes(key))
      .map((b) => b.role as string)
      .sort();

  it('each is held by the `field_worker` role ONLY (super_admin derives every key)', () => {
    for (const key of ['field_worker.self_read', 'field_worker.self_read_members', 'field_worker.self_plan', 'field_worker.self_register', 'field_worker.self_ask_reach_check']) {
      expect(holders(key).filter((r) => r !== 'super_admin'), key).toEqual(['field_worker']);
    }
  });
});
