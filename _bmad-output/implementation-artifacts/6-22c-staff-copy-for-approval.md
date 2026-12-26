# Story 6.22c — the English staff wording, for BigDev to approve (Task 6)

**APPROVED AS WRITTEN by BigDev, 2026-12-26** (a dated line on Decision `2026-12-25-648`). A later change to any line needs its own approval.

Written 2026-12-26 from the code itself (`apps/admin/src/modules/nominee-finding/i18n-en.ts`), so what is here is what the screens show.

- **Drafted in the story already (its copy table), some with a few words added:** lines 1–11, 13 and 15. Added: who must decide (lines 1 and 2).
- **Everything else is new.** It was written while building the screens. Most lines are labels, buttons and "why this was not saved".
- `{name}`, `{date}` and `{number}` are filled in by the system.
- **Not here:** the Hindi call wording. It is already approved (`2026-12-25-648` dated lines, `2026-12-26-651`) and was compared with the story word for
  word. One slot differs: the story has `{ट्रस्ट का नाम}`; no Trust name is confirmed yet, so the screen shows `(अपने ट्रस्ट का नाम)` for the operator to say.
  In the same way a name that cannot be read is shown as `(नाम)` or `(सदस्य का नाम)`.
- Four more lines sit in older screens: *"No nominee is left who can be paid. A trustee agreed to pay a person who proved succession."* (the declaration
  history); *"Cannot remind: a nominee was found to have taken part in a fraud, and nobody else is on the contact record. The helpline can add them."* (the
  certificate list); *"This nominee was found to have taken part in a fraud, or staff must still say whether they are that person. Do not call them."* (the
  call record, shown in two places); and the approval line for `no_honest_nominee`, the same words as line 10 followed by *"The helpline can record a person
  who proves succession."*

## What an approver sees while a claim waits

1. Waiting — staff are looking into whether a nominee took part in a fraud. A District Admin must decide.
2. Waiting — staff are looking into whether a nominee took part in a fraud. The Super Admin must decide.
3. Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.
4. Waiting — the nominee has not been told yet.
5. Waiting — the nominee may ask for a review until {date}.
6. Waiting — a Trustee Panel member must decide the review.
7. More than one relative has come forward. They must agree, or bring a court’s paper.
8. A nominee was found to have taken part. The District Admin must check both accounts again first.

## One line at the final vote

9. One nominee was found to have taken part in a fraud. The other nominee receives the whole amount.
10. No nominee is left who can be paid.
11. A trustee agreed to pay a person who proved succession.
12. Whether a nominee was found to have taken part could not be read just now. Reload before approving.

## The name check, and the correction list

13. Only {name} is to be paid. Both accounts must be in this person’s name.
14. Only the nominee who is left is to be paid. Both accounts must be in this person’s name.
15. Both accounts must be in the name of the person the trustee agreed to pay.
16. The person to pay
17. Neither account is in the name of the person found to have taken part
18. Say whether either account is in the name of the person found to have taken part. If one is, choose “Does not match” for it.
19. Check both accounts again — a nominee was found to have taken part

## The panel itself

20. Nominees and fraud
21. Doubts about a nominee
22. Show
23. Hide
24. Opening this is recorded in the audit trail.
25. Loading…
26. This could not be loaded just now. Try again.
27. You do not have access to this.
28. This could not be refreshed. What you see is how it stood when it was last loaded.
29. Could not be read
30. Removed at this person’s request
31. A note is on file. It is shown only to the people who decide.
32. Note

## Who is to be paid now

33. Who is to be paid now
34. Nominee {number}
35. Found to have taken part. Receives nothing from this claim.
36. Staff must still say whether this is the person found to have taken part. Nobody is paid until they do.
37. Receives the whole amount.
38. Receives the share the member declared.
39. No nominee is left who can be paid.
40. The nominees in place at the death have not been determined yet.

## The history of a doubt

41. Doubt raised
42. Found: took part in the fraud
43. Found: did not take part
44. Another entry is the same person
45. Another entry is a different person
46. The nominee was told
47. The nominee could not be reached on three days
48. The nominee asked for a review
49. Review: the finding stays
50. Review: the finding was removed
51. Days called
52. Being looked into
53. Found to have taken part
54. Found not to have taken part
55. The finding was removed on review
56. Raised on another claim for this death. It counts here too.
57. A District Admin must decide.
58. The Super Admin must decide.
59. You raised this doubt, so somebody else must decide it.
60. What the nominee is told
61. also entered as
62. No doubt about a nominee has been raised.
63. Not told yet. The 15 days have not started.
64. May ask for a review until {date}.
65. Asked for a review. A Trustee Panel member must decide it.
66. The review is over. The finding stays.
67. The review is over. The finding was removed.
68. The 15 days are over. No review was asked for.

## The forms: words they share

69. Your note
70. What you know and how you know it. Only the people who decide can read it.
71. Note (optional)
72. Fill in every field before you go on.
73. Saving…
74. We could not tell whether this was saved. Check before you do anything else. It will not be saved twice.
75. Check now
76. Too many tries. Wait a minute, then try again.
77. This was not saved. Check what you entered and try again.
78. Your session has ended. Sign in again, then retry.
79. Your account has no display name configured — contact an administrator.
80. A claim that had passed the final vote must be approved again.
81. {number} claims that had passed the final vote must be approved again.

## Raising a doubt

82. Raise a doubt about {name}
83. The claim will wait until a different person decides. Nothing is taken from the nominee yet.
84. Raise the doubt
85. The doubt is recorded. The claim now waits for a decision.

## Deciding it

86. Decide this doubt
87. If the nominee took part, they receive nothing from this claim, and they may ask once for a review.
88. What did you find?
89. Took part in the fraud
90. Did not take part
91. The reason the nominee will hear (in Hindi)
92. One or two sentences. The helpline reads them out word for word. Do not say who told us, and do not name another person.
93. Record what you found
94. Recorded. The helpline will now tell the nominee.
95. Recorded. This doubt no longer holds the claim.

## Is this the same person?

96. Is {name} the person found to have taken part?
97. Your answer
98. Yes, the same person
99. No, a different person
100. Record your answer
101. Recorded. This entry receives nothing either.
102. Recorded. This person can be paid.

## The calls

103. Read this out
104. What to say on the call
105. If it is anybody else, say only this and nothing about the claim. It counts as a failed call.
106. Number to call
107. If they ask why
108. Call the other nominee
109. The reason could not be read. Do not make this call. Tell the District Admin.
110. Record this call
111. I read this out to the person
112. Recorded. The person may ask for a review for 15 days.
113. Three calls, nobody reached
114. Use this only after calls on three different days did not reach the person. The third call must be today.
115. First day
116. Second day
117. Third day (today)
118. Record three failed calls
119. Recorded. The 15 days start today.
120. The person asks for a review
121. Record that they asked for a review
122. Recorded. A Trustee Panel member will decide.

## A trustee's review

123. Decide the review {name} asked for
124. Read the doubt and the finding above. There is one review only.
125. Your decision
126. The finding stays
127. Remove the finding. This person is a nominee again.
128. Record your decision
129. Recorded. The finding stays.
130. Recorded. The person is a nominee again, and both accounts must be checked again.

## Why something could not be saved (a nominee)

131. This claim is no longer on record. Reload the page.
132. This doubt is no longer on record. Reload the page.
133. Write a note before you go on.
134. Write the reason the nominee will hear.
135. Only a Trustee Panel member of this Pariwar can do this.
136. You raised this doubt, so somebody else must decide it.
137. You raised this doubt, so somebody else must answer.
138. You had a part in this finding, so another trustee must decide the review.
139. This was already used for something else. Reload the page and start again.
140. Something newer has been recorded since. Reload the page.
141. This claim’s drive has already been opened, so this can no longer be recorded here.
142. This claim is not open, so this cannot be recorded.
143. This claim is not at a stage where this can be recorded.
144. The nominees in place at the death have not been determined yet. That comes first.
145. This person is not a nominee in place on this claim.
146. First, staff must say whether this is the person found to have taken part.
147. A doubt about this person is already open.
148. This person was already found to have taken part.
149. Somebody has already decided this doubt. Reload the page.
150. This person was not found to have taken part, so there is nothing to record.
151. There is nothing left to answer here. Reload the page.
152. It is already recorded that this person was told. Reload the page.
153. Record first that this person was told.
154. The 15 days are over, so a review can no longer be asked for.
155. This person has already asked for their one review.
156. This person has not asked for a review.
157. This review has already been decided. Reload the page.
158. Your account has no display name configured — contact an administrator.
159. A doubt about this person has already been raised twice for this death. It cannot be raised again.
160. Give three different days. The last one must be today.
161. The claim changed while you were saving. Reload the page and try again.

## The list of waiting work, and the helpline page

162. What is waiting for you about a nominee and a fraud, or about paying a person who proves succession.
163. Nothing is waiting for you.
164. There is more waiting than this list can show. Finish some of these first.
165. waiting since
166. Claim
167. Open the claim
168. You had a part in this, so somebody else must do it.
169. Decide whether a nominee took part in a fraud
170. Say whether another entry is the person found
171. Call the nominee and tell them what was found
172. Decide a nominee’s review
173. No nominee is left: record a person who proves succession
174. Decide whether to pay a person who proves succession
175. Nominees and fraud
176. Raise a doubt about a nominee, record the calls, or record a person who proves succession.
177. Select the member and confirm the read-back first.
178. No claim names this member.

## Proof of succession

179. A person who proves succession
180. Nobody has been recorded.
181. Record a person who proves succession
182. Only when no nominee is left who can be paid.
183. Full name, in English letters
184. Mobile number
185. Postal address
186. Relationship to the member
187. Select…
188. I have checked that this is not a person found to have taken part
189. Record this person
190. The person is recorded. Add their papers next.
191. Recorded. A trustee has not decided yet.
192. A trustee agreed to pay this person.
193. Not agreed for now. They may bring more papers and ask again.
194. The agreement was taken back.
195. The nominees changed after the trustee agreed, so that agreement no longer counts.
196. Papers
197. No papers yet.
198. Paper {number}, added {date}
199. Get paper {number}
200. Open paper {number} (the link works for two minutes)
201. This paper could not be opened just now. Try again.
202. Add a paper (photo or PDF)
203. Add this paper
204. Adding…
205. The paper is added.
206. More than one relative has come forward. They must agree, or bring a court’s paper.
207. This person no longer asks to be paid
208. Who is to be paid instead?
209. Why?
210. They agree that the other person is paid
211. A court’s paper decides it
212. Record this
213. Recorded.
214. Agreed that another person is paid.
215. A court’s paper decided that another person is paid.
216. You had a part in the finding or its review, so another trustee must decide.
217. Agree to pay this person
218. Agree to pay
219. Recorded. Both accounts must now be in this person’s name.
220. Do not agree for now
221. What was missing or unclear (in Hindi)
222. One sentence. The helpline reads it out word for word. Your own note is never shown to the helpline.
223. Do not agree for now
224. Recorded. The helpline will tell the person what was missing.
225. Take the agreement back
226. Take the agreement back
227. Recorded. The agreement no longer counts.
228. What the person is told

## Why something could not be saved (succession)

229. This claim is no longer on record. Reload the page.
230. This person is no longer on record. Reload the page.
231. Write a note before you go on.
232. Write the sentence the person will hear.
233. Confirm that this is not a person found to have taken part. If it is, they cannot be recorded.
234. Only a Trustee Panel member of this Pariwar can do this.
235. You had a part in the finding or its review, so another trustee must decide.
236. A nominee is still in place, so nobody else can be paid.
237. The nominee’s review is not over yet. Wait until it is.
238. More than one relative has come forward. They must agree, or bring a court’s paper.
239. Add at least one paper first.
240. Your account has no display name configured — contact an administrator.
241. This was already used for something else. Reload the page and start again.
242. This claim’s drive has already been opened, so this can no longer be recorded here.
243. This claim is not at a stage where this can be recorded.
244. The nominees in place at the death have not been determined yet. That comes first.
245. First, staff must say whether a nominee is the person found to have taken part.
246. No nominee was found to have taken part, so a person cannot be recorded this way.
247. A doubt about a nominee is still being looked into. Wait until it is decided.
248. The nominee’s review is not decided yet. Wait until it is.
249. A trustee has already agreed to pay this person. Reload the page.
250. A trustee has already agreed to pay another person on this claim.
251. A trustee has already decided about this person. Reload the page.
252. This agreement was already taken back. Reload the page.
253. The nominees changed after the trustee agreed, so that agreement no longer counts.
254. No trustee has agreed to pay this person, so there is nothing to take back.
255. This person is no longer waiting for a decision. Reload the page.
256. It is already recorded that this person no longer asks to be paid.
257. This paper can no longer be opened.
258. This paper is no longer on record. Reload the page.
259. The claim changed while you were saving. Reload the page and try again.
260. This file is too large.
261. Add a photo (JPEG or PNG) or a PDF.
262. Choose a file first.
263. This file is empty.

## The contact form

264. The person the trustee agreed to pay (their details are copied from that record)
265. No trustee has agreed to pay a person on this claim.
266. This person’s details can no longer be read.

## Added by the code review of 2026-12-26 — APPROVED by BigDev, 2026-12-26 (a dated line on `2026-12-25-648`)

One new line, shown at the final vote and at the name check where a finding stands and a nominee still has to be identified or determined again (the screens said
*"No nominee is left who can be paid"* there):

267. A nominee was found to have taken part in a fraud. Who is to be paid is not settled yet.

Two other places the review changed reuse approved lines and need nothing: the work-list row where a yes can be taken back (*"A trustee agreed to pay a person who
proved succession."*), and the row shown to somebody who is not a panel member (*"Only a Trustee Panel member of this Pariwar can do this."*).
