# paid-media

## What it does

The media buyer for Meta (Facebook, Instagram, click to WhatsApp) and Google (Search, Performance Max, YouTube, local). It works only when the plan says that paid reach is needed. **Before any money it checks what the others made: audience, hook, creative, offer, page, tracking. If something will make the ad fail, it refuses to spend and sends exact notes to the one who can fix it.** After spending it reads the numbers, says where people were lost and how sure that is, and sends notes again.

It does not decide whether to advertise or the total money (`marketing` and you), make the creatives (`content-creation`), change the page (`frontend`), post for free (`social`) or set prices (`business`). It is written for small budgets, Egypt and the Gulf first, Arabic and English.

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install paid-media@engineering-plugins
```

Needs Claude Code, and Node 20 or later for the scripts. No package to install.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `preflight` | Always, before money | "Is this ad ready?" | "الإعلان جاهز؟" |
| `meta` | Setting up or repairing Meta ads | "My ad was rejected" | "الإعلان مش بيصرف" |
| `google` | Search or Meta, keywords, Google Ads | "Keywords for a clinic" | "كلمات مفتاحية لعيادة" |
| `budget` | What a result may cost, test size, limits, tax | "How much should I spend?" | "أصرف كام؟" |
| `launch` | Drafts, approval, first 48 hours | "Create the campaign" | "شغّل الحملة" |
| `read` | Results: stop, keep or change | "Which ad won?" | "ليه الإعلان غالي؟" |
| `ai-pitfalls` | Doubting AI advice about ads | "Did you invent this cost?" | "الرقم ده منين؟" |
| `learn` | Learning, or asking for a source | "Teach me ads" | "اتعلم إعلانات منين؟" |

The agent `ad-reviewer` checks a plan or a result independently and changes nothing.

## Scripts

Run them from this folder:

```
node scripts/preflight.mjs assets/ad-plan.md --today 2027-01-20
node scripts/preflight.mjs assets/google-search-plan.md --today 2027-01-20 --notes
node scripts/budget.mjs afford --margin 90 --close 18/40
node scripts/budget.mjs test --afford 40 --budget 2400 --versions 2 --tax 14% --platform meta
node scripts/budget.mjs read A=1200:52000:640:520:34:15 B=1200:50000:600:180:11:5 --afford 40 --real-sales 22
node --test tests/scripts.test.mjs
```

`preflight.mjs` reads the plan, the page text and the pictures it names, and lists blockers and warnings. `--launch` also asks for an approval whose fingerprint breaks when anything in the plan, page text or pictures changes. `budget.mjs` calculates with your numbers and shows its formulas; it knows no market averages. Neither writes a file or uses the network. The example plan is dated January 2027, so the first two commands name a day.

## Works with

- **Receives:** `ad-brief` and `audience-insight` (marketing), `content-pack` (content-creation), `released-facts` (operations), `social-results` (social).
- **Delivers:** `ad-notes` to marketing, content-creation, frontend and product (price); `ad-results` to marketing, content-creation, social and business.

Without them it asks you seven short questions.

## Conditions

- **Needs your yes in chat each time:** creating, switching on, raising, editing a live ad, connecting an account, uploading people. The yes covers one account, content, amount and period.
- **Drafts are paused.** You switch them on. You type card data and passwords yourself, on the platform's page.
- **It refuses:** invented reviews and costs, false scarcity, promised cures or profits, hiding the real page, a new account to escape a ban, customer lists without consent.
- **Any tool or none:** it uses the ads connector that your session has, and always has a way by hand in Ads Manager.
- **Stores** only files you ask for in your project: plan, notes, results. Keep customers' data out of them.
- Your project's own rules win.

## Known limits

- It cannot know whether an ad will work or the platform will accept it, and it promises neither.
- The script does not judge a hook, see inside a picture or open your page. Claude looks, and says what is judgement.
- Word lists cover English and common Arabic. A breach in other words can pass.
- Platform limits were read on 2026-12-28. After 90 days the script warns. Menus change more often.
- Google's tax rules for the Gulf could not be read. Tax notes are questions for an accountant.
- Small budgets show large differences and clear failures, nothing finer.

## Sent outside the computer

By the scripts and the session note: nothing. No MCP server is bundled. Claude may open public help pages to check a rule. If you have connected an ads tool, Claude may read from it; what it creates there after your yes goes to that service and the platform.
