# Tokens

A token is a decision with a name. Not every number deserves one.

## Three layers at most

1. **Raw**: `green-700: #17605a`. Never used directly in a screen.
2. **Role**: `action`, `on-action`, `surface`, `text`, `text-quiet`, `line`, `danger`. Screens use these.
3. **Component**: `button-height`. Only when a component really differs.

Small product: layer 2 alone is enough. Dark theme changes layer 2, and nothing else.

## A set that carries most products

| Group | Roles |
|---|---|
| Colour | page, surface, line, line-strong, text, text-quiet, action, on-action, focus, danger, warning, success |
| Text | small, body, strong, title, page-title, plus one display size for public pages |
| Space | 4 8 12 16 24 32 48 64 |
| Radius | control, container, round |
| Depth | flat, floating |
| Motion | press, small, large; enter, move |
| Width | reading, page |

Name by job. `card-blue-2` breaks on the day the card turns green.

## From an existing product

1. List values from code with counts: `scan-ui.mjs` shows sizes and colours.
2. Group those that differ by an eye's width. Keep the one used most, or the one that passes contrast.
3. Map old to new in a table, and let the user see where a screen will change.
4. Change one group at a time, with pictures before and after.
5. Add a check that refuses new raw values. → `frontend`

## Format

Use what the project uses: CSS custom properties, a theme file, a Tailwind theme. For exchange between tools there is the Design Tokens Community Group format with `$value` and `$type` ([repository](https://github.com/design-tokens/community-group)). Look up its current state before you rely on a detail.

`contrast.mjs` reads CSS or JSON tokens, in both themes, and names the pairs it guessed.

## Write down

For each role: value in light and dark, what it is for, what it is **not** for. Example: "line: between rows. Not for edges of fields, contrast 1.4."

## Signs of trouble

- Designers and developers use different names.
- A role is used once. → Make it a value.
- `!important` or raw hex next to tokens. → The role is missing or its name is unclear.
- Sixty greys "for later". → Delete those without a screen.
