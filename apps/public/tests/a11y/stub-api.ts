// Story 11b.8 (Task 3.2; AC2; DL3) — the STUB API the `a11y-axe` job renders the API-backed public pages against.
//
// ⭐ API-backed routes ONLY: `/members` (member-directory), `/sahyog` (sahyog-drive) and `/sahyog-vivran/[driveToken]`
// (incl. its `memorial-photo` proxy). The DB-backed routes read Postgres and are seeded by `seed-db.ts`.
// ⭐ Started IN THE SPEC'S `beforeAll` (`axe.pw.ts`), ⛔ never as a CI step — so the state it answers with is set in-process.
// ⭐ Every body is TYPED from `@twt/contracts` AND parsed by the contract's own zod schema before it is sent: a fixture that
//   drifts from the wire shape fails LOUDLY here (`errors`), ⛔ never as a page that quietly renders its outage state. The
//   pages' own guards (`isDirectoryResponse`, `isSahyogDriveResponse`, `isSahyogVivranResponse` in `src/lib/*.server.ts`) are
//   module-local; every populated case in `routes.ts` asserts the page reached its NON-outage state, which is the proof the
//   body passed them.
// ⭐ `page` / `limit` are HONOURED (a real slice of the fixture rows, the real `total`), as the API does. Vivran forwards `limit`
//   only when the visitor supplied one ⇒ the stub defaults it to 50, as the API does (`dynamic-html-weight.mjs`'s lesson).
// ⭐ `requests` records every call, so a case can prove the page CONSUMED the stub (⛔ a page that never called it would
//   render an outage and still be "scanned").
// ⛔ Synthetic data only — the fixtures live in `routes.ts`; ⛔ no real member, contributor or nominee data (AC12).

import { createServer, type Server } from 'node:http';

// ⚠ The `public-pages` entry, ⛔ the package root: the root re-exports `app-links/paths.ts`, which imports a JSON file with no
// import attribute — fine under Vite / `tsx`, `ERR_IMPORT_ATTRIBUTE_MISSING` under Playwright's Node ESM loader. The
// `public-pages` modules import only `zod`, `yaml` and each other (`@twt/contracts` has no `exports` map ⇒ the deep path
// resolves; `apps/api/tests` deep-import the same way).

import {
  PublicDirectoryResponse,
  PublicInMemoriamResponse,
  type PublicInMemoriamEntry,
  PublicSahyogDriveResponse,
  PublicSahyogVivranResponse,
  type PublicDirectoryEntry,
  type PublicSahyogDriveEntry,
  type PublicSahyogVivranContributor,
  type PublicSahyogVivranEntry,
} from '@twt/contracts/src/public-pages/index.ts';

/** A list endpoint's state: rows the stub pages through, or a bare HTTP status (an outage or an API refusal). */
export type ListState<Row> = { readonly kind: 'rows'; readonly rows: readonly Row[] } | { readonly kind: 'status'; readonly status: number };

/** One Vivran drive the stub can serve, keyed by its public token; or a bare status for that token. */
export type VivranFixture =
  | { readonly kind: 'drive'; readonly drive: PublicSahyogVivranEntry; readonly contributors: readonly PublicSahyogVivranContributor[] }
  | { readonly kind: 'status'; readonly status: number };

/** The mutable per-case state (the precedent's `memorialState`): `/members` and `/sahyog` read it on every request. */
export interface StubState {
  directory: ListState<PublicDirectoryEntry>;
  drive: ListState<PublicSahyogDriveEntry>;
  /** Story 11b.6 — the In Memoriam roll (`/in-memoriam`). */
  memoriam: ListState<PublicInMemoriamEntry>;
}

export type StubEndpoint = 'directory' | 'drive' | 'vivran' | 'memorial-photo' | 'memoriam';

export interface StubApi {
  readonly origin: string;
  readonly state: StubState;
  /** Every request, in order: which endpoint and the raw URL. Cleared by the spec before each case. */
  readonly requests: { endpoint: StubEndpoint | 'unknown'; url: string }[];
  /** Fixture bodies the contract schema REFUSED — each one is a defect in `routes.ts`, and the spec fails on any. */
  readonly errors: string[];
  close(): Promise<void>;
}

/** The API's own default for a Vivran request that carries no `limit` (`PUBLIC_SURFACE_PAGE_SIZE_CAP`). */
export const VIVRAN_DEFAULT_LIMIT = 50;

/**
 * A real, decodable 1×1 JPEG (134 bytes; checked with `sips`). ⚠ The precedent's 14-byte SOI/APP0/EOI stub is a valid
 * response but ⛔ not a decodable image — a browser draws it as a broken image. Here the browser really renders the photo.
 */
export const MEMORIAL_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);

function positiveInt(raw: string | null, fallback: number): number {
  if (raw === null) return fallback;
  return /^[1-9][0-9]*$/.test(raw) ? Number(raw) : fallback;
}

function slice<Row>(rows: readonly Row[], page: number, limit: number): Row[] {
  return rows.slice((page - 1) * limit, page * limit);
}

/** Start the stub on an ephemeral port. `vivran` is fixed for the run (its state is encoded in the drive token). */
export async function startStubApi(vivran: ReadonlyMap<string, VivranFixture>): Promise<StubApi> {
  const state: StubState = { directory: { kind: 'rows', rows: [] }, drive: { kind: 'rows', rows: [] }, memoriam: { kind: 'rows', rows: [] } };
  const requests: StubApi['requests'] = [];
  const errors: string[] = [];

  const server: Server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://stub.invalid');
    const json = (status: number, body: unknown): void => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const bare = (status: number): void => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end('{}');
    };
    // The contract schema is the gate on every body the stub sends: a refusal is recorded AND answered 500, so the page
    // shows its outage state and the case that expected a populated state fails on its own assertion as well.
    const send = (schema: { safeParse: (v: unknown) => { success: boolean; error?: { message: string } } }, body: unknown, what: string): void => {
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        errors.push(`${what}: the contract schema refused the stub body — ${parsed.error?.message ?? 'unknown'}`);
        return bare(500);
      }
      json(200, body);
    };

    const page = positiveInt(url.searchParams.get('page'), 1);
    const path = url.pathname;

    if (/\/public-pages\/member-directory$/.test(path)) {
      requests.push({ endpoint: 'directory', url: req.url ?? '' });
      const s = state.directory;
      if (s.kind === 'status') return bare(s.status);
      const limit = positiveInt(url.searchParams.get('limit'), 25);
      const body: PublicDirectoryResponse = { items: slice(s.rows, page, limit), page, limit, total: s.rows.length };
      return send(PublicDirectoryResponse, body, 'member-directory');
    }

    if (/\/public-pages\/sahyog-drive$/.test(path)) {
      requests.push({ endpoint: 'drive', url: req.url ?? '' });
      const s = state.drive;
      if (s.kind === 'status') return bare(s.status);
      const limit = positiveInt(url.searchParams.get('limit'), 25);
      const body: PublicSahyogDriveResponse = { items: slice(s.rows, page, limit), page, limit, total: s.rows.length };
      return send(PublicSahyogDriveResponse, body, 'sahyog-drive');
    }

    // ⭐ Story 11b.6 — the In Memoriam roll: `{ items, hasMore }` (⛔ no total), validated by its own contract like the others.
    if (/\/public-pages\/in-memoriam$/.test(path)) {
      requests.push({ endpoint: 'memoriam', url: req.url ?? '' });
      const s = state.memoriam;
      if (s.kind === 'status') return bare(s.status);
      const limit = positiveInt(url.searchParams.get('limit'), 25);
      const body: PublicInMemoriamResponse = { items: slice(s.rows, page, limit), hasMore: page * limit < s.rows.length };
      return send(PublicInMemoriamResponse, body, 'in-memoriam');
    }

    const photo = /\/public-pages\/sahyog-vivran\/([^/]+)\/memorial-photo$/.exec(path);
    if (photo !== null) {
      requests.push({ endpoint: 'memorial-photo', url: req.url ?? '' });
      const fixture = vivran.get(decodeURIComponent(photo[1] ?? ''));
      if (fixture?.kind !== 'drive' || fixture.drive.familyMemorial?.photo == null) {
        res.writeHead(404);
        return res.end();
      }
      res.writeHead(200, { 'content-type': 'image/jpeg' });
      return res.end(MEMORIAL_JPEG);
    }

    const detail = /\/public-pages\/sahyog-vivran\/([^/]+)$/.exec(path);
    if (detail !== null) {
      requests.push({ endpoint: 'vivran', url: req.url ?? '' });
      const fixture = vivran.get(decodeURIComponent(detail[1] ?? ''));
      if (fixture === undefined) return bare(404);
      if (fixture.kind === 'status') return bare(fixture.status);
      const limit = positiveInt(url.searchParams.get('limit'), VIVRAN_DEFAULT_LIMIT);
      const body: PublicSahyogVivranResponse = {
        drive: fixture.drive,
        items: slice(fixture.contributors, page, limit),
        page,
        limit,
        total: fixture.contributors.length,
      };
      return send(PublicSahyogVivranResponse, body, `sahyog-vivran/${detail[1] ?? ''}`);
    }

    requests.push({ endpoint: 'unknown', url: req.url ?? '' });
    errors.push(`the stub was asked for an endpoint it does not serve: ${req.method ?? 'GET'} ${req.url ?? ''}`);
    bare(404);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

  return {
    origin,
    state,
    requests,
    errors,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
