// Story 7.23 (AC2, AC3) — the safety scan cannot be forgotten, read from the source. The compiler refuses plain bytes in the six upload stores; what it cannot
// see is a CAST, a second maker of `CheckedBytes`, a file the server "made" that a person sent, or a door without a test.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  BankStatementStorage,
  ClaimDocumentStorage,
  HelpdeskAttachmentStorage,
  IdentityDocumentStorage,
  MemorialPhotoStorage,
  SelfVerifyScreenshotStorage,
} from '@twt/contracts';
import { describe, expect, it } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import type { CheckedBytes } from '../../src/lib/scan-upload.js';
import { stripComments } from './_strip-comments.js';

const SRC = fileURLToPath(new URL('../../src', import.meta.url));
const TESTS = fileURLToPath(new URL('../integration', import.meta.url));
const STEP = 'lib/scan-upload.ts';

const filesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesIn(join(dir, entry.name)) : entry.name.endsWith('.ts') ? [join(dir, entry.name)] : []));
const read = (dir: string) => filesIn(dir).map((file) => ({ file: relative(dir, file), code: stripComments(readFileSync(file, 'utf8')) }));
const source = read(SRC);
const elsewhere = source.filter(({ file }) => file !== STEP);
const filesWith = (pattern: RegExp): string[] => elsewhere.filter(({ code }) => pattern.test(code)).map(({ file }) => file);

/** The doors of AC2 and the file each stands in. `madeByServer` has one caller: the darkened copy. */
const DOORS: Readonly<Record<string, string>> = {
  claim_paper: 'modules/claims/claims.documents.handlers.ts',
  succession_paper: 'modules/claims/claims.succession.handlers.ts',
  appeal_paper: 'modules/claims/claims.appeal-family.handlers.ts',
  inspection_photo: 'modules/claims/claims.ground-inspection.handlers.ts',
  helpdesk_file: 'modules/helpdesk/member-handlers.ts',
  identity_photo: 'modules/kyc-documents/handlers.ts',
  draft_identity_photo: 'modules/field-worker-self/registration-photos.ts',
  memorial_photo: 'modules/memorial/handlers.ts',
};
const LETTERS = ['correction_letter', 'closure_letter', 'certificate_letter'];

describe('only the one step makes bytes that may be stored', () => {
  it('⛔ no cast to CheckedBytes, and none that could hide one at a `put`', () => {
    expect(filesWith(/\bas\s+(?:unknown\s+as\s+)?(?:\w+\.)*CheckedBytes\b|<\s*CheckedBytes\s*>\s*[\w(]/)).toEqual([]);
    for (const { file, code } of elsewhere) {
      for (const [put] of code.matchAll(/Storage\s*\.put\([^;]*;/g)) expect(put, file).not.toMatch(/\bas\b/);
    }
  });
  it('the darkened copy is the one thing the server makes itself', () => {
    expect(filesWith(/\bmadeByServer\(/)).toEqual(['modules/claims/claims.appeal-family.handlers.ts']);
    const { code } = source.find(({ file }) => file.endsWith('claims.appeal-family.handlers.ts'))!;
    expect(code.match(/\bmadeByServer\(/g)).toHaveLength(1);
    expect(code).toMatch(/madeByServer\(await darkenPaper\(/);
  });
  it('⛔ nobody else asks the scanner', () => {
    expect(filesWith(/fileScanner\s*\.scan|fileScannerCall\s*\.run/)).toEqual([]);
  });
  it('the process gets its scanner by the one rule; the stand-in that lets everything pass is built nowhere in the api (AC7)', () => {
    expect(source.find(({ file }) => file === 'deps.ts')!.code).toMatch(/fileScanner: resolveFileScanner\(process\.env, reportUnconfigured\),\s*fileScannerCall: createFileScannerCall\(\),/);
    expect(filesWith(/createNoOpFileScanner|createRejectingFileScanner/)).toEqual([]);
    expect(filesWith(/createFileScannerCall\(/)).toEqual(['deps.ts']);
  });
  it('the compiler refuses plain bytes in every upload store, and a copy of checked ones', () => {
    const put = (deps: AppDeps, plain: Uint8Array, checked: CheckedBytes, o: { contentType: string }): void => {
      void deps.claimDocumentStorage.put('k', checked, o);
      // @ts-expect-error plain bytes
      void deps.claimDocumentStorage.put('k', plain, o);
      // @ts-expect-error a copy of checked bytes
      void deps.claimDocumentStorage.put('k', new Uint8Array(checked), o);
      // @ts-expect-error plain bytes
      void deps.bankStatementStorage.put('k', plain, o);
      // @ts-expect-error plain bytes
      void deps.selfVerifyScreenshotStorage.put('k', plain, o);
      // @ts-expect-error plain bytes
      void deps.helpdeskAttachmentStorage.put('k', plain, o);
      // @ts-expect-error plain bytes
      void deps.memorialPhotoStorage.put('k', plain, o);
      // @ts-expect-error plain bytes
      void deps.identityDocumentStorage.put('k', plain, { contentType: 'image/jpeg' });
      // @ts-expect-error a content type the identity store does not take
      void deps.identityDocumentStorage.put('k', checked, { contentType: 'application/pdf' });
    };
    expect(put).toBeTypeOf('function'); // asked by `pnpm typecheck`
  });
  it('⛔ nor may a checked store be handed on as its plain port, where any bytes could be put', () => {
    type HandedOn<Store, Port> = Store extends Port ? true : false;
    // Each is `false`, or `pnpm typecheck` fails: a port whose `put` is a method again would accept the store.
    const handedOn: [
      HandedOn<AppDeps['claimDocumentStorage'], ClaimDocumentStorage>,
      HandedOn<AppDeps['bankStatementStorage'], BankStatementStorage>,
      HandedOn<AppDeps['selfVerifyScreenshotStorage'], SelfVerifyScreenshotStorage>,
      HandedOn<AppDeps['helpdeskAttachmentStorage'], HelpdeskAttachmentStorage>,
      HandedOn<AppDeps['memorialPhotoStorage'], MemorialPhotoStorage>,
      HandedOn<AppDeps['identityDocumentStorage'], IdentityDocumentStorage>,
    ] = [false, false, false, false, false, false];
    expect(handedOn).not.toContain(true);
  });
});

describe('every door (AC2)', () => {
  it('each name is used in its own file, and there are no others', () => {
    const used = elsewhere.flatMap(({ file, code }) => [...code.matchAll(/uploadDoor\(\s*'([a-z_]+)'/g)].map(([, name]) => [name!, file]));
    expect(Object.fromEntries(used)).toEqual(DOORS);
    expect(used).toHaveLength(Object.keys(DOORS).length);
    const names = /export type UploadDoorName =([^;]+);/.exec(source.find(({ file }) => file === STEP)!.code)![1]!;
    expect([...names.matchAll(/'([a-z_]+)'/g)].map(([, name]) => name).sort()).toEqual([...Object.keys(DOORS), ...LETTERS].sort());
  });
  it('each one, and the two with event types of their own, is walked by the shared contract against a live database', () => {
    const specs = read(TESTS).filter(({ code }) => code.includes('expectScannedBeforeStored({'));
    const all = specs.map(({ code }) => code).join('\n');
    for (const name of [...Object.keys(DOORS), ...LETTERS]) expect(all, name).toMatch(new RegExp(`at: ['\`][^'\`]*upload:${name}['\`]`));
    for (const own of ['statement-pool:', 'self-verify-pool:']) expect(all).toContain(`const at = \`${own}`);
  });
});
