// Story 7.23 (AC7) — which safety scan a process uses, and the two stand-ins.

import { describe, expect, it } from 'vitest';

import { createNoOpFileScanner, createRejectingFileScanner } from '../../src/statement-scanner/no-op.js';
import { resolveFileScanner, type FileScannerEnv } from '../../src/statement-scanner/resolve.js';

const FILE = new Uint8Array([1]);
function resolved(env: FileScannerEnv) {
  const lines: string[] = [];
  return { scanner: resolveFileScanner(env, (line) => lines.push(line)), lines };
}

describe('resolveFileScanner', () => {
  it.each([{ NODE_ENV: 'production' }, { NODE_ENV: ' Production ' }, { NODE_ENV: 'production', FILE_SCANNER_ADDRESS: '' }, { NODE_ENV: 'production', FILE_SCANNER_ADDRESS: '  ' }])(
    '⛔ production without the address: one line that names the setting, and no file is ever called clean (%j)',
    async (env) => {
      const { scanner, lines } = resolved(env);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain('FILE_SCANNER_ADDRESS is NOT set in production');
      await expect(scanner.scan(FILE)).rejects.toThrow('FILE_SCANNER_ADDRESS is not set');
      // Returned from an async function it must stay itself (a `Proxy` that refuses `then` would not).
      await expect((async () => scanner)()).resolves.toBe(scanner);
    },
  );

  it.each([{}, { NODE_ENV: 'development' }, { NODE_ENV: 'test', FILE_SCANNER_ADDRESS: '' }])('elsewhere without the address every file passes, without a line (%j)', async (env) => {
    const { scanner, lines } = resolved(env);
    expect(await scanner.scan(FILE)).toEqual({ outcome: 'clean' });
    expect(lines).toEqual([]);
  });

  it.each(['development', 'production'])('with an address (%s) it is asked, and nothing passes unasked', async (NODE_ENV) => {
    const { scanner, lines } = resolved({ NODE_ENV, FILE_SCANNER_ADDRESS: ' 127.0.0.1:1 ' });
    expect(lines).toEqual([]);
    await expect(scanner.scan(FILE)).rejects.toThrow(/127\.0\.0\.1:1/);
  });

  it.each(['clamav', 'clamav:', ':3310', 'clamav:0', 'clamav:65536', 'clamav:33a', 'http://clamav:3310', 'clamav:3310/x', 'clam av:3310', 'a:b:3310', '-x:3310'])(
    '⛔ "%s" stops the start and names the setting',
    (FILE_SCANNER_ADDRESS) => {
      for (const NODE_ENV of ['production', 'development']) expect(() => resolved({ NODE_ENV, FILE_SCANNER_ADDRESS })).toThrow('FILE_SCANNER_ADDRESS must be host:port');
    },
  );
});

describe('the stand-ins', () => {
  it('one lets everything pass', async () => {
    expect(await createNoOpFileScanner().scan(FILE)).toEqual({ outcome: 'clean' });
  });
  it('one refuses everything, or what a test picks', async () => {
    expect(await createRejectingFileScanner().scan(FILE)).toEqual({ outcome: 'refused', reason: 'harmful', signature: 'Test-Signature' });
    const picky = createRejectingFileScanner({ reason: 'macros', signature: 'S', flagIf: (bytes) => bytes.length > 2 });
    expect(await picky.scan(new Uint8Array([1, 2]))).toEqual({ outcome: 'clean' });
    expect(await picky.scan(new Uint8Array([1, 2, 3]))).toEqual({ outcome: 'refused', reason: 'macros', signature: 'S' });
  });
});
