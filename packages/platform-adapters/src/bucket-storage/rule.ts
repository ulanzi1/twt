// The rule itself, apart from the kinds of upload (./resolve.ts) — the ID photos (../identity-document-storage/resolve.ts) use it too.

export type BucketStorageEnv = Readonly<Record<string, string | undefined>>;

/** The api's config lower-cases `NODE_ENV`, so `Production` is production there — and must be here (Story 3.16, patch review F4a). */
export const isProduction = (env: BucketStorageEnv): boolean => env['NODE_ENV']?.trim().toLowerCase() === 'production';

/** The bucket's name, or `undefined`. A name of blanks only is ⛔ a bucket: Google's store for `" "` would fail later, and without a word (R40). */
const bucketOf = (env: BucketStorageEnv, setting: string): string | undefined => env[setting]?.trim() || undefined;

/** `true` when a production process has no bucket for this kind of upload. */
export function bucketIsUnconfigured(env: BucketStorageEnv, setting: string): boolean {
  return bucketOf(env, setting) === undefined && isProduction(env);
}

export interface BucketStores<Storage> {
  readonly google: (opts: { bucketName: string; projectId?: string }) => Storage;
  readonly localDisk: () => Storage;
  /** Every method of the port, written out, each one refusing. */
  readonly refusing: Storage;
}

export function resolveBucketStorage<Storage>(env: BucketStorageEnv, setting: string, stores: BucketStores<Storage>): Storage {
  const bucketName = bucketOf(env, setting);
  if (bucketName !== undefined) {
    const projectId = env['GOOGLE_CLOUD_PROJECT']?.trim(); // a blank project is no project (Story 3.16, S9)
    return stores.google({ bucketName, ...(projectId ? { projectId } : {}) });
  }
  return isProduction(env) ? stores.refusing : stores.localDisk();
}
