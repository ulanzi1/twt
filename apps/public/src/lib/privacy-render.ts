// The `/privacy` page's display logic — Story 2.9 (Task 2; AC 1 to 3; `2027-01-01-775`).
//
// The published text is two files of this app, `src/privacy-policy/v<N>.hi.markdown` and `v<N>.en.markdown`, added when counsel has
// approved them (DL1 A). The version is the number in the file's NAME and stands nowhere else. ⛔ Never `.md`: CI calls a change of
// `.md` files documentation and does not run, so the text would be published unchecked. What a policy file may hold is checked by
// `tests/privacy-policy-check.ts`; how one is published is in `docs/legal-corpus-location.md`.
//
// ⛔ WHILE IT RUNS this module imports nothing but `./surface-fields.js`: the `a11y-axe` job loads it (`tests/a11y/routes.ts`), and
// Playwright's loader breaks on `@twt/i18n` and on the root of `@twt/contracts`. Types may be imported. That is also why the
// `import.meta.glob` over the folder stands in `privacy.astro`: vitest and Playwright run without Astro's markdown.

import { deriveFieldIds, type FieldIdMapping } from './surface-fields.js';

/** The languages a version must have, both of them (DL2 A). */
export type PolicyLanguage = 'hi' | 'en';

/** One complete version: its number, and the name of each language's file as it was given. */
export interface PickedPolicy {
  readonly version: number;
  readonly files: Readonly<Record<PolicyLanguage, string>>;
}

/** `v<N>.<language>.markdown`, with or without a path before it. ⛔ `v01`: one version has one name. */
const POLICY_FILE = /^(?:.*\/)?v([1-9]\d*)\.(hi|en)\.markdown$/;

/** The version and language a file's name says, or `null` when it is not a policy file's name. */
export function parsePolicyFileName(name: string): { version: number; language: PolicyLanguage } | null {
  const m = POLICY_FILE.exec(name);
  return m ? { version: Number(m[1]), language: m[2] as PolicyLanguage } : null;
}

/** From the names alone: the highest version that has both languages, or none. Any other name is passed over. */
export function pickPolicy(fileNames: readonly string[]): PickedPolicy | null {
  const versions = new Map<number, Partial<Record<PolicyLanguage, string>>>();
  for (const name of fileNames) {
    const parsed = parsePolicyFileName(name);
    if (parsed) versions.set(parsed.version, { ...versions.get(parsed.version), [parsed.language]: name });
  }
  let picked: PickedPolicy | null = null;
  for (const [version, { hi, en }] of versions) {
    if (hi !== undefined && en !== undefined && (picked === null || version > picked.version)) picked = { version, files: { hi, en } };
  }
  return picked;
}

/** Caller-supplied display strings (i18n in `privacy.astro`; fixed in the tests). */
export interface PrivacyRenderLabels {
  versionLabel: string;
  effectiveLabel: string;
  emptyTitle: string;
  emptyBody: string;
}

export interface PrivacyRenderModel {
  hasContent: boolean;
  /** The file whose text the page shows, or `null` before publication. */
  bodyFile: string | null;
  version: number | null;
  /** `DD-MM-YYYY`, Latin digits in both languages. */
  effective: string | null;
  labels: PrivacyRenderLabels;
}

/** `2027-05-01` → `01-05-2027`. Anything else is a file the checks refuse (an unquoted date reaches the page as a timestamp), so it throws. */
function formatEffective(value: unknown, file: string): string {
  const m = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) throw new Error(`${file}: "effective" must be a quoted date, "YYYY-MM-DD"`);
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** `effectiveByFile`: every file in the folder, with the `effective` its top part holds. */
export function buildPrivacyRenderModel(
  effectiveByFile: Readonly<Record<string, unknown>>,
  language: PolicyLanguage,
  labels: PrivacyRenderLabels,
): PrivacyRenderModel {
  const policy = pickPolicy(Object.keys(effectiveByFile));
  if (!policy) return { hasContent: false, bodyFile: null, version: null, effective: null, labels };
  const bodyFile = policy.files[language];
  return { hasContent: true, bodyFile, version: policy.version, effective: formatEffective(effectiveByFile[bodyFile], bodyFile), labels };
}

/** HTML-escape a display string before it enters rendered markup. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The empty section, or the version and date. The policy text itself is ⛔ not in it: `privacy.astro` renders the file below this. */
export function renderPrivacyHtml(model: PrivacyRenderModel): string {
  const { labels } = model;
  if (!model.hasContent) {
    return (
      `<section class="privacy-empty">` +
      `<h2 class="privacy-empty__title">${escapeHtml(labels.emptyTitle)}</h2>` +
      `<p>${escapeHtml(labels.emptyBody)}</p>` +
      `</section>`
    );
  }
  return (
    `<dl class="privacy-meta">` +
    `<div><dt>${escapeHtml(labels.versionLabel)}</dt><dd>${model.version}</dd></div>` +
    `<div><dt>${escapeHtml(labels.effectiveLabel)}</dt><dd>${escapeHtml(model.effective ?? '')}</dd></div>` +
    `</dl>`
  );
}

const PRIVACY_FIELD_IDS: FieldIdMapping<PrivacyRenderModel> = {
  bodyFile: 'privacy_body', // the model names the file; the page renders its text
  version: 'privacy_version',
  effective: 'privacy_effective',
  hasContent: null, // which branch renders
  labels: null, // fixed wording, never record data
};

/** The `/privacy` field-id set, derived from the model the page renders. */
export function privacySurfaceFieldIds(model: PrivacyRenderModel): string[] {
  return deriveFieldIds(model, PRIVACY_FIELD_IDS);
}
