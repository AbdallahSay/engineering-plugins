# Hook, idea, claim, offer, words, shape

**PM-01 A weak hook is waved through.** "نقدم لكم أفضل الحلول" gets "great opening!". The model likes fluent sentences, and the user likes praise. Nobody stops; money buys silence. Find: field `hook_scene` empty, or a worn opening. Control 2 for those, 4 for strength: only buyers can show it. Write: the buyer's moment and where you heard it. Basis: judgement.

**PM-02 The picture says nothing without its text.** The author knows what it is and sees it everywhere. In the feed it has a second, often without sound. Find: field `silent_second`; three strangers, one second, phone size. Control 2 for the missing answer, 3 for the look. Basis: judgement; Google also advises to get to the point at once ([ABCD](https://business.google.com/en-all/resources/articles/abcds-of-effective-video-ads/)).

**PM-03 One idea in two wordings, called a test.** "Fresh cookies daily" and "Every day, fresh cookies". Making variations is easy for a model. If both fail, nothing was learned. Find: overlap of `idea` and text; cover the words and compare the pictures. Control 2. Basis: judgement.

**PM-04 A number or "best" without proof.** "500 happy customers". It came from a sample text or from nowhere. Buyers are deceived; platforms forbid misleading claims. Find: each number must stand in a claim that the ad names. Control 2 for form, 4 for truth: open the source. Basis: official, [misrepresentation](https://support.google.com/adspolicy/answer/6020955).

**PM-05 No offer.** A beautiful ad, and nobody can say what is sold, for how much and what to press. Find: fields `offer`, `cta`. Control 2. Write: thing, price, place, action. Basis: judgement.

**PM-06 False urgency, invented voices.** "Only 3 left", "our customers say". The style of ads that the model has read. Loss of trust, and a breach in many countries. Find: claims of kind `limit` and `quote`. Control 2. Write: the real limit or nothing. Basis: judgement and policy.

**PM-07 The offer ends before the ad.** The plan was copied from last month. People arrive and pay another price. Find: `until` and `offer_until` against `end`. Control 2. Basis: official, unavailable offers in [misrepresentation](https://support.google.com/adspolicy/answer/6020955).

**PM-08 Too long, or too few pieces.** Limits from memory. Text is refused or cut in the middle of the price. Find: counts against `data/rules.json`. Control 2. Basis: official; for Meta the numbers are advice, not refusal.

**PM-09 Wrong shape, words under the buttons.** One square picture for everything. The price lies under the reply field. Find: pixels, `safe_zone`, the preview. Control 2 for shape, 3 for place. Basis: official, [Reels sizes](https://www.facebook.com/business/ads-guide/update/image/instagram-reels).

**PM-10 The ad tells the reader who they are.** "Are you diabetic?", "عندك سكر؟". Textbooks praise "speak to their pain". Rejection, and a stranger feels watched. Find: word list for health, faith, money, person. Control 2 for listed words. Write: about the service, "a clinic for diabetes care". Basis: official, [personal attributes](https://transparency.meta.com/policies/ad-standards/objectionable-content/privacy-violations-personal-attributes/).

**PM-11 A promised cure, weight or income.** "Lose 10 kilos in a month", before and after. It is what such ads usually say. People may be hurt; ad and account suffer. Find: word list, and any health subject without a `policy_note`. Control 2, the rest 4. Basis: official, [health on Meta](https://transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness/), [health on Google](https://support.google.com/adspolicy/answer/176031).

**PM-12 Special category forgotten.** Loan, job, flat, politics as an ordinary campaign. Rejected or paused, and the audience rules are others. Find: field `special_category`, words in the text. Control 2. Basis: official, [special categories](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/special-ad-category).

**PM-45 A generated picture shows what nobody will get.** A cake with perfect layers, a room with a sea view. Quick and pretty. Refunds, comments, distrust. Find: field `ai`; put the picture beside the real thing. Control 2 as reminder, 4 for truth: the script does not see pictures. Labels change: read the platform's page today. Basis: judgement.
