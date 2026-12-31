// eAadhaar XML → provider-neutral KycProfile mapping — Story 3.3a (Task 2; AC4).
//
// Parses the verified eAadhaar offline XML and projects it onto the neutral `KycProfile`
// (the ONLY shape consumers see — architectural-freeze row 13). The Aadhaar number is
// MASKED to its last 4 digits AT THIS BOUNDARY (`aadhaarMaskedId`) — the full number
// never enters the profile. `verificationStrength` is `aadhaar_kyc` (a DigiLocker pull).
//
// The eAadhaar XML format has drifted across API versions (v1.x / v2.0); this parser
// reads the stable offline-eKYC shape (`Poi` demographic attributes + `Pht` photo + a
// reference id) and is intentionally version-tolerant on the reference-id source. It
// lives INSIDE the provider directory (the `@xmldom/xmldom` transport dep is gate-fenced
// here). NEVER log the returned profile (Tier-1 PII).

import { DOMParser } from '@xmldom/xmldom';
import * as xpath from 'xpath';

import type { KycProfile } from '@twt/contracts';
import { KycProviderError } from '@twt/contracts';

/** Read an attribute off the first matching element, or '' if absent. */
function attr(doc: Node, localName: string, attribute: string): string {
  const node = xpath.select1(`//*[local-name(.)='${localName}']`, doc);
  if (node && typeof (node as { getAttribute?: unknown }).getAttribute === 'function') {
    return (node as unknown as Element).getAttribute(attribute) ?? '';
  }
  return '';
}

/** Read the text content of the first matching element, or '' if absent. */
function text(doc: Node, localName: string): string {
  const node = xpath.select1(`//*[local-name(.)='${localName}']/text()`, doc);
  return node && typeof (node as { data?: unknown }).data === 'string'
    ? ((node as unknown as { data: string }).data)
    : '';
}

/** `XXXXXXXX1234` from the number's own last four digits; 'XXXX' when there are not four. */
const masked = (last4: string): string => (last4.length === 4 ? `XXXXXXXX${last4}` : 'XXXX');

/**
 * The last four digits of the AADHAAR NUMBER from UIDAI's offline REFERENCE ID (Story 13.9a, AC16; P11). They come FIRST: the id is those four digits and
 * then the moment the file was made, `YYYYMMDDHHMMSSmmm` (`uidai.gov.in/en/aadhaar-paperless-offline-e-kyc`: `363220181001134543123` is an Aadhaar
 * ending 3632). ⛔ Its last four are milliseconds.
 */
export function maskAadhaarReferenceId(referenceId: string): string {
  return masked(referenceId.replace(/\D/g, '').slice(0, 4));
}

/** The same four digits from a `uid`, the number itself: masked (`xxxxxxxx1234`) or whole. They come LAST. */
export function maskAadhaarUid(uid: string): string {
  return masked(uid.replace(/\D/g, '').slice(-4));
}

/**
 * Map verified eAadhaar XML → `KycProfile` (AC4). Throws `KycProviderError(
 * verification_failed)` if the XML cannot be parsed or carries no demographic name / dob
 * (a structurally-unusable response — never a silent empty profile).
 *
 * Accepts either a raw XML string **or** an already-parsed `Node` (Document returned by
 * `verifyEaadhaarSignature` on success). Passing the pre-parsed doc avoids a second
 * DOMParser round-trip and guarantees the doc we map is identical to the one we verified.
 */
export function mapEaadhaarToKycProfile(xml: string | Node): KycProfile {
  let doc: Node;
  if (typeof xml === 'string') {
    try {
      doc = new DOMParser().parseFromString(xml, 'text/xml') as unknown as Node;
    } catch {
      throw new KycProviderError('verification_failed', 'eAadhaar XML could not be parsed');
    }
  } else {
    doc = xml;
  }

  const name = attr(doc, 'Poi', 'name');
  const dob = attr(doc, 'Poi', 'dob');
  if (!name) {
    throw new KycProviderError('verification_failed', 'eAadhaar XML carried no demographic name');
  }
  if (!dob) {
    throw new KycProviderError('verification_failed', 'eAadhaar XML carried no date of birth');
  }

  // Two formats (version-tolerant): the root `referenceId` attribute (UIDAI's offline file), else a `UidData` `uid`. The four digits sit at OPPOSITE ends,
  // so each has its own reader. ⚠ `||`: an attribute that is not there may be read as '' and not null. Only the four digits survive.
  const root = (doc as unknown as Document).documentElement;
  const referenceId = (root && typeof root.getAttribute === 'function' ? root.getAttribute('referenceId') : null) || '';

  const photo = text(doc, 'Pht');

  return {
    aadhaarMaskedId: referenceId !== '' ? maskAadhaarReferenceId(referenceId) : maskAadhaarUid(attr(doc, 'UidData', 'uid')),
    name,
    dob,
    // A handle the consumer (3.3b) may persist under its PII policy. Empty when no photo.
    photoUrl: photo ? `data:image/jpeg;base64,${photo}` : '',
    verificationStrength: 'aadhaar_kyc',
  };
}
