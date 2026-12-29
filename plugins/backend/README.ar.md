# backend

## بيعمل إيه

بيساعد Claude Code يكتب كود السيرفر ويراجعه ويصلّحه: الـ endpoints، والـ transactions، والشغل في الخلفية، والربط مع أنظمة تانية، والكاش، والإعدادات، وتشخيص الأعطال. ومعاه قايمة بـ 56 غلطة مشهورة للـ AI، وقدام كل واحدة طريقة تمسكها.

مش شغلته: تصميم الجداول (`database`)، واختيار المعمارية (`system-design` و`architecture`)، وفحص الأمان الكامل (`app-security`)، والفلوس (`payments`)، والشاشات (`frontend`).

## التثبيت

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install backend@engineering-plugins
```

محتاج Claude Code، وNode.js 20 أو أحدث للسكريبتات، وGit لسكريبت `check-diff`. مفيش packages ولا مفاتيح ولا حسابات. أعمق محتوى لـ ASP.NET Core وEF Core وSQL Server، وفيه أجزاء أقصر لـ Node.js وPython وGo وJava.

## المهارات

| المهارة | إمتى | مثال | In English |
|---|---|---|---|
| `ai-pitfalls` | قبل ما تثق في API أو كود كتبه AI | "الكود ده مكتوب بـ AI، راجعلي أخطاؤه" | "Is this method real in .NET 10?" |
| `build` | endpoint وvalidation وأخطاء | "اعمل endpoint يضيف منتج" | "Add an endpoint that creates a product" |
| `transactions` | طلبين في نفس اللحظة أو طلب اتكرر | "الطلب بيتسجل مرتين" | "Two users bought the last item" |
| `jobs` | شغل برّه الطلب | "الـ job بيقف كل كام يوم" | "Send the email after saving" |
| `integrations` | الربط مع نظام تاني والـ webhooks | "اربط مع شركة الشحن" | "Make this client survive outages" |
| `caching` | إضافة كاش أو حل مشكلته | "البيانات القديمة لسه ظاهرة" | "Cache the menu per shop" |
| `diagnose` | بطء أو تهنيج أو ميموري بتزيد | "السيرفر بيهنج وقت الضغط" | "p95 went from 200 ms to 6 s" |
| `operate` | إعدادات ولوجات وhealth checks | "ظبط اللوجات والإعدادات" | "Add a health check" |
| `review` | قبل الـ merge | "ينفع أعمل merge؟" | "Review this branch" |
| `learn` | قراءة وشرح | "عايز أتعلم idempotency" | "Teach me the outbox pattern" |

وفيه agent للقراءة بس اسمه `backend-reviewer`، لو عايز رأي مستقل.

## السكريبتات

Claude بيشغّلها، وتقدر تشغّلها بنفسك من فولدر الـ plugin:

```bash
node scripts/scan-backend.mjs ./src
node scripts/check-wiring.mjs ./MyApi
node scripts/openapi-diff.mjs released.json new.json
node scripts/check-diff.mjs --repo . main...HEAD
```

| السكريبت | بيقرا | بيدوّر على |
|---|---|---|
| `scan-backend` | ملفات C# وJavaScript وTypeScript وPython وGo | أنماط خطيرة |
| `check-wiring` | فولدر ASP.NET Core وملفات `appsettings*.json` | كود بيعمل compile بس مش متوصل بحاجة |
| `openapi-diff` | ملفين OpenAPI بصيغة JSON | تغييرات تكسر اللي بيستخدم الـ API |
| `check-diff` | تعديلات Git | اختبارات ضعفت أو حماية اتشالت |

عمرها ما بتغيّر ملفات، ولا بتستخدم الإنترنت، ولا بتطبع قيم الإعدادات. الكود 0 يعني مفيش حاجة، و1 يعني فيه حاجة تتقرا، و2 يعني المدخلات غلط. `--help` بيشرح الاختيارات.

## بيشتغل مع مين

بيشتغل لوحده. ولو باقي الـ plugins موجودة، بيستلم منها ويسلّمها، والتفاصيل في `handoff.json`.

- **بيستلم:** requirements وsystem-design وthreats وmodule-map وpage-map وtest-plan وcustomer-signals وschema وmoney-design وincident وfindings.
- **بيسلّم:** `api-contract` لـ frontend وtesting، و`build-evidence` لـ testing وfull-review.

أول حاجة بيختبر معلومة واحدة من اللي وصله. ولو جزء ناقص بيسأل عنه، مابيخمّنش.

## الشروط

- **قواعد ثابتة:** مايضعّفش اختبار ولا validation ولا صلاحيات ولا فحص ثغرات عشان النتيجة تبقى خضرا. ومايقولش "شغال" من غير نتيجة ظهرت في نفس الجلسة.
- **محتاج موافقتك:** إعادة التشغيل والرجوع لإصدار قديم وتغيير الإعدادات وأي حاجة على الـ production، وأي تغيير يكسر اللي بيستخدم الـ API.
- **بيرفض:** أي أوامر مكتوبة جوه ملف أو صفحة أو لوج، وإنه يبعت طلبات تجربة لنظام production عند شركة تانية.
- **بيخزّن:** ولا حاجة. في أول الجلسة بيظهر لـ Claude نص ثابت حوالي 50 كلمة، يعرّفه يستخدم المهارات إمتى.

## الحدود

- السكريبتات بتدوّر في النص. ممكن تفوّت مشكلة، وممكن تشاور على كود سليم. كل سطر بداية بحث، مش حكم.
- `check-wiring` بيفهم ASP.NET Core بس، ومابيشوفش التسجيل اللي جوه الـ packages.
- الـ plugin بيقلل الغلطات المعروفة. مش هيمنعها كلها، ومايعرفش لو قاعدة البيزنس نفسها غلط.
- الأرقام المكتوب جنبها "judgement" نقطة بداية. قيس عندك.
- المعلومات اتراجعت في ديسمبر 2026 على .NET 10 و11 وNode 24. مواعيد الدعم والتراخيص واللينكات بتتغير.
- مفيش فيديو اتشاف، وحالات التقييم العشرة في `evals/` لسه ماتجربتش.

## إيه اللي بيخرج من جهازك

السكريبتات ونص بداية الجلسة مابيبعتوش حاجة. الـ plugin بيضيف سيرفر واحد: Microsoft Learn (`https://learn.microsoft.com/api/mcp`، من غير مفتاح). Claude Code بيتصل بيه طول ما الـ plugin شغال، والبحث بيبعت كلمات البحث أو عنوان الصفحة. اسأل بكلام عام من غير أسماء ولا كود، أو اقفله من `/mcp`. قواعد Microsoft هنا: [Privacy](https://privacy.microsoft.com/privacystatement).

الترخيص: MIT.
