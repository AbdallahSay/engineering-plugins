<div dir="rtl">

# marketing

## بيعمل إيه

بياخد منتج حقيقي ويطلّع منه خطة، ورسالة، وجدول محتوى، وتجارب إعلانات صغيرة، وردود، وتقرير صادق. وبيراجع كل قطعة قبل ما تنزل للناس. مش بيعمل البوستات والفيديوهات نفسها (ده شغل `content-creation`)، ولا بيثبت إن فيه طلب أو يحدد السعر (`product`)، ولا بيشتغل على البحث (`seo`)، ولا بيكلم ناس غريبة (`outreach`)، ولا بيصمم الهوية.

## التركيب

</div>

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install marketing@engineering-plugins
```

<div dir="rtl">

محتاج Claude Code، و Node 20 أو أحدث للسكريبتات. مفيش مكتبات تتثبت، ولا حساب، ولا أداة مدفوعة.

## المهارات

| المهارة | امتى تستخدمها | بالإنجليزي | بالعربي |
|---|---|---|---|
| `plan` | تختار هتسوّق فين، أو تجهّز إطلاق | "Plan our launch" | "ننزل المشروع إزاي؟" |
| `reach` | تعرف مين هيقف، وليه، وبأي كلام وصورة | "Nobody sees our posts" | "محدش بيشوف البوست" |
| `personal` | تسوّق لشخص، مش لمنتج | "Help people find me and my work" | "سوّقلي أنا، مش المشروع" |
| `message` | تحدد هتقول إيه | "What is our promise?" | "نقول إيه للناس؟" |
| `calendar` | ترتّب محتوى كام أسبوع | "Two weeks, three hours a week" | "اعمل جدول محتوى" |
| `brief` | تطلب قطعة تتعمل | "Brief a reel about delivery" | "عايز فيديو عن التوصيل" |
| `ads` | قبل ما تدفع أي فلوس | "Which ad should we test?" | "عايز أعمل إعلان ممول" |
| `reply` | تعليقات، تقييمات، واتساب لناس وافقت | "Reply to this review" | "رد على الكومنت ده" |
| `measure` | لينكات الحملات والنتايج | "Which channel worked?" | "الحملة جابت كام؟" |
| `review` | قبل أي نشر | "Can we publish this?" | "ينفع ننزله؟" |
| `ai-pitfalls` | لما تشك في كلام عمله الـ AI | "Did you make this up?" | "الرقم ده منين؟" |
| `learn` | عايز تتعلم تسويق | "What should I read first?" | "اتعلم تسويق منين؟" |

وفيه agent اسمه `marketing-reviewer` بيراجع الإطلاق أو البوستات لوحده، ومش بيغيّر أي حاجة.

## السكريبتات

شغّلها من الفولدر ده:

</div>

```
node scripts/check-posts.mjs assets/calendar.md
node scripts/check-audience.mjs assets/audience.md
node scripts/utm.mjs build --url https://example.com/box --source instagram --medium social --campaign opening
node scripts/utm.mjs check assets
node scripts/ad-test.mjs plan --base 2% --lift 50%
node scripts/ad-test.mjs read A=3000:60 B=3000:99 --planned 3000
node --test tests/scripts.test.mjs
```

<div dir="rtl">

الأول بيقرأ ملف المحتوى، وملف الادعاءات اللي جنبه، وملفات الصور والفيديو المكتوبة فيه. التاني بيتأكد إن ملف الجمهور ليه مصادر وإن البدايات مختلفة بجد، وهيطلّع ملاحظات على القالب الفاضي لحد ما تملاه. اللي بعدهم بيعملوا لينكات الحملات ويقارنوا أسماءها. وآخر اتنين بيحسبوا على الأرقام اللي إنت كاتبها، ويوروك المعادلة. ولا واحد فيهم بيكتب ملف، أو يفتح لينك، أو يستخدم الإنترنت.

## بيشتغل مع مين

- **بيستلم:** `demand-decision` من product، و`released-facts` من operations، و`page-map` من seo، و`brand-kit` من ui-ux، و`content-pack` من content-creation، و`customer-questions` من outreach، و`customer-signals` من customer-success، و`social-results` من social، و`ad-notes` و`ad-results` من paid-media، و`published-article` و`blog-results` من blog.
- **بيسلّم:** `message` لـ outreach وseo وcontent-creation وcustomer-success، و`content-brief` لـ content-creation، و`audience-insight` لـ content-creation وsocial وpaid-media وui-ux وseo، و`approved-posts` لـ social، و`ad-brief` لـ paid-media.

لو الـ plugins دي مش عندك، هيسألك عن نفس المعلومات، وعنده طريقة قصيرة للبوستات والفيديوهات البسيطة.

## الشروط

- **لازم موافقتك كل مرة:** النشر، والجدولة، والإرسال، والرد، والدفع. والموافقة على نسخة واحدة محددة، على حساب محدد، في وقت محدد.
- **كل معلومة ليها مصدر** في ملف الادعاءات. مفيش مصدر، يبقى مش هتتكتب.
- **بيرفض:** آراء عملاء أو أرقام أو شعارات متألفة، واستعجال كداب، وتفاعل مشترى أو متفق عليه، ورسايل بالجملة لناس ما وافقتش، ونسخ كلام المنافسين.
- **المجاني الأول:** كل شغلانة ليها طريقة من غير أداة مدفوعة. الإعلان نفسه بفلوس، وإنت اللي بتحط الحد.
- **بيخزّن:** الملفات اللي تطلبها بس، جوه مشروعك: الخطة والجدول والادعاءات. ما تحطش ورق الموافقات أو بيانات العملاء في مشروع مفتوح للناس.
- قواعد مشروعك هي اللي بتمشي.

## حدوده

- مش بيعرف إن كان المصدر صح، أو الصورة مرخّصة، أو الشخص وافق فعلًا. بيطلب الدليل.
- مش بيبص جوه الصور والفيديو.
- قوايم الجمل بتغطي الإنجليزي والمصري وشوية خليجي. لسه محتاج حد من أهل البلد يقرأ.
- حدود المنصات اتراجعت يوم 2026-12-28. بعد 90 يوم الفاحص هينبهك.
- الكلام عن القانون في مصر والسعودية والإمارات أسئلة تسألها لمحامي، مش استشارة.
- أي نصيحة مكتوب عليها "judgement" خبرة، مش إثبات. ومفيش وعد بأي نتيجة.

## إيه اللي بيخرج برّه الجهاز

من السكريبتات والرسالة اللي في أول الجلسة: ولا حاجة. ومفيش أي MCP server جواه. كلود ممكن يفتح صفحات عامة لما يحتاج يتأكد من تاريخ أو قاعدة. ولو موصّل أداة جدولة أو إعلانات أو تصميم، ممكن يقرأ منها، أو يعمل مسودة إنت طلبتها. أي حاجة غير كده بتستنى موافقتك.

</div>
