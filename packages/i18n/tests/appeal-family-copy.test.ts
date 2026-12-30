// Story 6.43 (AC14) — the family's lines on its review. The two ruled ones are the Panel's own words (`2026-12-28-699` items 3 and 4, Trustee-ratified), byte for byte;
// the other nine are the author's, approved with their Hindi (`2026-12-30-734` item 13). ⛔ Change a word here without a new decision.

import { describe, expect, it } from 'vitest';

import en from '../locales/en/claim.json' with { type: 'json' };
import hi from '../locales/hi/claim.json' with { type: 'json' };

const WORDS = {
  'appeal.tell_why': [
    'If you wish, tell us why you think this was a mistake. You do not have to.',
    'यदि आप चाहें, तो हमें बताएँ कि आपको ऐसा क्यों लगता है कि यह भूल थी। यह बताना ज़रूरी नहीं है।',
  ],
  'appeal.send_paper': [
    'If you have a paper that may help, you can send it here. Please do not send an Aadhaar card.',
    'यदि आपके पास कोई ऐसा कागज़ है जिससे मदद मिल सकती है, तो आप उसे यहाँ भेज सकते हैं। कृपया आधार कार्ड न भेजें।',
  ],
  'appeal.words_send': ['Send', 'भेजें'],
  'appeal.words_limit': ['Up to {max} characters.', 'अधिकतम {max} अक्षर।'],
  'appeal.words_received': ['We have received what you wrote.', 'आपने जो लिखा है, वह हमें मिल गया है।'],
  'appeal.paper_received': ['We have received the paper.', 'कागज़ हमें मिल गया है।'],
  'appeal.last_sent': ['You last sent something on {date}.', 'आपने पिछली बार {date} को कुछ भेजा था।'],
  'appeal.add_failed': ['This did not go through. Please try again, or call us.', 'यह नहीं भेजा जा सका। कृपया फिर से कोशिश करें, या हमें कॉल करें।'],
  'appeal.paper_not_readable': ['We could not open this file. Please send a photo or a PDF.', 'हम यह फ़ाइल नहीं खोल सके। कृपया फ़ोटो या PDF भेजें।'],
  'appeal.paper_too_large': ['This file is too large. Please send a smaller one.', 'यह फ़ाइल बहुत बड़ी है। कृपया छोटी फ़ाइल भेजें।'],
  'appeal.add_full': ['We cannot take more here. If there is more to tell us, please call us.', 'यहाँ इससे अधिक नहीं भेजा जा सकता। यदि कुछ और बताना हो, तो कृपया हमें कॉल करें।'],
} as const;

describe('Story 6.43 — the family’s lines', () => {
  it.each(Object.entries(WORDS))('%s, in both languages', (key, [english, hindi]) => {
    expect((en as Record<string, string>)[key]).toBe(english);
    expect((hi as Record<string, string>)[key]).toBe(hindi);
  });
});
