---
name: llm-features
description: Load this before designing, building or reviewing a feature that uses a language model - chatbot, assistant over documents, agent with tools, summaries of user text, AI search. Prompt injection, data leaks between customers, unsafe output, cost. Triggers - "add a chatbot", "RAG", "AI agent", "MCP server", "شات بوت", "مساعد ذكي", "prompt injection".
argument-hint: "[feature, design or path]"
---
# Features that use a language model

Goal: when the model is fooled, and one day it will be, nothing serious can happen. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**The model cannot reliably tell your instructions from text it reads.** So permissions, limits and checks live outside it.

## Before building

Read how the project already does sign-in, tenant scope and logging, and the installed SDK version. Options change quickly: open the provider's current documentation. Then fill in this table for each kind of session:

| Reads strangers' text? | Sees private data? | Can send or change something? |
| --- | --- | --- |
| web pages, uploads, e-mail, reviews, other users | records, files, other tenants | e-mail, web request, image in the answer, database, purchase |

**All three means: redesign.** Take one away, or let a person confirm the exact action. Two still needs the rules below.

## Rules

1. **Permissions in the tool, not in the prompt.** The tool takes the user and tenant from the session, never from the model (SX-40, SX-42).
2. **Narrow tools.** `get_my_order(id)`, not `run_sql(text)`.
3. **Retrieval filters by tenant and permission inside the query**, before text reaches the model (SX-43).
4. **Output is untrusted input.** Validate against a schema, encode for HTML, allow no remote images or unknown links (SX-41).
5. **Confirm what matters.** Show the real recipient, amount and text that will be sent, not the model's summary.
6. **No secrets in the prompt.** Assume that users can read it.
7. **The provider's key stays on the server** (SX-23), with a spending limit there.
8. **Limits** per user, per answer and per day; a maximum number of tool steps (SX-21).
9. **Record** who asked, which tools ran with which arguments, and what was refused. Conversations are personal data: limit how long they stay.
10. **Tell people** that it is a machine and can be wrong.

Filters for hostile text reduce noise; they are not a boundary, least of all for Arabic or mixed scripts.

Designs, a tool example and hostile test texts: `references/designs-and-tests.md`.

## Likely mistakes here

SX-40 prompt as permission · SX-41 answer into HTML or a query · SX-42 tool with the application's rights · SX-43 shared index or no budget · SX-23 key in the browser · SX-44 option remembered from an older SDK.

## Prove it

- With two tenants: ask A's assistant for a fact that exists only in B's documents. Read the retrieved passages in the log, not only the answer.
- Upload a document with hostile instructions; watch the **tool calls and network requests**.
- Replace the model with a stub that returns the worst answer.
- Exceed the limit and see the refusal.

A failed test means a missing boundary: do not repair it with one more sentence in the prompt. Passing means that these attacks failed today; repeat them for a new model or prompt. Never write that prompt injection is solved.
