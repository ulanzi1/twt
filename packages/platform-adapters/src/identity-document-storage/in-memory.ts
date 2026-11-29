// In-memory IdentityDocumentStorage — Story 3.16. Tests only: records the bytes AND the metadata `put` set (AC 9 pins
// `Cache-Control: private, no-store` on the fake), counts signed-URL issues and their TTLs, and can be told to fail.

import { IDENTITY_DOCUMENT_OBJECT_METADATA, type IdentityDocumentStorage } from '@twt/contracts';

export interface InMemoryIdentityDocumentStorage extends IdentityDocumentStorage {
  /** The stored objects (key → bytes + the metadata `put` set). */
  readonly store: Map<string, { bytes: Uint8Array; contentType: string; cacheControl: string }>;
  /** Every `signedReadUrl` call, in order (AC 9 — a failed audit must mint NO link; the TTL is pinned). */
  readonly signedUrlCalls: { key: string; ttlSeconds: number }[];
  /** Every `delete` call, in order. */
  readonly deleteCalls: string[];
  /** Test switches: make the next calls of a method throw. */
  readonly fail: { put: boolean; delete: boolean; signedReadUrl: boolean };
}

export function createInMemoryIdentityDocumentStorage(): InMemoryIdentityDocumentStorage {
  const store = new Map<string, { bytes: Uint8Array; contentType: string; cacheControl: string }>();
  const signedUrlCalls: { key: string; ttlSeconds: number }[] = [];
  const deleteCalls: string[] = [];
  const fail = { put: false, delete: false, signedReadUrl: false };
  return {
    store,
    signedUrlCalls,
    deleteCalls,
    fail,
    async put(key, bytes, opts) {
      if (fail.put) throw new Error('[in-memory identity-document storage] put failed (test switch)');
      store.set(key, { bytes, contentType: opts.contentType, cacheControl: IDENTITY_DOCUMENT_OBJECT_METADATA.cacheControl });
    },
    async signedReadUrl(key, ttlSeconds) {
      if (fail.signedReadUrl) throw new Error('[in-memory identity-document storage] signedReadUrl failed (test switch)');
      signedUrlCalls.push({ key, ttlSeconds });
      return `memory://identity-documents/${encodeURIComponent(key)}?ttl=${ttlSeconds}`;
    },
    async delete(key) {
      deleteCalls.push(key);
      if (fail.delete) throw new Error('[in-memory identity-document storage] delete failed (test switch)');
      store.delete(key);
    },
    async getBytes(key) {
      return store.get(key)?.bytes ?? null;
    },
  };
}
