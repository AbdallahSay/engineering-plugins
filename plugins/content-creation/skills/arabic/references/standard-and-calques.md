# Standard Arabic, and Arabic that was thought in English

## When standard is right

Mixed countries, legal or safety text, instructions, health and finance, most text inside pictures that will live long, and any dialect nobody can check. Standard does not mean heavy: short verbs, known words, one idea a sentence.

| ثقيل | خفيف |
|---|---|
| يتم العمل على توفير الخدمة من قبل فريقنا | يوفّر فريقنا الخدمة |
| قام العميل بإجراء عملية الدفع | دفع العميل |
| في حال رغبتكم في الاستفسار | إن كان لديك سؤال |
| يُعتبر من أهم المزايا أنه | أهم ما فيه أنه |
| بشكل سريع / بشكل يومي | سريعاً / يومياً |
| والذي بدوره يؤدي إلى | فيؤدي إلى |

## Calques: English in Arabic letters

Grammar checkers pass these, because the grammar is right. The thought is foreign.

| English behind it | What AI writes | Natural |
|---|---|---|
| at the end of the day | في نهاية اليوم | المهم، في الآخر |
| take it to the next level | خذ مطعمك إلى المستوى التالي | say what improves |
| look no further | لا تبحث أكثر | delete |
| say goodbye to… | قل وداعاً لـ… | name what stops |
| in the palm of your hand | في راحة يدك | من موبايلك |
| we've got you covered | نحن نغطيك | say what is included |
| it makes a difference | يصنع الفرق | say which one |
| don't hesitate to | لا تتردد في التواصل | كلمنا |
| whether you are… or… | سواء كنت … أو … | choose one reader |
| more than just a menu | أكثر من مجرد قائمة | say what it does |
| on the go | على الطريق | وإنت برّه |
| powerful features | ميزات قوية | the feature |

`check-text.mjs` knows several of these. The rest need this question: **would an Arab who knows no English have started the sentence like this?**

Structure also gives it away:
- A noun first in every sentence, where Arabic would begin with the verb.
- قام بـ or تم + noun instead of a verb.
- Commas between listed items where Arabic uses و.
- Adjectives in threes.
- A dash in the middle of each second sentence. The dash is not wrong; the habit is foreign.
- Possessives: "خدمتنا" "فريقنا" "رؤيتنا" in every line.

## Method instead of translation

1. From the English take a list: who, what changes, proof, action, forbidden words.
2. Close the English.
3. Say it aloud in Arabic to an imagined customer and write what you said.
4. Compare facts, not sentences: `check-text.mjs ar.md --before en.md` when both files use the same piece names; it compares numbers, marks and links.
5. Keep English product terms the way customers say them. A forced Arabic word nobody uses is also a translation.

## Example

> English: "Whether you run a small café or a busy restaurant, our powerful tool helps you save time so you can focus on what matters most."

> Translated: سواء كنت تدير مقهى صغيراً أو مطعماً مزدحماً، تساعدك أداتنا القوية على توفير الوقت لتركز على ما يهم حقاً.

> Written: نفد طبق؟ أخفِه من القائمة قبل أن يطلبه أحد.

The last one says less and means more. "Saves time" had no proof, so it went.

## Gender and address

Standard imperatives are masculine by default. For a general audience prefer the plural, a verbal noun (تعديل السعر من الهاتف) or a sentence about the thing. Do not write عزيزي/عزيزتي with a slash in public text.

## Diacritics

None by default. Add one mark where two readings are possible (عدّل، يُطلب، مُتاح), and always in the text given to a speech tool or an unsure speaker: see `voice`.
