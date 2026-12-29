<div dir="rtl">

# outreach

## بيعمل إيه

بيدوّر على المحلات والشركات اللي المنتج هيفيدها فعلًا، ويرتبها بدليل، ويكتب مسودة رسالة أولى خاصة بكل واحد، ويمسك المتابعة والزيارات والتجارب والردود في ملف واحد. عمره ما بيبعت حاجة. ومش بيختار العميل من المقابلات (`product`)، ولا بيعمل محتوى أو إعلانات (`marketing`)، ولا بيكتب عقود (`business`)، ولا بيخدم العميل بعد البيع (`customer-success`).

## التركيب

</div>

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install outreach@engineering-plugins
```

<div dir="rtl">

محتاج Node.js 20 أو أحدث. Git بيتستخدم بس عشان يتأكد إن ملف العملاء مش هيترفع. مفيش مكتبات ولا حساب ولا أداة مدفوعة.

## المهارات

| المهارة | امتى تستخدمها | بالإنجليزي | بالعربي |
| --- | --- | --- | --- |
| `target` | لسه مش واضح هيفيد مين، ونعرفه إزاي | "Who should we sell to first?" | "نبيع لمين الأول؟" |
| `find` | عايز قايمة حقيقية بمصادرها | "Find cafes that need this" | "دور على كافيهات محتاجة ده" |
| `message` | أول كلام مع محل معين | "Write the visit opening for L001" | "اكتبلي أقول إيه لـ L001" |
| `follow-up` | ماردش، أو متردد، أو قال لا | "He said maybe" | "قالي إن شاء الله" |
| `meet` | زيارة، أو مكالمة مسموحة، أو ديمو، أو اعتراض | "Prepare tomorrow's visit" | "جهزني لزيارة بكرة" |
| `pilot` | تجربة، أو أول موافقة | "They want a free trial" | "عايزين تجربة مجانية" |
| `partners` | حد ممكن يعرّفك على محل | "A supplier can bring clients" | "هيعرّفنا على صاحبه" |
| `pipeline` | شغل النهارده، والتسجيل، والتقارير | "Who is due today?" | "أتابع مين النهارده؟" |
| `ai-pitfalls` | تراجع حاجة جمعها أو كتبها AI | "Is this list real?" | "القايمة دي حقيقية؟" |
| `learn` | عايز تتعلم أول بيع | "What should I read?" | "اتعلم مبيعات منين؟" |

وفيه agent اسمه `outreach-reviewer` بيقرا القايمة والرسايل قبل ما توافق، ومابيغيّرش حاجة.

## السكريبتات

شغّلها من الفولدر ده. ملفات المثال بياناتها متألفة.

</div>

```
node scripts/leads.mjs check skills/pipeline/assets/leads.example.json
node scripts/leads.mjs rank skills/pipeline/assets/leads.example.json
node scripts/leads.mjs due skills/pipeline/assets/leads.example.json
node scripts/leads.mjs report skills/pipeline/assets/leads.example.json
node scripts/leads.mjs can skills/pipeline/assets/leads.example.json L001 visit
node scripts/leads.mjs phone 01000000001 EG
node scripts/check-message.mjs skills/message/assets/messages.example.json
node --test tests/scripts.test.mjs
```

<div dir="rtl">

أمر `can` هيرفض هنا، وده مقصود لأن المثال متألف. السكريبتات بتقرا الملفات اللي إنت بتحددها. `leads.mjs log` بس هو اللي بيكتب، وفي ملف العملاء بس. ولا واحد بيفتح لينك أو يستخدم النت.

## بيشتغل مع مين

- **بيستلم:** `demand-decision` من product، و`released-facts` من operations، و`message` من marketing، و`terms` من business، و`customer-signals` من customer-success.
- **بيسلّم:** `interview-list` لـ product، و`customer-questions` لـ product وmarketing، و`won-customer` لـ business وcustomer-success.

لو الـ plugins دي مش عندك، هيسألك إنت عن نفس المعلومات.

## الشروط

- **إنت اللي بتوافق** على كل مستلم ونص وقناة. لو النص اتغير، محتاج موافقة جديدة. وكمان الأسعار والخصومات والشروط واستخدام اسم العميل قدام الناس.
- **بيرفض:** واتساب لحد ماوافقش، والإرسال الجماعي، والتحايل على حدود المنصات، والقوايم المشتراة، وتخمين الأرقام، وبيانات الناس الخاصة، والنقل من خرايط جوجل، وادعاء معرفة مش حقيقية، وأي تواصل بعد ما حد يطلب نوقف.
- **الحدود:** 3 مرات من غير رد، بينهم 4 أيام على الأقل، و10 مسودات في المرة. أول اتنين تقدر تشددهم بس، مش تخففهم.
- **بيخزّن** ملف JSON واحد في المكان اللي تختاره. خليه برّه الـ repository وعليه تاريخ مسح، وإلا السكريبت هيطلع خطأ.

## اللي مايقدرش يعرفه

- مايعرفش المحل أو الرقم أو الملاحظة حقيقيين ولا لأ. لازم شخص يفتح المصدر.
- فحص الأرقام للشكل بس، لمصر ودول الخليج الستة.
- عدد المرات وطول الرسالة ومواعيد الزيارة تقدير مننا. والنص الخليجي لازم يقراه حد من البلد.
- القوانين وقواعد المنصات اتقرت يوم 2026-12-28، وفيه نصوص رسمية ماتفتحتش، ومكتوبة في `skills/message/references/law.md`. ده مش رأي قانوني.
- ورقة التجربة لازم محامي يراجعها.

## إيه اللي بيخرج برّه الجهاز

من السكريبتات ورسالة بداية الجلسة: ولا حاجة. ومفيش MCP server جواه. لما تطلب من Claude يدوّر على محلات، أدوات الويب بتاعته بتفتح صفحات عامة، ولو شغّلت استعلام خريطة فالمنطقة بتتبعت لخدمة الخرايط. ولو إنت موصّل إيميل أو كالندر أو CRM، بيستخدمهم بعد موافقتك بس. واللي Claude بيقراه بيبقى جزء من محادثتك معاه.

</div>
