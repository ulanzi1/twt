// Story 6.43 (Task 3.1) — what a family sends with its review: the wire. Lockstep with the domain; what each answer can ⛔ carry; the limits, counted in characters.

import { claim, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  APPEAL_FAMILY_MAX_PER_CHANNEL,
  APPEAL_PAPER_MAX_PAGES,
  APPEAL_PAPER_MIME_TYPES,
  APPEAL_WORDS_MAX_CHARS,
  AppealFamilyAccess,
  AppealFamilyResponse,
  AppealPaperDarkenRequest,
  AppealPaperReceiversResponse,
  AppealStage3DecideRequest,
  AppealTrusteeAnswer,
  HelplineAppealWordsRequest,
  HelplineAppealWordsResponse,
  InitiateAppealRequest,
  LapseExceptionRequest,
  MemberAppealFamily,
  MemberAppealWordsRequest,
} from '../src/index.js';

const ID = '11111111-1111-4111-8111-111111111111';
const AT = '2026-12-30T10:00:00.000Z';
const ok = (schema_: { safeParse(v: unknown): { success: boolean } }, v: unknown) => schema_.safeParse(v).success;

describe('Story 6.43 — the family’s words and papers on the wire', () => {
  it('lockstep: the access answers, the file types and the limit equal the domain’s', () => {
    expect([...AppealFamilyAccess.options]).toEqual([...claim.FAMILY_ACCESS_ANSWERS]);
    expect([...APPEAL_PAPER_MIME_TYPES]).toEqual([...schema.APPEAL_PAPER_CONTENT_TYPES]);
    expect(APPEAL_FAMILY_MAX_PER_CHANNEL).toBe(claim.APPEAL_FAMILY_MAX_PER_CHANNEL);
  });

  it('AC12 — asking for a review is as before: ⛔ a word in it', () => {
    expect(ok(InitiateAppealRequest, {})).toBe(true);
    expect(ok(InitiateAppealRequest, { text: 'why' })).toBe(false);
  });

  it('DL3 — 2,000 CHARACTERS, ⛔ bytes and ⛔ halves of one; nothing, spaces, or marks that draw nothing are ⛔ a text', () => {
    const text = (t: string) => ok(MemberAppealWordsRequest, { statement_id: ID, text: t });
    expect(text('क'.repeat(APPEAL_WORDS_MAX_CHARS))).toBe(true);
    expect(text('🙏'.repeat(APPEAL_WORDS_MAX_CHARS))).toBe(true);
    expect(text('क'.repeat(APPEAL_WORDS_MAX_CHARS + 1))).toBe(false);
    for (const empty of ['', '   \n', String.fromCharCode(0x200b, 0x200d)]) expect(text(empty)).toBe(false);
    // The message never quotes what was written (AC13).
    expect(JSON.stringify(MemberAppealWordsRequest.safeParse({ statement_id: ID, text: `ZZ${'x'.repeat(3000)}` }).error?.issues)).not.toContain('ZZ');
  });

  it('the helpline’s save needs six digits, and its answer says ⛔ whether it was new, how many there are, or a word', () => {
    expect(ok(HelplineAppealWordsRequest, { statement_id: ID, text: 'x', code: '123456' })).toBe(true);
    expect(ok(HelplineAppealWordsRequest, { statement_id: ID, text: 'x' })).toBe(false);
    expect(ok(HelplineAppealWordsResponse, { verified: true })).toBe(true);
    for (const extra of [{ replayed: true }, { text: 'x' }, { count: 1 }]) expect(ok(HelplineAppealWordsResponse, { verified: true, ...extra })).toBe(false);
  });

  it('DL5 — the app is told that something was sent and when, ⛔ what, ⛔ how much', () => {
    const family = { may_send_words: true, may_send_paper: false, last_sent_at: AT };
    expect(ok(MemberAppealFamily, family)).toBe(true);
    for (const extra of [{ statements: [] }, { count: 2 }]) expect(ok(MemberAppealFamily, { ...family, ...extra })).toBe(false);
  });

  it('AC6 — only a reader is given anything, and whoever refused is never given a date', () => {
    const none = { access: 'not_a_reader', family_sent_at: AT, statements: [], papers: [] };
    const statement = { statement_id: ID, text: { state: 'readable', value: 'x' }, channel: 'member_app', recorded_by_display: null, recorded_at: AT };
    expect(ok(AppealFamilyResponse, none)).toBe(true);
    expect(ok(AppealFamilyResponse, { ...none, access: 'readable', statements: [statement] })).toBe(true);
    for (const access of AppealFamilyAccess.options.filter((a) => a !== 'readable')) expect(ok(AppealFamilyResponse, { ...none, access, family_sent_at: null, statements: [statement] }), access).toBe(false);
    expect(ok(AppealFamilyResponse, { ...none, access: 'refused_before' })).toBe(false);
    expect(ok(AppealFamilyResponse, { ...none, access: 'refused_before', family_sent_at: null })).toBe(true);
  });

  it('DL8 — the receivers’ answer has ⛔ room for who refused', () => {
    const answer = { names: [{ display: 'A. Kumar', office: 'district_admin' }], you: 'refused', can_send_in_app: true, member_name: null };
    expect(ok(AppealPaperReceiversResponse, answer)).toBe(true);
    expect(ok(AppealPaperReceiversResponse, { ...answer, refused_by: ['X'] })).toBe(false);
  });

  it('AC10 — a box stays on its page; the drawing says which picture it was made on; an empty list only tries the deletion again', () => {
    const box = { page: 1, x: 0.2, y: 0.2, w: 0.5, h: 0.1 };
    const darken = (b: Record<string, unknown>) => ok(AppealPaperDarkenRequest, { boxes: [b], darkened_at: null });
    expect(darken(box)).toBe(true);
    expect(darken({ ...box, x: 0.9, w: 0.1 })).toBe(true);
    for (const bad of [{ x: -0.1 }, { w: 0 }, { x: 0.6 }, { h: 0.9 }, { page: 0 }, { page: APPEAL_PAPER_MAX_PAGES + 1 }]) expect(darken({ ...box, ...bad }), JSON.stringify(bad)).toBe(false);
    expect(ok(AppealPaperDarkenRequest, { boxes: [], darkened_at: AT })).toBe(true);
    expect(ok(AppealPaperDarkenRequest, { boxes: [box] })).toBe(false);
  });

  it('DL12 — `family_seen` is OPTIONAL on both final acts: a request from before this story still parses', () => {
    const seen = { statements: 1, opened_paper_ids: [ID] };
    const stage3 = { decision: 'upheld', rationale: 'r' };
    const lapse = { exception_id: ID, membership_check_id: ID, decision: 'refused', reasons: 'r', not_involved_confirmed: true };
    for (const [s, body] of [[AppealStage3DecideRequest, stage3], [LapseExceptionRequest, lapse]] as const) {
      expect(ok(s, body)).toBe(true);
      expect(ok(s, { ...body, family_seen: seen })).toBe(true);
      expect(ok(s, { ...body, family_seen: { ...seen, statements: -1 } })).toBe(false);
      expect(ok(s, { ...body, family_seen: { statements: 0, opened_paper_ids: Array.from({ length: 21 }, () => ID) } })).toBe(false);
    }
  });

  it('DL22 — a trustee’s answer on the appeal page can have its two texts withheld, ⛔ its decision', () => {
    const answer = { exception_id: ID, decision: 'refused', reason_code: null, reasons: { state: 'withheld', reason: 'own_visit' }, proof: null, family_contact: 'asked', decided_by_display: 'T', decided_at: AT };
    expect(ok(AppealTrusteeAnswer, answer)).toBe(true);
    expect(ok(AppealTrusteeAnswer, { ...answer, decision: { state: 'withheld', reason: 'own_visit' } })).toBe(false);
  });
});
