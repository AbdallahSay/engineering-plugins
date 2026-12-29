<div dir="rtl">

# ui-ux (تصميم الواجهات)

## بيعمل إيه

بيقود الشغل اللي بيتشاف من أول الهدف لحد شاشات متراجعة: الخطوات، الأفكار، ترتيب الصفحة، الخطوط (والعربي بالتفصيل)، الألوان، المكونات، كلام الزراير، الحركة، أساسيات الهوية، وتقييم بدرجات من صور حقيقية للشاشة. `frontend` بيبني اللي اتقرر ويرجّعه يتراجع. مش بيكتب كود التطبيق (`frontend`)، ولا كلام الصفحات والبوستات (`content-creation`)، ولا الحملات (`marketing`)، ولا شغل البحث (`seo`).

**ده بديل `ui-ux-pack`. ماتشغلش الاتنين مع بعض: طريقتين للتصميم هيدّوك إجابتين.**

## التثبيت

</div>

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install ui-ux@engineering-plugins
```

<div dir="rtl">

محتاج Claude Code، و Node 20 أو أحدث، و Chrome أو Edge أو Chromium علشان الصور. مفيش حزم ولا حساب ولا أداة مدفوعة.

## المهارات

| المهارة | امتى | مثال إنجليزي | مثال عربي |
|---|---|---|---|
| `design` | أي شغل شكل، ابدأ من هنا | "Design the orders screen" | "صمم شاشة الطلبات" |
| `ideas` | مفيش اتجاه، أو الشكل زي أي موقع | "Give me three directions" | "عايز حاجة مختلفة" |
| `flows` | خطوات وفورم وتنقل وحالات | "People get lost in sign-up" | "الناس بتتوه" |
| `ease` | عايزها أسهل | "Too many clicks" | "بسّطها" |
| `visual` | ترتيب وألوان وصور وجداول | "The dashboard is messy" | "شكلها مش مظبوط" |
| `type` | اختيار خط أو تصليحه | "Which Arabic font?" | "أنهي خط؟" |
| `system` | توكنز ومكونات ووضع ليلي | "Screens don't match" | "الشاشات مش شبه بعض" |
| `brand` | ألوان وخطوط ونبرة في صفحة | "Make a brand kit" | "اعمل هوية بسيطة" |
| `words` | زراير وأخطاء وشاشات فاضية | "Fix this error message" | "الكلام مترجم" |
| `motion` | انيميشن وسحب | "The menu feels slow" | "الحركة تقيلة" |
| `review` | تقييم شاشة | "Is this good?" | "راجع التصميم" |
| `ai-pitfalls` | قبل ما تقول خلص | "Does it look AI-made?" | "شكله AI؟" |
| `learn` | مصادر وتمارين | "Where is this rule from?" | "اتعلم UI UX منين؟" |

الوكيل `design-critic` بيدّي درجات للصور من غير ما يعرف رأي اللي عملها، ومابيغيرش حاجة. وفي `assets/motion-recipes.html` حركات متجربة تبدأ منها.

## السكريبتات

شغّلها من الفولدر ده:

</div>

```
node scripts/contrast.mjs "#5f6b67" "#ffffff"
node scripts/scan-ui.mjs assets
node scripts/shots.mjs assets/motion-recipes.html --out shots-still --sizes phone --themes light
node scripts/shots.mjs assets/motion-recipes.html --out shots-moving --sizes phone --themes light --click "#menu-btn" --at 0,60,120,200
node scripts/type-specimen.mjs "Segoe UI" "Tahoma" --out specimen --sizes phone
node --test tests/scripts.test.mjs
```

<div dir="rtl">

بتقيس التباين، وتدوّر على العادات المتكررة في الكود، وتصوّر الصفحات ولحظات الحركة، وتكتب كلامك بكذا خط جنب بعض. لو رجع كود 1 يبقى فيه حاجات تبص عليها، مش عطل. سكريبتات الصور بتكتب بس في فولدر جديد إنت بتسميه.

## بيشتغل مع مين

- **بيستلم:** `requirements` من system-design، و`page-map` من seo، و`findings` من full-review، و`customer-signals` من customer-success، و`audience-insight` من marketing، و`page-copy` من content-creation.
- **بيسلّم:** `screens` لـ frontend و testing و full-review و content-creation، و`brand-kit` لـ frontend و marketing و content-creation و social.

كلام الزراير والأخطاء بيتكتب هنا، وكلام الصفحات بييجي من `content-creation`. لو الباقي مش متثبت، هيسألك إنت عن نفس المعلومات.

**مبني على** شغل برخصة MIT من [Emil Kowalski](https://github.com/emilkowalski/skills) و[Grant Evans](https://github.com/gwevans/skills) و[Jernej Kavka](https://github.com/jernejk/jkstack) و[Next Level Builder](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)، اتكتب من جديد وزاد عليه. وتقدر تستخدم شغلهم جنبه في مهام معينة. الحقوق والرخص في [NOTICE.md](NOTICE.md).

## الشروط

- إنت اللي بتوافق على الشاشات، بكلامك، بعد ما تشوف الصور. عمره ما هيكتب الموافقة بدالك.
- نظام التصميم بتاع مشروعك هو اللي بيمشي. وتصحيحاتك بتتسجل في `DESIGN.md` لو وافقت بس.
- بيرفض الآراء والأرقام المخترعة، والاختيارات اللي بتضحك على الناس، ونسخ تصميم حد، والخطوط والصور من غير حقوق.

## حدود معروفة

- الدرجات رأي، مش بحث مع مستخدمين. مايقدرش يقولك الناس حاسة بإيه.
- الفحص بيلاقي الأشكال المعتادة. لو طلع نضيف، ده مش معناه إن التصميم حلو.
- الصور من متصفح Chromium واحد. Safari و Firefox والموبايل الحقيقي والصفحات اللي ورا تسجيل دخول محتاجينك.
- العربي محتاج حد عربي يقراه. ومعلومات الخطوط من ديسمبر 2026.
- حالات التقييم مكتوبة، لكن لسه ماتشغلتش.

## إيه اللي بيخرج برا الجهاز

من رسالة البداية و`contrast` و`scan-ui`: ولا حاجة. سكريبتات الصور بتقفل الشبكة على الملفات المحلية، إلا لو كتبت `--allow-network`، وساعتها الصفحة بتحمّل اللي هي طالباه والسكريبت بيكتبلك أسماء المواقع. ولو كتبت عنوان، هيفتحه. مفيش MCP جوه الإضافة. وClaude ممكن يفتح صفحات عامة وهو بيبحث.

</div>
