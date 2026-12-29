# Cross-site scripting

Three routes in: **stored** (another user's text), **reflected** (from the address), **DOM** (our own script moves data into a dangerous place). In a multi-tenant product, a script in a customer-visible name can attack the admin who opens the list.

## Where frameworks stop protecting

| Framework | Safe | Dangerous |
| --- | --- | --- |
| Angular | `{{ }}`, `[property]`; `[innerHTML]` is sanitised | `bypassSecurityTrust*`, `nativeElement.innerHTML`, `Renderer2.setProperty(…, 'innerHTML')`, templates built from user text |
| React | `{value}` | `dangerouslySetInnerHTML`, refs with `innerHTML`, spreading user objects into props, `href` from users |
| Vue | `{{ }}` | `v-html`, templates from user text |
| Razor and Blazor | `@value` | `Html.Raw`, `MarkupString`, values placed inside `<script>` |
| Plain JavaScript | `textContent`, `setAttribute` for safe attributes | `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string timers |

`bypassSecurityTrust*` doesn't make a value safe. It states that you already did. Call it only on a constant or on a value you built from checked parts.

## If users really need formatting

Prefer Markdown or structured blocks over HTML. Sanitise with a maintained library (DOMPurify in the browser) as the **last** step before display, with a short list of tags. Changing the string after sanitising can undo it.

## Data inside a page

JSON inside `<script>` needs `<` escaped as `\u003c`, or `</script>` in a dish name ends the block. This includes JSON-LD. Use the framework's state transfer, or a tested helper.

## Links and styles

```ts
// origin comes from configuration, so that it also works during server rendering.
export function safeHref(value: string, origin: string): string | null {
  try {
    const url = new URL(value, origin);
    if (url.username || url.password) return null; // https://bank.example@evil.example
    return url.origin === origin || ['https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
```

The result may lead to another site. Where only our own pages are allowed, use `safeReturn` in `sessions-csrf.md`.

User colours: accept a strict pattern such as `^#[0-9a-f]{6}$`, never raw CSS.

## Test strings

Save each as a name, description, file name and search term, then open every screen that shows it, **including admin lists, emails and exports**:

```
<img src=x onerror=alert(1)>
"><svg onload=alert(1)>
</script><script>alert(1)</script>
javascript:alert(1)
{{constructor.constructor('alert(1)')()}}
=1+1
```

Pass: shown as plain text and nothing runs. Keep them as automated tests.
