---
name: brand
description: 'Load when a product needs a name treatment, logo use, colours, fonts and voice in one small kit, or when existing brand files must be turned into rules others can follow. Triggers: "brand", "branding", "brand kit", "logo", "identity", "voice", "براند", "هوية", "لوجو", "ألوان الشركة", "نبرة الكلام".'
argument-hint: "[brand files, site or description]"
---

# Brand basics

Goal: one page that makes screens, posts and ads look and sound like one place. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the kit as a picture first.

## Procedure

1. Collect what exists: logo files, colours in use, fonts, printed things, the way the owner speaks. Existing brand wins over taste.
2. Mark each item **given** (from the owner or a file), **measured** (from a rendered page) or **proposed** (yours). A colour picked from a photo is a proposal.
3. Fill the gaps from the subject, not from the trade: what is true here and not at the competitor next door. → `ui-ux:ideas`, `ui-ux:type`
4. Check rights: logo, photos, fonts. Unknown right means "do not use yet". → `references/fonts-rights.md`
5. Set the voice with three real sentences, and three the brand would never say. → `references/kit.md`
6. Render the kit on one real screen and one real post before calling it finished.

A new logo is a separate, human job. You can set the name well in a licensed typeface and say that this is what it is. Never copy or trace another mark.

## Delivers `brand-kit`

To `frontend`, `marketing`, `content-creation` and `social`: colours with measured contrast, fonts and licences, logo and images with rights, voice, and what not to use. Say apart what is a fact, what is proposed and what was not checked. The owner approves the kit; you don't.

If `marketing` already has a message or `content-creation` a voice that works, start from it. One voice, not three.

## Quick answers

| Asked | Do |
|---|---|
| "Match this site" | Study its order and spacing; colours, marks and pictures belong to them |
| No logo file, only a photo | Ask for the original; use the name in type until then |
| Brand colour fails contrast | Keep it for large areas, choose a darker shade for text |
| Two fonts in old files | Ask which is official before adding a third |

## Most likely mistakes here

UX-11 copied reference · UX-12 font by habit · UX-16 licence unchecked · UX-21 image without rights · UX-62 brand guessed and presented as fact.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" "<text>" "<background>"` for every pair in the kit.
- Every font and picture has a licence, a source link and the date it was read.
