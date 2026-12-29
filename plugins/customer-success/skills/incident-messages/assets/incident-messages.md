# Incident messages

Fill in every [bracket], check with `check-message.mjs --type incident`, get a yes for text and recipients. Use only the languages of the recipients.

## 1 First

**English**
> [Service] problem: since [time] [who] can't [do what]. We're working on it and still looking for the cause. Meanwhile you can [way that was tried]. I'll write again at [time].

**مصري**
> من الساعة [الوقت] [مين] مش قادرين [يعملوا إيه]. شغالين عليها ولسه بندوّر على السبب. لحد ما ترجع ممكن [بديل اتجرّب]. هكتبلكم تاني الساعة [الوقت].

**خليجي**
> من الساعة [الوقت] [مين] ما يقدرون [يسوون إيش]. نشتغل عليها وللحين ندوّر السبب. لين ترجع تقدرون [بديل تمت تجربته]. بنكتب لكم مرة ثانية الساعة [الوقت].

## 2 Update, also without news

**English**
> [Time]: [what] still doesn't work. We've ruled out [plain words] and are now trying [plain words]. I'll write again at [time].

**مصري**
> الساعة [الوقت]: [إيه] لسه مش شغال. اتأكدنا إن المشكلة مش من [كلام بسيط]، ودلوقتي بنجرّب [كلام بسيط]. هكتبلكم تاني الساعة [الوقت].

**خليجي**
> الساعة [الوقت]: [إيش] للحين ما يشتغل. تأكدنا إن المشكلة مو من [كلام بسيط]، والحين نجرّب [كلام بسيط]. بنكتب لكم الساعة [الوقت].

## 3 Works again

**English**
> [What] works again since [time]; we checked it from outside. You [don't need to do anything / need to do this: one step]. [What may still be missing]. If something looks wrong, tell me here. I'm sorry that [effect on them].

**مصري**
> [إيه] رجع يشتغل من الساعة [الوقت]، وجرّبناه من بره. [مش محتاجين تعملوا حاجة / محتاجين تعملوا: خطوة واحدة]. [اللي ممكن يكون لسه ناقص]. لو في حاجة غريبة ابعتولي هنا. آسف إن [الأثر عليهم].

**خليجي**
> [إيش] رجع يشتغل من الساعة [الوقت]، وجرّبناه من برّا. [ما تحتاجون تسوون شي / تحتاجون: خطوة واحدة]. [اللي ممكن للحين ناقص]. إذا فيه شي غريب اكتبوا لي هنا. آسفين إن [الأثر عليهم].

## 4 Summary, days later

> On [date] from [time] to [time] ([zone]) [who] couldn't [do what].
> **Why:** [confirmed cause in plain words, confirmed by].
> **What we did badly:** [for example, our first message came late].
> **What has already changed:** [done and tested].
> **What still changes:** [only confirmed, with date].
> **Your data:** [result of the check, by whom; or "we're still checking, answer on [date]"].
> **For you:** [only what the user confirmed].
> [Name, reachable at]

## 5 Planned interruption

> On [day, date] from [time] to [time] ([zone]) [what] won't be available. [What still works]. Is this a bad time for you? Tell me by [day]. I'll write when it's finished.

> يوم [اليوم والتاريخ] من [الوقت] لـ [الوقت] [إيه] مش هيكون متاح. [اللي هيفضل شغال]. لو الوقت ده زحمة عندكم قولولي قبل [اليوم]. هكتبلكم أول ما نخلص.

## 6 Possible leak

No template on purpose. Read `references/hard-cases.md`; the user and a lawyer decide the text.
