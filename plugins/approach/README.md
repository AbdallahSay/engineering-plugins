# approach

## What it does
Leads work from an idea to customers in eight stages. It finds the current stage, orders the tasks, and goes back to the stage where a problem was created when a gate fails. It does not hold the knowledge of each field; the other plugins do.

## Install
```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install approach@engineering-plugins
```
Needs Node.js 20 or later. It works alone, with weaker checks for the fields whose plugin is missing.

## Skills
| Skill | When | English | Arabic |
| --- | --- | --- | --- |
| `lead` | A new piece of work, or "what next?" | "I have an idea for a product, lead me" | "عندي فكرة، امشي بيها معايا" |
| `start` | A project with no recorded stage | "Which stage is this project in?" | "المشروع ده في أنهي مرحلة؟" |
| `gate` | Before moving on or saying "done" | "Are we ready to release?" | "جاهزين للإطلاق؟" |
| `return` | A gate failed or a decision changed | "The same bug is back" | "المشكلة رجعت تاني" |
| `raise` | After every finished round, unasked | "Make it stronger" | "طوّره وخليه أجمد" |
| `learn` | A mistake or a discovery, in any project | "Don't repeat this" | "الغلطة دي ما تتكررش" |
| `today` | A session opens with something due, or you want a plan by weeks | "What do I do today?" | "نعمل إيه النهارده؟" |
| `manage` | Several projects at once, or a marketing decision | "Run my business" | "دير شغلي ووجّهني" |
| `handoff` | Work moves to another plugin or session | "Continue this in a new session" | "سلّم الشغل لجلسة تانية" |

## Scripts
Run from the project folder, with the path of the installed plugin:
```
node scripts/approach.mjs --help     # stages, decisions, tasks, gates
node scripts/handoff.mjs --help      # templates and checks for handovers
```
They read and write `.approach/` in the project, and the lessons in `~/.claude/approach/`. They run no other command and use no network.

## Works with
Every other plugin here, through the list in `contracts/handoffs.json`. Each handover separates facts, assumptions and what was not checked.

## Early checks
Speed, search, security, data, access, operations, money, launch and truth each get a target in stage 1. The tool then refuses every gate whose stage can spoil one of them until somebody has looked, with evidence. So a slow design or a page that search engines cannot read is found in design, not after release. Changing a target needs your words.

## Learning
Lessons are kept for all your projects in one file. Each says when it applies, what to do and how to see the mistake. A failure or a repair that was worth it must teach something before the gate opens, and a gate asks for the lessons of its stage in every later project. A lesson that comes back needs a stronger check; after two times, a real test. Seven at most are asked at one gate, and a lesson that stays clean eight times rests.

## Agenda
What is to be done, on which day, by you or by Claude, for all projects in one file on this computer. The first session of a day tells you what is late and what is due. It speaks only when a session opens, and a date is never permission to publish, send or pay.

A goal that runs for months, such as readers for a blog, is reviewed every seven days: numbers, what the week taught, one new thing studied, and a new plan for two weeks. The tool refuses a review while tasks are late or the next weeks are empty.

## Decisions
For several goals together it chooses which one gets the week and writes each larger decision down before the result is known: what it rests on, how strong that is, the best other way, what should be seen, how sure, and when somebody looks. The tool refuses a guess that claims to be sure, and a new decision while an old one waits for its judgement. After ten results it says whether it was too sure.

A goal can lead the week, and only that week. When you give something up, `close` and `agenda end` stop its reminders and keep its files; only your words open it again. The agent `plan-critic` reads a plan or decision without knowing the reasons behind it.

## Conditions
- Lessons add checks. They never remove one or an approval, and deleting one needs your words.
- You approve four gates: idea, hard decisions, screens, release. The tool refuses to pass them without your words.
- Passing a gate is never permission to deploy, publish, send, pay or delete. Each needs its own yes.
- A decision you approved changes only with your approval.
- The third failure of a gate for the same cause stops the work until you choose.
- State is kept in `.approach/state.json` in your project. Keep secrets and personal data out of it, and decide yourself whether to commit it.

## Known limits
- Lessons stop known mistakes, not new ones. They live on this computer only, and the tool cannot tell whether somebody really looked. It refuses e-mail addresses, phone numbers, keys and server addresses, but it cannot recognise a customer's name.
- An early check lowers the chance of a late surprise; it does not remove it. Real users and real data still show new things.
- It records evidence and cannot tell whether it is true.
- It relies on Claude naming the decisions a result depends on. A forgotten one is not rechecked.
- The gate conditions are professional judgement, not a standard.

## Sent outside the computer
Nothing. At session start a hook prints a short fixed note, the number of lessons, how many tasks are due, and the stage number if the project has a state file.
