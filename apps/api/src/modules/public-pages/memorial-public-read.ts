// The family memorial on the public Sahyog Vivran page — the API half (Story 11b.4a, Task 5.2; `#decision-2026-10-27-412`
// MP2 / MP3 / MP13; `-391` item 2, `-411` items 2, 3, 6).
//
// ⭐ `null` (the page carries ⛔ no memorial) iff: the memorial switch is off (MP13); `latestApprovedIndex === -1` (⛔ never keyed
// on the head's state); the words or the photo's description decrypt to the ERASURE SENTINEL (Trap 4 — `anonymizeMember`
// encrypts it, so the decrypt SUCCEEDS); a decrypt fails with a bad envelope (one `error` log; the PAGE stays); or — the FIFTH,
// silent (review R22) — NOTHING IS LEFT TO SHOW: the Trust left out every word and there is ⛔ no photo (none sent, or left out),
// i.e. `{ words: [], photo: null }`, which would draw a memorial with nothing in it. ⚠ A KMS OUTAGE is ⛔ not a bad envelope: it
// RE-THROWS to the page's outage state (the API answers 500; `apps/public` renders its 503 view — the deceased-name precedent;
// an outage published as a quiet omission would be edge-cached as "no memorial").
// ⭐ Read inside the page handler's EXISTING public scope transaction (⛔ never a second one); ⛔ no advisory lock is taken, so
// the decrypt may run inside it (the page's own deceased-name decrypt does).
// ⭐ Story 11b.5c (MC3): the decrypt-and-compose half is `composeFamilyMemorial`, shared with the members' app drive screen
// (`memorial/members-app.ts`), which calls it AFTER its own scope tx has closed (⛔ no connection held across the KMS calls).
// The decrypted words ⛔ never reach a log line.
// ⭐ Story 11b.5a (KL10 — ONE decrypt rule, the code's "Trap 4"): the family list (`kinship_ciphertext`) follows the words — a
// sentinel, a bad envelope, unparsable JSON or a schema failure ⇒ the WHOLE memorial is `null` (⛔ never "no list but the memorial
// stays" — that would be a second rule); a KMS outage rethrows. It parses with THE schema the Send used (so a ticked list is
// valid), is grouped by the ONE helper (`inPhoto` dropped) and each name goes through `isolateMemorialBidi` (`publicMemorialKinship` — a name holding a direction control is wrapped; RD19).

import type { PublicSahyogVivranFamilyMemorial } from '@twt/contracts';
import { memorial, member as memberDomain, type Db, type ids } from '@twt/domain';
import type { FastifyBaseLogger } from 'fastify';

import type { AppDeps, EncryptionDeps } from '../../context.js';
import { KmsOutageError } from '../kyc/name-render.js';
import { decryptMemorialField } from '../memorial/memorial-crypto.js';
import { parseMemorialKinship } from '../memorial/memorial-kinship.js';
import { publicMemorialKinship, publicMemorialText } from './memorial-public-text.js';

export async function resolvePublicFamilyMemorial(
  deps: Pick<AppDeps, 'config'>,
  log: FastifyBaseLogger,
  tx: Db,
  input: {
    readonly pariwarId: ids.PariwarId;
    readonly pariwarIdStr: string;
    readonly poolId: ids.PoolId;
    /** The request's crypto deps with `decryptDek` failures CLASSIFIED (`withKmsOutageClassification`). */
    readonly encryption: EncryptionDeps;
  },
): Promise<PublicSahyogVivranFamilyMemorial | null> {
  if (!deps.config.memorialAuthorshipEnabled) return null;
  const shown = await memorial.readPublicMemorial(tx, { pariwarId: input.pariwarId, poolId: input.poolId });
  if (shown === null) return null;
  return composeFamilyMemorial(log, shown, { pariwarIdStr: input.pariwarIdStr, encryption: input.encryption, surface: 'sahyog-vivran' });
}

/**
 * ⭐ Story 11b.5c (MC3, `2026-12-19-617`) — THE ONE decrypt-and-compose rule for the shown version, shared by the public page and
 * the members' app drive screen (`-432` R1 A — *"kept in step with the public page"*; ⛔ never a second copy): decrypt the words,
 * the photo's description (only when a photo is shown) and the family list; the erasure sentinel, a bad envelope or an unreadable
 * list ⇒ `null`; the Trust's omissions and the helpline's removals applied; nothing left to show ⇒ `null`. A KMS outage RETHROWS
 * (only when `encryption` was wrapped by `withKmsOutageClassification`). ⛔ No tx, ⛔ no switch: each caller applies its own.
 * `surface` only prefixes the log lines; the text after the prefix is the same on both surfaces.
 */
export async function composeFamilyMemorial(
  log: FastifyBaseLogger,
  shown: memorial.PublicMemorialVersion,
  input: {
    readonly pariwarIdStr: string;
    /** The request's crypto deps with `decryptDek` failures CLASSIFIED (`withKmsOutageClassification`). */
    readonly encryption: EncryptionDeps;
    readonly surface: 'sahyog-vivran' | 'members-app';
  },
): Promise<PublicSahyogVivranFamilyMemorial | null> {
  let body: string;
  let altText: string | null = null;
  let kinshipPlain: string | null = null;
  try {
    body = await decryptMemorialField(shown.bodyCiphertext, input.pariwarIdStr, input.encryption);
    if (shown.photo !== null && shown.altTextCiphertext !== null) {
      altText = await decryptMemorialField(shown.altTextCiphertext, input.pariwarIdStr, input.encryption);
    }
    if (shown.kinshipCiphertext !== null) {
      kinshipPlain = await decryptMemorialField(shown.kinshipCiphertext, input.pariwarIdStr, input.encryption);
    }
  } catch (err) {
    if (err instanceof KmsOutageError) throw err;
    log.error(
      { errorName: err instanceof Error ? err.name : typeof err },
      `${input.surface}: family memorial decrypt failed — omitting the MEMORIAL, keeping the page`,
    );
    return null;
  }
  // ⭐ Trap 4 — the erased member's memorial goes WHOLE: words and photo (the photo object was deleted best-effort).
  // IMPORTED, ⛔ never a retyped literal.
  if (
    body === memberDomain.ANONYMIZED_SENTINEL ||
    altText === memberDomain.ANONYMIZED_SENTINEL ||
    kinshipPlain === memberDomain.ANONYMIZED_SENTINEL
  ) {
    log.warn(`${input.surface}: erasure sentinel reached the family memorial — omitting the MEMORIAL, keeping the page`);
    return null;
  }
  // KL10 — an unparsable or schema-failing list drops the WHOLE memorial (the same rule as a bad envelope).
  const entries = kinshipPlain === null ? [] : parseMemorialKinship(kinshipPlain);
  if (entries === null) {
    log.error(`${input.surface}: family list did not parse — omitting the MEMORIAL, keeping the page`);
    return null;
  }

  const text = publicMemorialText({ body, altText, omissions: shown.omissions });
  const words = text.words;
  const photo = shown.photo === null ? null : { altText: text.altText ?? '' };
  if (words.length === 0 && photo === null) return null;
  // Story 11b.5b (KR5) — the helpline's removals join the review's omissions: a removed entry is indistinguishable from one never
  // listed (⛔ no index, count or flag reaches the wire).
  const kinship = publicMemorialKinship(entries, [...shown.kinshipOmissions.map((k) => k.index), ...shown.kinshipRemovedIndexes]);
  return { words, photo, kinship };
}
