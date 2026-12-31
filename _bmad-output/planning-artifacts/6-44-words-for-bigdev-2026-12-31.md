# Story 6.44: the words, for BigDev to read

**Status: Parts 0 to 2 APPROVED by BigDev 2026-12-31, both languages (*"approved"*, `2026-12-31-769`). Parts 3 to 5 RULED as proposed (`2026-12-31-770`, Q1 A, Q2 A, Q3 A). The whole file may be built.** Written 2026-12-31 by the create-story session. ⛔ Reword: a changed word needs a new reading. Text 62's reading counts as its review (`2026-12-31-768` item 15). The Hindi was written by the session, except in Part 0. "Today" was read from the locale files at `976855e96`. Counts are English words, today → proposed.

**The rule used.** Where a text stands alone (a text message, a page title, a first mention) it says *"request for support"* / *"सहायता का अनुरोध"*. After that, *"request"* / *"अनुरोध"*. "Claimant" becomes *"the person making this request"*. Texts over 30 words are also shortened (`2026-12-31-755` DL3). "Not said any more" names every fact or phrase a person would lose.

| Part | Texts | Who decides |
|---|---|---|
| 0 | 7 lines of the status line, 6 short labels | The 7 lines are RULED (`2026-12-16-596`). The labels: BigDev |
| 1 | 57 texts, and 5 lines the helpline reads aloud | BigDev |
| 2 | 2 consent texts | BigDev, then counsel before go-live |
| 3 | 10 texts and 1 helpline line, whose words the Panel approved or chose: only the word changes | The Panel (PQ1) |
| 4 | 8 lines about a refusal: the word, and shorter | The Panel (PQ2) |
| 5 | 1 new line for the time after the collection closes | The Panel (PQ3) |
| 6 | 4 texts that keep "claim" | nobody; the reasons are given |

Before a family sees any of it: counsel's review and BigDev's reading of the Hindi (roster Row 69 (a), (b)).

## Part 0. The status line (new)

The seven lines, letter for letter as ruled (compared by a program with the decision entry). ⛔ Reworded.

| Key (`claim:`) | English | Hindi |
|---|---|---|
| `status_line.received` | We have received your family's request. We will start checking it. | हमें आपके परिवार का अनुरोध मिल गया है। हम इसकी जाँच शुरू करेंगे। |
| `status_line.being_checked` | We are checking your family's request. This takes time. You do not need to do anything unless we ask. | हम आपके परिवार के अनुरोध की जाँच कर रहे हैं। इसमें समय लगता है। जब तक हम न कहें, आपको कुछ करने की आवश्यकता नहीं है। |
| `status_line.approved` | We have approved your family's request. The next step is to open its collection. We cannot say when that will be. Your point of contact can tell you more. | हमने आपके परिवार का अनुरोध स्वीकार कर लिया है। अगला चरण इसका सहयोग संग्रह शुरू करना है। यह कब होगा, हम अभी नहीं बता सकते। अधिक जानकारी के लिए आपके संपर्क व्यक्ति से बात करें। |
| `status_line.collection_open` | The collection for your family is open. Members are being asked to contribute. | आपके परिवार के लिए सहयोग संग्रह शुरू हो चुका है। सदस्यों से योगदान देने का अनुरोध किया जा रहा है। |
| `status_line.completed` | The support has been paid. This request is complete. | सहायता राशि का भुगतान हो चुका है। यह अनुरोध पूरा हो गया है। |
| `status_line.closed` | This request has been closed. Please call us — we will explain. | यह अनुरोध बंद कर दिया गया है। कृपया हमें कॉल करें — हम समझाएँगे। |
| `status_line.document_needed` | We need a document from you to go on. | आगे बढ़ने के लिए हमें आपसे एक दस्तावेज़ चाहिए। |

The labels, proposed. The ruling gives the English names of the steps; it has ⛔ Hindi names.

| Key (`claim:`) | English | Hindi |
|---|---|---|
| `status_line.step` | Step {step} of 5: {title} | 5 में से चरण {step}: {title} |
| `status_line.title.received` | Received | अनुरोध मिल गया |
| `status_line.title.being_checked` | Being checked | जाँच जारी है |
| `status_line.title.approved` | Approved | स्वीकृत |
| `status_line.title.collection_open` | Collection open | सहयोग संग्रह जारी है |
| `status_line.title.completed` | Completed | पूरा हुआ |

## Part 1. For BigDev

### On the way in

**1. `claim:entry.question`** (19 → 21)

| | English | Hindi |
|---|---|---|
| Today | Are you family of {name}? We can guide you through filing a claim. We need to verify it's you. | क्या आप {name} के परिजन हैं? हम दावा दर्ज करने में आपका मार्गदर्शन कर सकते हैं। हमें यह सत्यापित करना होगा कि यह आप ही हैं। |
| **Proposed** | Are you family of {name}? We can guide you through filing a request for support. We need to verify it's you. | क्या आप {name} के परिजन हैं? हम सहायता का अनुरोध दर्ज करने में आपका मार्गदर्शन कर सकते हैं। हमें यह सत्यापित करना होगा कि यह आप ही हैं। |

**2. `claim:entry.question_no_name`** (26 → 28)

| | English | Hindi |
|---|---|---|
| Today | Are you a family member of the person this phone belongs to? We can guide you through filing a claim. We need to verify it's you. | क्या आप उस व्यक्ति के परिजन हैं जिनका यह फ़ोन है? हम दावा दर्ज करने में आपका मार्गदर्शन कर सकते हैं। हमें यह सत्यापित करना होगा कि यह आप ही हैं। |
| **Proposed** | Are you a family member of the person this phone belongs to? We can guide you through filing a request for support. We need to verify it's you. | क्या आप उस व्यक्ति के परिजन हैं जिनका यह फ़ोन है? हम सहायता का अनुरोध दर्ज करने में आपका मार्गदर्शन कर सकते हैं। हमें यह सत्यापित करना होगा कि यह आप ही हैं। |

**3. `claim:otp.no_nominee`** (14 → 14)

| | English | Hindi |
|---|---|---|
| Today | We couldn't reach a nominee's phone. Please call us and we'll help you file. | हम किसी नामिती के फ़ोन तक नहीं पहुँच सके। कृपया हमें कॉल करें और हम दावा दर्ज करने में मदद करेंगे। |
| **Proposed** | (unchanged) | हम किसी नामिती के फ़ोन तक नहीं पहुँच सके। कृपया हमें कॉल करें और हम अनुरोध दर्ज करने में मदद करेंगे। |

**4. `claim:cannot_file.title`** (5 → 7)

| | English | Hindi |
|---|---|---|
| Today | A claim cannot be filed | दावा दर्ज नहीं किया जा सकता |
| **Proposed** | A request for support cannot be filed | सहायता का अनुरोध दर्ज नहीं किया जा सकता |

**5. `claim:cannot_file.body`** (26 → 26)

| | English | Hindi |
|---|---|---|
| Today | We cannot file this claim: the person was not a member of the Trust when they died. If you have a question, please call the helpline. | हम यह दावा दर्ज नहीं कर सकते, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। कोई प्रश्न हो तो कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | We cannot file this request: the person was not a member of the Trust when they died. If you have a question, please call the helpline. | हम यह अनुरोध दर्ज नहीं कर सकते, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। कोई प्रश्न हो तो कृपया हेल्पलाइन पर कॉल करें। |

**6. `claim:refile.title`** (4 → 4)

| | English | Hindi |
|---|---|---|
| Today | This claim was closed | यह दावा बंद कर दिया गया है |
| **Proposed** | This request was closed | यह अनुरोध बंद कर दिया गया है |

**7. `claim:refile.body`** (33 → 27)

| | English | Hindi |
|---|---|---|
| Today | This claim was closed because the corrected bank details did not reach us. A new claim can be filed with the helpline's help. Please call us and we will guide you through it. | यह दावा बंद कर दिया गया, क्योंकि बैंक विवरण में सुधार हमें नहीं मिला। हेल्पलाइन की सहायता से नया दावा दर्ज किया जा सकता है। कृपया हमें कॉल करें, हम आपका मार्गदर्शन करेंगे। |
| **Proposed** | The corrected bank details did not reach us, so this request was closed. You can file a new one: please call us and we will guide you. | ठीक किए गए बैंक विवरण हमें नहीं मिले, इसलिए यह अनुरोध बंद कर दिया गया। आप नया अनुरोध दर्ज कर सकते हैं: कृपया हमें कॉल करें, हम आपका मार्गदर्शन करेंगे। |

Not said any more: nothing; it is only shorter.

### Filing: the people and their details

**12. `claim:contact.help`** (29 → 29)

| | English | Hindi |
|---|---|---|
| Today | If a bank detail on this claim ever needs correcting, we will contact these people by text message or by post. Please give a postal address for each nominee. | अगर इस दावे का कोई बैंक विवरण कभी सुधारना पड़े, तो हम इन लोगों से टेक्स्ट संदेश या डाक द्वारा संपर्क करेंगे। कृपया हर नॉमिनी का डाक पता दें। |
| **Proposed** | If a bank detail on this request ever needs correcting, we will contact these people by text message or by post. Please give a postal address for each nominee. | अगर इस अनुरोध का कोई बैंक विवरण कभी सुधारना पड़े, तो हम इन लोगों से टेक्स्ट संदेश या डाक द्वारा संपर्क करेंगे। कृपया हर नॉमिनी का डाक पता दें। |

**13. `claim:contact.no_nominees`** (11 → 16)

| | English | Hindi |
|---|---|---|
| Today | No nominee was declared, so we only need the claimant's details. | कोई नॉमिनी घोषित नहीं किया गया था, इसलिए हमें केवल दावेदार का विवरण चाहिए। |
| **Proposed** | No nominee was declared, so we only need the details of the person making this request. | कोई नॉमिनी घोषित नहीं किया गया था, इसलिए हमें केवल यह अनुरोध करने वाले व्यक्ति का विवरण चाहिए। |

**14. `claim:contact.claimant_question`** (10 → 10)

| | English | Hindi |
|---|---|---|
| Today | Is the person making this claim one of the nominees? | क्या यह दावा करने वाले व्यक्ति नॉमिनी में से एक हैं? |
| **Proposed** | Is the person making this request one of the nominees? | क्या यह अनुरोध करने वाले व्यक्ति नॉमिनी में से एक हैं? |

**15. `claim:contact.claimant_heading`** (3 → 7)

| | English | Hindi |
|---|---|---|
| Today | The claimant's details | दावेदार का विवरण |
| **Proposed** | Details of the person making this request | यह अनुरोध करने वाले व्यक्ति का विवरण |

**16. `claim:contact.claimant_name`** (2 → 2)

| | English | Hindi |
|---|---|---|
| Today | Claimant's name | दावेदार का नाम |
| **Proposed** | Their name | उनका नाम |

**17. `claim:contact.claimant_mobile`** (3 → 3)

| | English | Hindi |
|---|---|---|
| Today | Claimant's mobile number | दावेदार का मोबाइल नंबर |
| **Proposed** | Their mobile number | उनका मोबाइल नंबर |

**18. `claim:contact.claimant_address`** (3 → 3)

| | English | Hindi |
|---|---|---|
| Today | Claimant's postal address | दावेदार का डाक पता |
| **Proposed** | Their postal address | उनका डाक पता |

**19. `claim:contact.claimant_required`** (8 → 8)

| | English | Hindi |
|---|---|---|
| Today | Please tell us who is making this claim. | कृपया बताएँ कि यह दावा कौन कर रहा है। |
| **Proposed** | Please tell us who is making this request. | कृपया बताएँ कि यह अनुरोध कौन कर रहा है। |

**20. `claim:contact.claimant_details_required`** (10 → 15)

| | English | Hindi |
|---|---|---|
| Today | Please give the claimant's name, mobile number and postal address. | कृपया दावेदार का नाम, मोबाइल नंबर और डाक पता दें। |
| **Proposed** | Please give the name, mobile number and postal address of the person making this request. | कृपया यह अनुरोध करने वाले व्यक्ति का नाम, मोबाइल नंबर और डाक पता दें। |

**21. `claim:contact.relationship_question`** (13 → 13)

| | English | Hindi |
|---|---|---|
| Today | The claimant is nominee {rank}'s … (for example: the claimant is their son) | दावेदार, नॉमिनी {rank} के/की … हैं (जैसे: दावेदार उनका बेटा है) |
| **Proposed** | The person making this request is nominee {rank}'s … (for example: their son) | यह अनुरोध करने वाले व्यक्ति, नॉमिनी {rank} के/की … हैं (जैसे: उनका बेटा) |

**22. `claim:contact.relationship_required`** (10 → 13)

| | English | Hindi |
|---|---|---|
| Today | Please choose how the claimant is related to this nominee. | कृपया चुनें कि दावेदार का इस नॉमिनी से क्या संबंध है। |
| **Proposed** | Please choose how the person making this request is related to this nominee. | कृपया चुनें कि यह अनुरोध करने वाले व्यक्ति का इस नॉमिनी से क्या संबंध है। |

**23. `claim:contact.agreement_required`** (11 → 11)

| | English | Hindi |
|---|---|---|
| Today | Please agree, so that we can contact you about this claim. | कृपया सहमति दें, ताकि हम इस दावे के बारे में आपसे संपर्क कर सकें। |
| **Proposed** | Please agree, so that we can contact you about this request. | कृपया सहमति दें, ताकि हम इस अनुरोध के बारे में आपसे संपर्क कर सकें। |

**24. `claim:dpdpa.title`** (4 → 4)

| | English | Hindi |
|---|---|---|
| Today | Consent for this claim | इस दावे के लिए सहमति |
| **Proposed** | Consent for this request | इस अनुरोध के लिए सहमति |

**25. `claim:dpdpa.help`** (13 → 13)

| | English | Hindi |
|---|---|---|
| Today | Please read and agree below so we can go ahead with this claim. | कृपया नीचे पढ़कर सहमति दें, ताकि हम इस दावे को आगे बढ़ा सकें। |
| **Proposed** | Please read and agree below so we can go ahead with this request. | कृपया नीचे पढ़कर सहमति दें, ताकि हम इस अनुरोध को आगे बढ़ा सकें। |

**26. `claim:dpdpa.processing_required_hint`** (12 → 12)

| | English | Hindi |
|---|---|---|
| Today | Please agree to the first item so we can process this claim. | कृपया पहली मद से सहमत हों ताकि हम इस दावे को संसाधित कर सकें। |
| **Proposed** | Please agree to the first item so we can process this request. | कृपया पहली मद से सहमत हों ताकि हम इस अनुरोध को संसाधित कर सकें। |

**27. `claim:dpdpa.error_missing_claim`** (17 → 17)

| | English | Hindi |
|---|---|---|
| Today | We couldn't find this claim to record your consent. Please call us — we'll help you continue. | हमें सहमति दर्ज करने के लिए यह दावा नहीं मिला। कृपया हमें कॉल करें — हम आपको आगे बढ़ने में मदद करेंगे। |
| **Proposed** | We couldn't find this request to record your consent. Please call us — we'll help you continue. | हमें सहमति दर्ज करने के लिए यह अनुरोध नहीं मिला। कृपया हमें कॉल करें — हम आपको आगे बढ़ने में मदद करेंगे। |

### After filing: the request's own page

**28. `claim:shepherd.entry`** (6 → 4)

| | English | Hindi |
|---|---|---|
| Today | Your claim — point of contact | आपका दावा — संपर्क व्यक्ति |
| **Proposed** | Your request for support | सहायता का आपका अनुरोध |

Not said any more: "point of contact". The button on the home page now opens the status first.

**29. `claim:shepherd.screen_title`** (4 → 4)

| | English | Hindi |
|---|---|---|
| Today | Your point of contact | आपका संपर्क व्यक्ति |
| **Proposed** | Your request for support | सहायता का आपका अनुरोध |

Not said any more: the page's old title; the card below it keeps "Your point of contact".

**30. `claim:shepherd.body`** (14 → 14)

| | English | Hindi |
|---|---|---|
| Today | A real person is looking after your claim. You can reach them any time. | एक वास्तविक व्यक्ति आपके दावे की देखरेख कर रहा है। आप उनसे कभी भी संपर्क कर सकते हैं। |
| **Proposed** | A real person is looking after your request. You can reach them any time. | एक वास्तविक व्यक्ति आपके अनुरोध की देखरेख कर रहा है। आप उनसे कभी भी संपर्क कर सकते हैं। |

**31. `claim:shepherd.not_assigned`** (19 → 14)

| | English | Hindi |
|---|---|---|
| Today | We'll assign a named point of contact once we begin verifying the claim. There's nothing you need to do. | जैसे ही हम दावे की जाँच शुरू करेंगे, हम एक नामित संपर्क व्यक्ति नियुक्त करेंगे। आपको कुछ करने की आवश्यकता नहीं है। |
| **Proposed** | We have not named your point of contact yet. Their name will appear here. | हमने अभी आपका संपर्क व्यक्ति तय नहीं किया है। तय होने पर उनका नाम यहाँ दिखेगा। |

Not said any more: "There's nothing you need to do", which would stand under "We need a document from you to go on."; and "once we begin verifying", which would stand under "We are checking your family's request", because the contact person is named a little after the checking starts.

**32. `claim:nominee.bank.correction_needed`** (21 → 21)

| | English | Hindi |
|---|---|---|
| Today | Please check the bank details below — they need correcting before the claim can go ahead. Your claim is still open. | कृपया नीचे बैंक विवरण देखें — आगे बढ़ने से पहले इन्हें ठीक करना ज़रूरी है। आपका दावा अब भी खुला है। |
| **Proposed** | Please check the bank details below — they need correcting before your request can go ahead. Your request is still open. | कृपया नीचे बैंक विवरण देखें — आगे बढ़ने से पहले इन्हें ठीक करना ज़रूरी है। आपका अनुरोध अब भी खुला है। |

**33. `claim:nominee.bank.correction_needed_staff`** (35 → 29)

| | English | Hindi |
|---|---|---|
| Today | The bank details on this claim need correcting. The District Admin will contact your family, take the corrected details and send the claim back up. Your claim is still open and has not been refused. | इस दावे के बैंक विवरण ठीक किए जाने हैं। ज़िला प्रशासक आपके परिवार से संपर्क करेंगे, सही विवरण लेंगे और दावा आगे भेजेंगे। आपका दावा अब भी खुला है और अस्वीकार नहीं हुआ है। |
| **Proposed** | The bank details on your request need correcting. The District Admin will contact your family for the right ones. Your request is still open and has not been refused. | आपके अनुरोध के बैंक विवरण ठीक किए जाने हैं। सही विवरण लेने के लिए ज़िला प्रशासक आपके परिवार से संपर्क करेंगे। आपका अनुरोध अब भी खुला है और अस्वीकार नहीं हुआ है। |

Not said any more: that the District Admin then "sends the claim back up".

**34. `claim:nominee.bank.status_unavailable`** (24 → 24)

| | English | Hindi |
|---|---|---|
| Today | We couldn't check the bank details on this claim just now. Please try again in a little while, or call us — we'll help. | हम अभी इस दावे के बैंक विवरण जाँच नहीं सके। कृपया थोड़ी देर बाद फिर कोशिश करें, या हमें कॉल करें — हम मदद करेंगे। |
| **Proposed** | We couldn't check the bank details on this request just now. Please try again in a little while, or call us — we'll help. | हम अभी इस अनुरोध के बैंक विवरण जाँच नहीं सके। कृपया थोड़ी देर बाद फिर कोशिश करें, या हमें कॉल करें — हम मदद करेंगे। |

**35. `claim:certificate.not_refused`** (10 → 10)

| | English | Hindi |
|---|---|---|
| Today | Your claim is still open and has not been refused. | आपका दावा अब भी खुला है और अस्वीकार नहीं हुआ है। |
| **Proposed** | Your request is still open and has not been refused. | आपका अनुरोध अब भी खुला है और अस्वीकार नहीं हुआ है। |

**36. `claim:certificate.still_open`** (5 → 5)

| | English | Hindi |
|---|---|---|
| Today | Your claim is still open. | आपका दावा अब भी खुला है। |
| **Proposed** | Your request is still open. | आपका अनुरोध अब भी खुला है। |

**37. `claim:certificate.missing_body`** (16 → 16)

| | English | Hindi |
|---|---|---|
| Today | We have not received the death certificate yet. Please upload it. Your claim is still open. | हमें अभी तक मृत्यु प्रमाणपत्र नहीं मिला है। कृपया इसे अपलोड करें। आपका दावा अब भी खुला है। |
| **Proposed** | We have not received the death certificate yet. Please upload it. Your request is still open. | हमें अभी तक मृत्यु प्रमाणपत्र नहीं मिला है। कृपया इसे अपलोड करें। आपका अनुरोध अब भी खुला है। |

**38. `claim:appeal.status_stage2`** (9 → 9)

| | English | Hindi |
|---|---|---|
| Today | A panel of trustees is reviewing your claim together. | न्यासियों का एक पैनल मिलकर आपके दावे की समीक्षा कर रहा है। |
| **Proposed** | A panel of trustees is reviewing your request together. | न्यासियों का एक पैनल मिलकर आपके अनुरोध की समीक्षा कर रहा है। |

**39. `claim:appeal.status_stage3`** (10 → 10)

| | English | Hindi |
|---|---|---|
| Today | A trustee is making the final decision on your claim. | एक न्यासी आपके दावे पर अंतिम निर्णय ले रहे हैं। |
| **Proposed** | A trustee is making the final decision on your request. | एक न्यासी आपके अनुरोध पर अंतिम निर्णय ले रहे हैं। |

**40. `claim:appeal.reversed`** (16 → 16)

| | English | Hindi |
|---|---|---|
| Today | Good news — the earlier decision was overturned and your claim is being taken forward again. | अच्छी खबर — पहले का निर्णय पलट दिया गया है और आपका दावा फिर से आगे बढ़ाया जा रहा है। |
| **Proposed** | Good news — the earlier decision was overturned and your request is being taken forward again. | अच्छी खबर — पहले का निर्णय पलट दिया गया है और आपका अनुरोध फिर से आगे बढ़ाया जा रहा है। |

The Panel chose this line for the phone too (`2026-12-31-767` Q2 A) and accepted that its word "changes together with the app's other lines". So only the word may change here.

### Read aloud to a family by staff

**41. `claim:readback.identity.title`** (6 → 6)

| | English | Hindi |
|---|---|---|
| Today | Identity read-back — confirm before filing | पहचान की पुष्टि — दावा दर्ज करने से पहले |
| **Proposed** | (unchanged) | पहचान की पुष्टि — अनुरोध दर्ज करने से पहले |

**42. `claim:readback.identity.script`** (26 → 26)

| | English | Hindi |
|---|---|---|
| Today | I'd like to confirm a few details before we file the claim. Am I right that this is for {name}? Please confirm the name is correct. | दावा दर्ज करने से पहले मैं कुछ विवरणों की पुष्टि करना चाहता/चाहती हूँ। क्या यह {name} के लिए है? कृपया पुष्टि करें कि नाम सही है। |
| **Proposed** | I'd like to confirm a few details before we file the request. Am I right that this is for {name}? Please confirm the name is correct. | अनुरोध दर्ज करने से पहले मैं कुछ विवरणों की पुष्टि करना चाहता/चाहती हूँ। क्या यह {name} के लिए है? कृपया पुष्टि करें कि नाम सही है। |

**43. `claim:readback.nominee.script`** (21 → 21)

| | English | Hindi |
|---|---|---|
| Today | For our records, {name} has {count} registered nominee(s). This is only to help — it does not affect filing the claim. | हमारे रिकॉर्ड के अनुसार, {name} के {count} पंजीकृत नामिती हैं। यह केवल सहायता के लिए है — इससे दावा दर्ज करने पर कोई प्रभाव नहीं पड़ता। |
| **Proposed** | For our records, {name} has {count} registered nominee(s). This is only to help — it does not affect filing the request. | हमारे रिकॉर्ड के अनुसार, {name} के {count} पंजीकृत नामिती हैं। यह केवल सहायता के लिए है — इससे अनुरोध दर्ज करने पर कोई प्रभाव नहीं पड़ता। |

**44. `claim:inspector_questions.closing_note`** (28 → 28)

| | English | Hindi |
|---|---|---|
| Today | Thank you. These answers are only background for the Trust's staff. They never delay, flag or decide the claim, and it is fine to say "I don't know". | धन्यवाद। ये उत्तर केवल ट्रस्ट के कर्मचारियों के लिए पृष्ठभूमि हैं। ये दावे को कभी रोकते, चिह्नित या तय नहीं करते, और "मुझे नहीं पता" कहना ठीक है। |
| **Proposed** | Thank you. These answers are only background for the Trust's staff. They never delay, flag or decide the request, and it is fine to say "I don't know". | धन्यवाद। ये उत्तर केवल ट्रस्ट के कर्मचारियों के लिए पृष्ठभूमि हैं। ये अनुरोध को कभी रोकते, चिह्नित या तय नहीं करते, और "मुझे नहीं पता" कहना ठीक है। |

### Text messages (and the WhatsApp copies of the two reminders)

**45. `claim:correction_sms.reminder`** (29 → 28)

| | English | Hindi |
|---|---|---|
| Today | Claim {reference}: the bank details on your family's claim need correcting. Please call the helpline on {helpline}, or the District Admin will contact you. Your claim is still open. | दावा {reference}: आपके परिवार के दावे के बैंक विवरण ठीक किए जाने हैं। कृपया हेल्पलाइन {helpline} पर कॉल करें, या ज़िला प्रशासक आपसे संपर्क करेंगे। आपका दावा अब भी खुला है। |
| **Proposed** | Request for support {reference}: your family's bank details need correcting. Please call the helpline on {helpline}, or the District Admin will contact you. Your request is still open. | सहायता का अनुरोध {reference}: आपके परिवार के बैंक विवरण ठीक किए जाने हैं। कृपया हेल्पलाइन {helpline} पर कॉल करें, या ज़िला प्रशासक आपसे संपर्क करेंगे। आपका अनुरोध अब भी खुला है। |

**46. `claim:correction_sms.closure_notice`** (35 → 29)

| | English | Hindi |
|---|---|---|
| Today | Claim {reference}: this claim was closed because no correction of the bank details was received. This closure cannot be appealed. A new claim may be filed through the helpline on {helpline} or the District Admin. | दावा {reference}: बैंक विवरण में सुधार प्राप्त न होने के कारण यह दावा बंद कर दिया गया है। इस बंद किए जाने के विरुद्ध अपील नहीं की जा सकती। नया दावा हेल्पलाइन {helpline} या ज़िला प्रशासक के माध्यम से दर्ज किया जा सकता है। |
| **Proposed** | Request for support {reference} was closed because the corrected bank details did not reach us. This cannot be appealed. Call the helpline on {helpline} to file a new request. | सहायता का अनुरोध {reference} बंद कर दिया गया है, क्योंकि ठीक किए गए बैंक विवरण हमें नहीं मिले। इसके विरुद्ध अपील नहीं की जा सकती। नया अनुरोध दर्ज करने के लिए हेल्पलाइन {helpline} पर कॉल करें। |

Not said any more: that a new one can also be filed through the District Admin.

**47. `claim:certificate_sms.reminder`** (34 → 29)

| | English | Hindi |
|---|---|---|
| Today | Claim {reference}: your family's claim still needs a death certificate that clearly shows the date of death. Please send it in the app, or call the helpline on {helpline}. Your claim is still open. | दावा {reference}: आपके परिवार के दावे के लिए ऐसा मृत्यु प्रमाणपत्र चाहिए जिसमें मृत्यु की तिथि स्पष्ट हो। कृपया ऐप से भेजें या हेल्पलाइन {helpline} पर कॉल करें। आपका दावा अब भी खुला है। |
| **Proposed** | Request for support {reference}: we still need a death certificate that clearly shows the date of death. Please send it in the app, or call the helpline on {helpline}. | सहायता का अनुरोध {reference}: हमें अब भी ऐसा मृत्यु प्रमाणपत्र चाहिए जिसमें मृत्यु की तिथि स्पष्ट हो। कृपया ऐप से भेजें या हेल्पलाइन {helpline} पर कॉल करें। |

Not said any more: "Your claim is still open." The app says it on the page the text sends them to.

### Shown to a member or a field worker, about the time after a death

**48. `common:screenBar.claim`** (1 → 3)

| | English | Hindi |
|---|---|---|
| Today | Claim | दावा |
| **Proposed** | Request for support | सहायता का अनुरोध |

**49. `common:nominees.relationship_other_warning`** (26 → 28)

| | English | Hindi |
|---|---|---|
| Today | If you choose “Other”, a mistake in this nominee's details cannot be corrected after a claim is filed. Choose a closer relationship above if one fits. | “अन्य” चुनने पर, दावा दर्ज होने के बाद इस नॉमिनी के विवरण की गलती सुधारी नहीं जा सकेगी। ऊपर कोई नज़दीकी संबंध ठीक बैठता हो, तो वही चुनें। |
| **Proposed** | If you choose “Other”, a mistake in this nominee's details cannot be corrected after a request for support is filed. Choose a closer relationship above if one fits. | “अन्य” चुनने पर, सहायता का अनुरोध दर्ज होने के बाद इस नॉमिनी के विवरण की गलती सुधारी नहीं जा सकेगी। ऊपर कोई नज़दीकी संबंध ठीक बैठता हो, तो वही चुनें। |

**50. `field_worker_app:registration_nominees.relationship_other_warning`** (26 → 28)

| | English | Hindi |
|---|---|---|
| Today | If you choose “Other”, a mistake in this nominee's details cannot be corrected after a claim is filed. Choose a closer relationship above if one fits. | “अन्य” चुनने पर, दावा दर्ज होने के बाद इस नॉमिनी के विवरण की गलती सुधारी नहीं जा सकेगी। ऊपर कोई नज़दीकी संबंध ठीक बैठता हो, तो वही चुनें। |
| **Proposed** | If you choose “Other”, a mistake in this nominee's details cannot be corrected after a request for support is filed. Choose a closer relationship above if one fits. | “अन्य” चुनने पर, सहायता का अनुरोध दर्ज होने के बाद इस नॉमिनी के विवरण की गलती सुधारी नहीं जा सकेगी। ऊपर कोई नज़दीकी संबंध ठीक बैठता हो, तो वही चुनें। |

**51. `common:nominees.changes_stop_notice`** (24 → 26)

| | English | Hindi |
|---|---|---|
| Today | You can change your nominees until a claim is filed. After that, only a mistake can be corrected. Please check every name and number. | दावा दर्ज होने तक आप अपने नॉमिनी बदल सकते हैं। उसके बाद केवल गलती सुधारी जा सकती है। कृपया हर नाम और नंबर जाँच लें। |
| **Proposed** | You can change your nominees until a request for support is filed. After that, only a mistake can be corrected. Please check every name and number. | सहायता का अनुरोध दर्ज होने तक आप अपने नॉमिनी बदल सकते हैं। उसके बाद केवल गलती सुधारी जा सकती है। कृपया हर नाम और नंबर जाँच लें। |

**52. `common:nominees.locked_body`** (28 → 30)

| | English | Hindi |
|---|---|---|
| Today | A claim has been filed, so nominee details cannot be changed. You can ask for a correction below. If the claim is a mistake, please call the helpline. | दावा दर्ज हो चुका है, इसलिए नॉमिनी का विवरण बदला नहीं जा सकता। आप नीचे सुधार का अनुरोध कर सकते हैं। अगर दावा गलती से दर्ज हुआ है, तो कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | A request for support has been filed, so nominee details cannot be changed. You can ask for a correction below. If the request is a mistake, please call the helpline. | सहायता का अनुरोध दर्ज हो चुका है, इसलिए नॉमिनी का विवरण बदला नहीं जा सकता। आप नीचे सुधार के लिए कह सकते हैं। अगर यह अनुरोध गलती से दर्ज हुआ है, तो कृपया हेल्पलाइन पर कॉल करें। |

**53. `common:nominee_correction.error_not_open`** (19 → 21)

| | English | Hindi |
|---|---|---|
| Today | A correction cannot be requested for this claim right now. Please call the helpline and we will help you. | इस दावे के लिए अभी सुधार का अनुरोध नहीं किया जा सकता। कृपया हेल्पलाइन पर कॉल करें — हम आपकी मदद करेंगे। |
| **Proposed** | A correction cannot be made on this request for support right now. Please call the helpline and we will help you. | सहायता के इस अनुरोध में अभी सुधार नहीं माँगा जा सकता। कृपया हेल्पलाइन पर कॉल करें — हम आपकी मदद करेंगे। |

**54. `common:nominee_correction.no_claim`** (15 → 17)

| | English | Hindi |
|---|---|---|
| Today | We could not find a claim to attach this request to. Please call the helpline. | इस अनुरोध को जोड़ने के लिए हमें कोई दावा नहीं मिला। कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | We could not find the request for support that this correction belongs to. Please call the helpline. | सहायता का वह अनुरोध हमें नहीं मिला जिससे यह सुधार जुड़ा है। कृपया हेल्पलाइन पर कॉल करें। |

**55. `common:nominees.no_kyc_reassurance`** (22 → 24)

| | English | Hindi |
|---|---|---|
| Today | We won't ask for your nominee's Aadhaar or any documents now — we'll verify nominee details only when a claim is filed. | हम अभी आपके नॉमिनी का आधार या कोई दस्तावेज़ नहीं माँगेंगे — हम नॉमिनी के विवरण केवल दावा दर्ज होने पर सत्यापित करेंगे। |
| **Proposed** | We won't ask for your nominee's Aadhaar or any documents now — we'll verify nominee details only when a request for support is filed. | हम अभी आपके नॉमिनी का आधार या कोई दस्तावेज़ नहीं माँगेंगे — हम नॉमिनी के विवरण केवल सहायता का अनुरोध दर्ज होने पर सत्यापित करेंगे। |

**56. `common:nominees.no_bank_reassurance`** (14 → 15)

| | English | Hindi |
|---|---|---|
| Today | Bank details will be collected from your nominee at the time of a claim. | नॉमिनी के बैंक विवरण दावे के समय आपके नॉमिनी से लिए जाएँगे। |
| **Proposed** | Bank details will be collected from your nominee when a request for support is filed. | नॉमिनी के बैंक विवरण सहायता का अनुरोध दर्ज होने पर आपके नॉमिनी से लिए जाएँगे। |

**57. `common:lifeEvents.error_death_reported`** (27 → 29)

| | English | Hindi |
|---|---|---|
| Today | A claim has been filed for this member's death, so these details can no longer be changed here. To ask for a correction, please call the helpline. | इस सदस्य की मृत्यु के लिए दावा दर्ज हो चुका है, इसलिए ये विवरण अब यहाँ बदले नहीं जा सकते। सुधार के लिए कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | A request for support has been filed for this member's death, so these details can no longer be changed here. To ask for a correction, please call the helpline. | इस सदस्य की मृत्यु के लिए सहायता का अनुरोध दर्ज हो चुका है, इसलिए ये विवरण अब यहाँ बदले नहीं जा सकते। सुधार के लिए कृपया हेल्पलाइन पर कॉल करें। |

**58. `common:withdrawal.error_death_reported`** (24 → 26)

| | English | Hindi |
|---|---|---|
| Today | A claim has been filed for this member's death, so the membership cannot be withdrawn. If this is a mistake, please call the helpline. | इस सदस्य की मृत्यु के लिए दावा दर्ज हो चुका है, इसलिए सदस्यता वापस नहीं ली जा सकती। यदि यह गलती है, तो कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | A request for support has been filed for this member's death, so the membership cannot be withdrawn. If this is a mistake, please call the helpline. | इस सदस्य की मृत्यु के लिए सहायता का अनुरोध दर्ज हो चुका है, इसलिए सदस्यता वापस नहीं ली जा सकती। यदि यह गलती है, तो कृपया हेल्पलाइन पर कॉल करें। |

**59. `helpdesk:category.claim-status.label`** (4 → 7)

| | English | Hindi |
|---|---|---|
| Today | Question about a claim | किसी दावे के बारे में सवाल |
| **Proposed** | Question about a family's request for support | किसी परिवार के सहायता के अनुरोध के बारे में सवाल |

"A family's" is needed: on the helpdesk pages "request" / "अनुरोध" already means the question a member sends in.

**60. `helpdesk:category.claim-status.description`** (6 → 7)

| | English | Hindi |
|---|---|---|
| Today | Help with a family support claim | परिवार सहायता दावे में मदद |
| **Proposed** | Help with a family's request for support | परिवार के सहायता के अनुरोध में मदद |


**77. `common:nominee_correction.submitted_title`** (5 → 5)

| | English | Hindi |
|---|---|---|
| Today | Your request has been sent | आपका अनुरोध भेज दिया गया है |
| **Proposed** | Your correction has been sent | आपका सुधार भेज दिया गया है |

It does not say "claim" today. It changes because "your request" now means the request for support.

### Read aloud from the helpline page (English only, in `apps/admin/src/modules/helpline-claims/i18n-en.ts`)

| | Key | Today | Proposed |
|---|---|---|---|
| a | `helpline.certificate.line.unclear_date` | … The claim is still open. | … The request is still open. |
| b | `helpline.certificate.line.future_date` | … The claim is still open. | … The request is still open. |
| c | `helpline.certificate.line.missing` | … The claim is still open. | … The request is still open. |
| d | `helpline.certificate.line.not_needed` | Nothing is needed about the death certificate on this claim right now. | Nothing is needed about the death certificate on this request right now. |
| f | `helpline.intake.refused.tellCaller` | If the details are right, tell the caller: the person was not a member of the Trust when they died, so a claim cannot be filed. | If the details are right, tell the caller: the person was not a member of the Trust when they died, so a request for support cannot be filed. |

In a, b and c only the last sentence changes. Line e has words the Panel chose: it is in Part 3.


## Part 2. The two consents (BigDev, then counsel)

One is stored with every consent a family gives, the other has a version. Both are changed in two places at once (the story, Task 4).

**61. `claim:dpdpa.processing`** (23 → 25)

| | English | Hindi |
|---|---|---|
| Today | I consent to the Trust processing the deceased member’s, my, and the nominees’ personal information as needed to verify and settle this claim. | मैं ट्रस्ट को इस दावे की जाँच और निपटान के लिए दिवंगत सदस्य की, मेरी और नामितों की व्यक्तिगत जानकारी संसाधित करने की सहमति देता/देती हूँ। |
| **Proposed** | I consent to the Trust processing the deceased member’s, my, and the nominees’ personal information as needed to verify and settle this request for support. | मैं ट्रस्ट को सहायता के इस अनुरोध की जाँच और निपटान के लिए दिवंगत सदस्य की, मेरी और नामितों की व्यक्तिगत जानकारी संसाधित करने की सहमति देता/देती हूँ। |

**62. `claim:contact.agreement`** (19 → 21)

| | English | Hindi |
|---|---|---|
| Today | I agree that the Trust may contact me by text message, WhatsApp, phone call or post, about this claim. | मैं सहमति देता/देती हूँ कि ट्रस्ट इस दावे के बारे में मुझसे टेक्स्ट संदेश, व्हाट्सएप, फ़ोन कॉल या डाक द्वारा संपर्क कर सकता है। |
| **Proposed** | I agree that the Trust may contact me by text message, WhatsApp, phone call or post, about this request for support. | मैं सहमति देता/देती हूँ कि ट्रस्ट सहायता के इस अनुरोध के बारे में मुझसे टेक्स्ट संदेश, व्हाट्सएप, फ़ोन कॉल या डाक द्वारा संपर्क कर सकता है। |


## Part 3. The Panel's words: only the word changes (PQ1)

**63. `claim:nominee.bank.being_checked`** (12 → 12)

| | English | Hindi |
|---|---|---|
| Today | Your claim is still open — we are checking the bank details | आपका दावा अब भी खुला है — हम बैंक विवरण की जाँच कर रहे हैं |
| **Proposed** | Your request is still open — we are checking the bank details | आपका अनुरोध अब भी खुला है — हम बैंक विवरण की जाँच कर रहे हैं |

**64. `claim:certificate.identity_wait`** (18 → 18)

| | English | Hindi |
|---|---|---|
| Today | We need to confirm a few details before this claim can go ahead. Our staff will contact you. | इस दावे के आगे बढ़ने से पहले हमें कुछ विवरणों की पुष्टि करनी है। हमारे कर्मचारी आपसे संपर्क करेंगे। |
| **Proposed** | We need to confirm a few details before this request can go ahead. Our staff will contact you. | इस अनुरोध के आगे बढ़ने से पहले हमें कुछ विवरणों की पुष्टि करनी है। हमारे कर्मचारी आपसे संपर्क करेंगे। |

**65. `claim:appeal.status_stage1`** (10 → 10)

| | English | Hindi |
|---|---|---|
| Today | A reviewer is taking a fresh look at your claim. | एक समीक्षक आपके दावे को नए सिरे से देख रहे हैं। |
| **Proposed** | A reviewer is taking a fresh look at your request. | एक समीक्षक आपके अनुरोध को नए सिरे से देख रहे हैं। |

**66. `claim:suspicion_sms.refusal_notice`** (13 → 15)

| | English | Hindi |
|---|---|---|
| Today | A claim for {member1}{member2} could not go ahead. Please call the helpline {helpline}. | {member1}{member2} के लिए किया गया एक दावा आगे नहीं बढ़ सका। कृपया हेल्पलाइन {helpline} पर कॉल करें। |
| **Proposed** | A request for support for {member1}{member2} could not go ahead. Please call the helpline {helpline}. | {member1}{member2} के लिए किया गया सहायता का एक अनुरोध आगे नहीं बढ़ सका। कृपया हेल्पलाइन {helpline} पर कॉल करें। |

**67. `claim:suspicion_sms.closed_notice`** (12 → 14)

| | English | Hindi |
|---|---|---|
| Today | Your claim for {member1}{member2} has been closed. Please call the helpline {helpline}. | {member1}{member2} के लिए आपका दावा बंद कर दिया गया है। कृपया हेल्पलाइन {helpline} पर कॉल करें। |
| **Proposed** | Your request for support for {member1}{member2} has been closed. Please call the helpline {helpline}. | {member1}{member2} के लिए सहायता का आपका अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन {helpline} पर कॉल करें। |

**68. `claim:suspicion_sms.appeal_notice`** (18 → 20)

| | English | Hindi |
|---|---|---|
| Today | The claim for {member1}{member2} could not go ahead. It can be appealed until {date}. Please call the helpline. | {member1}{member2} के लिए किया गया दावा आगे नहीं बढ़ सका। इसके विरुद्ध {date} तक अपील की जा सकती है। कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | The request for support for {member1}{member2} could not go ahead. It can be appealed until {date}. Please call the helpline. | {member1}{member2} के लिए किया गया सहायता का अनुरोध आगे नहीं बढ़ सका। इसके विरुद्ध {date} तक अपील की जा सकती है। कृपया हेल्पलाइन पर कॉल करें। |

Cost of text 68: with the longest names the English message has 171 characters, so it is sent as 2 parts, today 1.

**8. `claim:refile.held_title`** (6 → 6)

| | English | Hindi |
|---|---|---|
| Today | This claim cannot be filed yet | यह दावा अभी दर्ज नहीं किया जा सकता |
| **Proposed** | This request cannot be filed yet | यह अनुरोध अभी दर्ज नहीं किया जा सकता |

**9. `claim:refile.held_body`** (16 → 16)

| | English | Hindi |
|---|---|---|
| Today | A District Admin must check this claim before it can be filed. Please call the helpline. | यह दावा दर्ज होने से पहले ज़िला प्रशासक को इसकी जाँच करनी होगी। कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | A District Admin must check this request before it can be filed. Please call the helpline. | यह अनुरोध दर्ज होने से पहले ज़िला प्रशासक को इसकी जाँच करनी होगी। कृपया हेल्पलाइन पर कॉल करें। |

**10. `claim:closed.title`** (5 → 5)

| | English | Hindi |
|---|---|---|
| Today | This claim has been closed | यह दावा बंद कर दिया गया है |
| **Proposed** | This request has been closed | यह अनुरोध बंद कर दिया गया है |

**11. `claim:closed.body`** (9 → 9)

| | English | Hindi |
|---|---|---|
| Today | This claim has been closed. Please call the helpline. | यह दावा बंद कर दिया गया है। कृपया हेल्पलाइन पर कॉल करें। |
| **Proposed** | This request has been closed. Please call the helpline. | यह अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन पर कॉल करें। |

**e. `helpline.certificate.line.closed`** (read aloud from the helpline page, English only) has the words of text 11 and changes with it: "This claim has been closed. Please call the helpline." → "This request has been closed. Please call the helpline."

Text 10 is the first sentence of text 11 and goes with it.


## Part 4. The lines about a refusal: the word, and shorter (PQ2)

⚠ Four of the first five lines are over 30 words today. The one for a lapse within 90 days stays over 30: it must name two grounds. The three `reason_*` lines are the first sentence of the line they belong to, and must stay so.

If the Panel says no to the shorter words, only the word changes: "This claim" → "This request", "यह दावा" → "यह अनुरोध".

**69. `claim:appeal.eligible`** (21 → 18)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| **Proposed** | This request was not approved. If you think this is wrong, you can ask us to look again. | यह अनुरोध स्वीकृत नहीं हुआ। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**70. `claim:appeal.refused_not_member`** (33 → 30)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person was not a member of the Trust when they died. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| **Proposed** | This request was not approved: the person was not a member of the Trust when they died. If you think this is wrong, you can ask us to look again. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**71. `claim:appeal.refused_within_wait`** (35 → 30)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person had not yet completed the waiting period after joining when they died. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय तक सदस्य बनने के बाद की उनकी प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| **Proposed** | This request was not approved: the waiting period after joining was not over when the person died. If you think this is wrong, you can ask us to look again. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय सदस्य बनने के बाद की प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**72. `claim:appeal.refused_lapsed`** (36 → 30)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| **Proposed** | This request was not approved: the membership had lapsed before the death, because the fee was unpaid. If you think this is wrong, you can ask us to look again. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले सदस्यता समाप्त हो चुकी थी। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**73. `claim:appeal.refused_lapsed_within_90`** (47 → 37)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. If you believe that was a mistake, or if something they could not control stopped them from paying, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, या वे किसी ऐसे कारण से शुल्क नहीं दे सके जो उनके वश में नहीं था, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| **Proposed** | This request was not approved: the membership had lapsed before the death, because the fee was unpaid. If this is wrong, or something outside their control stopped them from paying, you can ask us to look again. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले सदस्यता समाप्त हो चुकी थी। यदि यह गलत है, या वे किसी ऐसे कारण से शुल्क नहीं दे सके जो उनके वश में नहीं था, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**74. `claim:appeal.reason_not_member`** (17 → 17)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person was not a member of the Trust when they died. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। |
| **Proposed** | This request was not approved: the person was not a member of the Trust when they died. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय वे ट्रस्ट के सदस्य नहीं थे। |

**75. `claim:appeal.reason_within_wait`** (19 → 17)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person had not yet completed the waiting period after joining when they died. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय तक सदस्य बनने के बाद की उनकी प्रतीक्षा अवधि पूरी नहीं हुई थी। |
| **Proposed** | This request was not approved: the waiting period after joining was not over when the person died. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय सदस्य बनने के बाद की प्रतीक्षा अवधि पूरी नहीं हुई थी। |

**76. `claim:appeal.reason_lapsed`** (20 → 17)

| | English | Hindi |
|---|---|---|
| Today | This claim was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. | यह दावा स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। |
| **Proposed** | This request was not approved: the membership had lapsed before the death, because the fee was unpaid. | यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले सदस्यता समाप्त हो चुकी थी। |

Not said any more, in all of Part 4: nothing. In the two lapse lines "membership fee" becomes "fee" in English; the Hindi keeps "सदस्यता शुल्क".

## Part 5. After the collection has closed (new; the sentence RULED, `-770` Q3 A; the short name is BigDev's)

| Key (`claim:`) | English | Hindi |
|---|---|---|
| `status_line.collection_closed` | The collection for your family has closed. We are checking the payments against the bank statement. | आपके परिवार के लिए सहयोग संग्रह बंद हो चुका है। हम बैंक स्टेटमेंट से भुगतानों की जाँच कर रहे हैं। |
| `status_line.title.collection_closed` | Collection closed | सहयोग संग्रह बंद |

## Part 6. These keep "claim"

| Text | Why |
|---|---|
| `claim:suspicion_staff_email.subject` | An email to staff |
| `claim:suspicion_staff_email.body` | An email to staff |
| `claim:peer_request_questions.closing_note` | Read by the neighbours who are asked, not by the family; the Panel's words, locked (`-304` Q6 A) |
| `common:kyc_documents.consent_why` | Part of the consent to store ID documents. A changed word needs a new version of that consent, and everyone is asked again. It changes with counsel's text |
