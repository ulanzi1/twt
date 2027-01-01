// packages/contracts/src/kyc/identity-document-storage.ts
//
// The uploaded identity photos' object-store port (Story 3.16, DL1 / DL6; author-commit `2026-11-29-532`). ONE port per
// purpose (the 6.5 / memorial pattern): this browser-safe interface here, the in-memory / local-fs / gcs adapters in
// `platform-adapters/src/identity-document-storage/`. Bytes are `Uint8Array`.
//
// O2 (answered 2026-11-29, "Plain bytes + signed URLs"): the JPEG is stored AS IS (metadata stripped by the API first) in its
// OWN private bucket, under the provider's at-rest encryption. Staff read a photo ONLY through a 300 s signed link, handed out
// one AUDITED read at a time (the audit line is written BEFORE the link — the caller's job). The object carries its own
// `Cache-Control: private, no-store` so a browser does not keep the image. The key is server-minted and Tier-1 in the DB, and is
// ⛔ ever sent to a client as a key — but it is ⛔ opaque (code review R24): it is `pariwar/<id>/identity-documents/<member>/<document>`,
// rebuildable from the row's own plaintext ids, and it is the object's name inside every signed URL staff receive. ⚠ Deleting the object is final only because the bucket's soft-delete retention is ZERO and versioning
// is OFF (Row 61 (g)).

export interface IdentityDocumentStorage {
  /** Store `bytes` at `key` with `Content-Type` and `Cache-Control: private, no-store` (`IDENTITY_DOCUMENT_OBJECT_METADATA`). */
  put: (key: string, bytes: Uint8Array, opts: { contentType: 'image/jpeg' }) => Promise<void>; // ⚠ a property, ⛔ a method: see `CheckedOnly` (apps/api lib/scan-upload.ts)
  /** A time-limited signed read URL for `key` — the private bucket's only read path (`IDENTITY_DOCUMENT_URL_TTL_SECONDS`). */
  signedReadUrl(key: string, ttlSeconds: number): Promise<string>;
  /** Delete `key`. Deleting a key that is already gone is NOT an error (a retried sweep must be idempotent). */
  delete(key: string): Promise<void>;
  /** The stored bytes of `key`, or `null` when no object is there. ⛔ Served to anyone — tests and the sweep's checks only. */
  getBytes(key: string): Promise<Uint8Array | null>;
}

/** The signed link's lifetime (DL6 — 300 s, the memorial precedent). */
export const IDENTITY_DOCUMENT_URL_TTL_SECONDS = 300;

/** The object's own metadata (DL6) — every adapter sets exactly these on `put`. */
export const IDENTITY_DOCUMENT_OBJECT_METADATA = {
  contentType: 'image/jpeg',
  cacheControl: 'private, no-store',
} as const;
