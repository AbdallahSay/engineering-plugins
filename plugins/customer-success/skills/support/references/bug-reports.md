# Bug reports that developers can use

Simon Tatham's essay has been the reference for decades. The core: describe so that someone can see it happen, keep facts and guesses apart, give symptoms before your diagnosis, and copy the error text exactly.

## Template

```
Title: [what fails] when [condition]            e.g. Search shows nothing when the word has a hamza
Harm: who can't do what now, how many customers affected, priority
Steps to reproduce (numbered, from a known start)
Expected:
What happened (exact text, error number):
When: date, time and time zone; first seen; every time or sometimes
Where: version, address, browser, device, language, network
Customer number (not name): ; permission to look: yes/no, until
Tried already:
Guess (marked as guess):
The customer expects the next message by:
```

Check it with

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" <report.txt> --type bug
```

It looks for the six parts most often forgotten and for phone numbers, addresses and card numbers. It cannot tell whether the steps work.

## Questions that get facts from a busy owner

- «ابعتلي صورة للشاشة وهي واقفة.»
- «حصلت الساعة كام تقريبًا؟»
- «على موبايلك إنت بس ولا على موبايل حد تاني كمان؟»
- «كنت بتعمل إيه قبلها على طول؟»

One or two at a time, not the whole form. Fill in the form yourself.

## Reproduce first

1. Same version, same kind of phone, same language, demo account.
2. Works for you? Change one thing at a time: mobile data, not signed in, long name, Arabic digits.
3. Still not? Write "not reproduced" with what you tried. That is a useful fact. Don't close it for that reason.

## Is it one bug or five?

Search the open list by symptom, not by the customer's words. Add the new customer to the existing report: "4 customers since Sunday" changes its priority. Different symptoms at the same minute may be one incident: `incident-messages`.

## A form in the repository

GitHub's issue forms can mark fields as `required`, but the documentation says that this works in public repositories only, and the schema is still in preview (checked 2026-12-28). In a private repository the check has to be the script above or a person. Don't put customer names in a public repository, ever.

## Close the circle

When it is live (`released-facts`, not "merged"), try the customer's own steps, then write to each customer in the report. Many learn that their report mattered from this message alone. The user approves the text once and the list of recipients.
