// THE app-link code generator — 12 base62 characters from the CSPRNG (the app-link grammar, `2026-10-10-312` AL2:
// `<origin><path>?c=<code>`). ONE generator, two consumers: the neighbours' request (`claim/peer-mesh-request.ts`
// `generatePeerRequestLinkCode`, Story 6.27c — it lived there until its second consumer existed) and a member's invite link
// (`member/invite-link.ts`, Story 13.7). ⛔ A credential; ⛔ ever logged.
//
// ⚠ A LEAF: this file imports ONLY `node:crypto` — both `claim/` and `member/` import it ([[project_type_only_import_cycle_trap]]).

import { randomBytes } from 'node:crypto';

const APP_LINK_CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const APP_LINK_CODE_LENGTH = 12;

/** A fresh code; modulo bias avoided by rejection sampling (the telegram-opt-in precedent). */
export function generateAppLinkCode(): string {
  const limit = Math.floor(256 / APP_LINK_CODE_ALPHABET.length) * APP_LINK_CODE_ALPHABET.length;
  let code = '';
  while (code.length < APP_LINK_CODE_LENGTH) {
    for (const b of randomBytes(APP_LINK_CODE_LENGTH * 2)) {
      if (code.length >= APP_LINK_CODE_LENGTH) break;
      if (b < limit) code += APP_LINK_CODE_ALPHABET[b % APP_LINK_CODE_ALPHABET.length];
    }
  }
  return code;
}
