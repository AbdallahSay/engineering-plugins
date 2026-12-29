<div dir="rtl">

# testing

## بيعمل إيه

بيساعد Claude Code يخطط الاختبارات ويكتبها ويصلّحها ويحكم عليها، علشان لما النتيجة تبقى خضرا يبقى ليها معنى: unit وintegration وAPI وcontracts والشاشات والمتصفح والضغط وبوابات الـ CI. مش شغلته يدوّر على ثغرات (`app-security`)، ولا يبني شاشات أو APIs ‏(`frontend` و`backend`)، ولا يصمم قاعدة البيانات (`database`)، ولا ينشر (`operations`).

## التثبيت

</div>

```text
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install testing@engineering-plugins
```

<div dir="rtl">

محتاج Claude Code وNode.js 20 أو أحدث، وGit لسكريبت `diff-tests`. سيرفر المتصفح محتاج كمان متصفح متثبت. أعمق جزء في الشرح عن .NET وSQL Server وAngular وPlaywright، لكن الطريقة تنفع مع أي تقنية.

## المهارات

| المهارة | إمتى | بالإنجليزي | بالعربي |
| --- | --- | --- | --- |
| `plan` | تقرر تختبر إيه وفي أنهي مستوى | "What should I test in this feature?" | "أختبر إيه في الجزء ده؟" |
| `unit` | القواعد والحسابات | "Write unit tests for the discount rule" | "اكتب unit tests لقاعدة الخصم" |
| `integration` | API وقاعدة بيانات حقيقية وcontracts | "Test that tenants can't see each other's data" | "اختبر إن كل عميل شايف بياناته بس" |
| `ui` | الشاشات والمتصفح وسهولة الوصول والـ RTL | "Write a Playwright test for sign-in" | "اعمل اختبار e2e لتسجيل الدخول" |
| `load` | السرعة والتحمّل | "How many users can it handle?" | "السيستم هيستحمل كام مستخدم؟" |
| `diagnose` | اختبار بيقع أحيانا أو بطيء أو بيقع في الـ CI بس | "This test fails sometimes" | "التيست بيفشل أحيانا" |
| `ci` | الـ pipeline وشروط الدمج | "Block merging when tests fail" | "امنع الدمج لو التيست وقع" |
| `review` | الحكم على اختبارات موجودة | "Would these tests catch a bug?" | "الاختبارات دي بتمسك bug بجد؟" |
| `ai-pitfalls` | قبل ما تقبل اختبارات كتبها AI | "Did the AI cheat in these tests?" | "راجع اختبارات الـ AI" |
| `learn` | التعلّم | "Teach me integration testing" | "عايز اتعلم testing" |

وفيه agent اسمه `test-reviewer` بيدي رأي مستقل، قراءة بس.

## السكريبتات

شغّلها من فولدر الـ plugin، أو سيب Claude يشغّلها.

</div>

```bash
node scripts/scan-tests.mjs <folder>
node scripts/diff-tests.mjs --base main <repository>
node scripts/test-report.mjs --min-tests 100 <run1> <run2>
```

<div dir="rtl">

- `scan-tests` بيقرا اختبارات C# وJavaScript وTypeScript وملفات الإعداد والـ workflows، ويطلّع اختبار من غير تحقق، أو اتخطّى في السكوت، أو بينتظر وقت ثابت.
- `diff-tests` بيقرا فروق Git ويقولك أنهي اختبار اتمسح أو اتوقف أو اتساهل فيه.
- `test-report` بيقرا تقارير TRX وJUnit ويطلّع المتذبذب والمتخطّي والناقص والبطيء.

عمرها ما بتغيّر ملف، ولا بتشغّل الكود بتاعك، ولا بتستخدم الشبكة. واللي بتطلّعه احتمالات محتاجة نظرة، مش أحكام.

## بيشتغل مع مين

بيستلم المتطلبات، وتصميم السيستم، والتهديدات، وخريطة الموديولات، والـ schema، وتصميم الفلوس، وعقد الـ API، والشاشات، والصفحات العامة، ودليل البناء، والملاحظات. وبيسلّم خطة اختبار. الأسماء في `handoff.json`. وكل مهارة تنفع لوحدها.

## الشروط

- المتطلب هو الحَكَم. لو الاختبار والمتطلب متعارضين، Claude بيقف ويقولك.
- مايقولش إن اختبار نجح من غير ما يشغّله.
- بيسأل الأول قبل: package جديدة، أداة بفلوس، حماية الـ branch، ضغط على أي سيستم، تنزيل متصفح.
- بيرفض يضعّف أو يوقف أو يمسح اختبار علشان النتيجة تخضرّ، وبيرفض يضغط على سيستم مش بتاعك.
- أي اختبار بيمسح بيانات لازم يرفض قاعدة بيانات مش واضح إنها للاختبار.
- السكريبتات مابتخزنش حاجة. سيرفر المتصفح بيحفظ لقطات الصفحات في فولدر بيانات الـ plugin.

## حدوده

- بيقلّل الغلط ومايمنعوش كله. الكتالوج فيه 55 غلطة وطريقة التحكم في كل واحدة، و10 منهم مالهمش غير سؤال مراجعة.
- مفيش سكريبت يعرف القيمة المتوقعة صح ولا لأ. واللغات غير C# وJavaScript وTypeScript مابتتفحصش.
- الإصدارات والتراخيص وسلوك الـ CI اتراجعوا يوم 2026-12-28.
- k6 وTestcontainers وPact ومثال الـ workflow ماتشغلوش. والـ 11 حالة اللي في `evals/` لسه ماتقارنوش بالـ plugin ومن غيره.
- ملف `skills/learn/references/sources.md` بيقول إيه اللي اتقرا ولحد فين.

## إيه اللي بيطلع برّه الجهاز

المهارات والسكريبتات ورسالة بداية الجلسة مابتبعتش حاجة بنفسها. سيرفر Playwright MCP ‏(`@playwright/mcp` 0.0.88) بينزل من npm أول ما يشتغل، وبيتصل بالصفحات اللي Claude يفتحها بيه. ما لقيناش فيه إعداد للتتبع، وماراقبناش اتصالاته. ولما Claude يراجع documentation بيزور مواقعها. وزي أي استخدام عادي، اللي Claude بيقراه بيبقى جزء من محادثتك معاه.

</div>
