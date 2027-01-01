// Story 2.9 (Task 1; AC 1, 8, 9; `2027-01-01-775` DL6) — the approved words W1 to W7, letter for letter, and W1 the same on the page and in the app.

import { describe, expect, it } from 'vitest';

import { t } from '../src/index.js';

const WORDS = {
  en: {
    'privacy:page_title': 'Privacy Policy',
    'privacy:page_intro': 'How the Trust collects, uses and protects your personal information.',
    'privacy:version_label': 'Version',
    'privacy:effective_label': 'In effect from',
    'privacy:empty_title': 'The Privacy Policy is not published yet',
    'privacy:empty_body': 'Please check back soon.',
    'common:privacy.link': 'Privacy Policy: how we use your information',
  },
  hi: {
    'privacy:page_title': 'गोपनीयता नीति',
    'privacy:page_intro': 'ट्रस्ट आपकी व्यक्तिगत जानकारी कैसे लेता, उपयोग करता और सुरक्षित रखता है।',
    'privacy:version_label': 'संस्करण',
    'privacy:effective_label': 'इस तिथि से प्रभावी',
    'privacy:empty_title': 'गोपनीयता नीति अभी प्रकाशित नहीं हुई है',
    'privacy:empty_body': 'कृपया जल्द ही फिर से देखें।',
    'common:privacy.link': 'गोपनीयता नीति: हम आपकी जानकारी का उपयोग कैसे करते हैं',
  },
} as const;

describe.each(['en', 'hi'] as const)('the Privacy Policy’s words [%s]', (locale) => {
  const say = (id: string): string => {
    const [namespace, key] = id.split(':') as [string, string];
    return t(key, undefined, { locale, namespace });
  };

  it.each(Object.entries(WORDS[locale]))('%s', (id, text) => expect(say(id)).toBe(text));

  it('the app’s title is the page’s title', () => expect(say('common:privacy.title')).toBe(say('privacy:page_title')));
});
