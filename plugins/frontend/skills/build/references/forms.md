# Forms and saving

## Behaviour that good forms share

| Moment | Behaviour |
|---|---|
| Typing | No error before the person leaves the field, except to remove one already shown |
| Leaving a field | Check that field |
| Submit with errors | Show all, focus the first, keep the button enabled so that errors can be discovered |
| Saving | Ignore further submits, keep fields readable, say "Saving…" |
| Refused by the server | Field errors at the fields, the rest in a summary with focus or `role="alert"` |
| Network failure | Keep everything typed, offer another try with the same idempotency key |
| Success | Say so, go somewhere sensible, refresh what changed |
| Leaving with changes | Warn. `beforeunload` only while there are changes, and don't rely on it: phones often skip it |

## Fields

- `<label for>` on each one; a placeholder is an example, not a label.
- `autocomplete` with real tokens: `name`, `email`, `tel`, `street-address`, `one-time-code`, `current-password`, `new-password`. Don't block pasting.
- `inputmode="numeric"` with `type="text"` for codes, cards and phone numbers. `type="number"` is for quantities: it drops leading zeros and changes on scroll in some browsers.
- Font size of 16 px or more, or iOS zooms in.
- Group radios and checkboxes with `<fieldset>` and `<legend>`.
- Trim, but don't "correct" names. Accept spaces and Arabic digits in numbers and normalise them (FE-24).
- `disabled` fields are neither submitted nor focusable; `readonly` ones are both.

## Rules exist twice, decisions once

Client rules save a round trip. The server decides, always, and its answer has to fit the form. Agree on one shape, such as RFC 9457 problem details with an `errors` map from field to messages, and one function that maps it. Unknown fields go to the summary, never away.

Uniqueness, stock and permissions can change between check and save. An async check is a courtesy; the 409 has to be handled anyway.

## Angular 22: signal forms

```ts
readonly f = form(this.model, p => {
  required(p.name, { message: 'Enter a name.' });
  min(p.price, 0, { message: 'The price cannot be negative.' });
}, {
  submission: {
    ignoreValidators: 'none', // pending async checks block the submit (FE-22)
    action: async field => {
      this.failed.set(false);
      try {
        await firstValueFrom(this.http.post('/api/dishes', field().value()));
        return undefined;
      } catch (e) {
        if (e instanceof HttpErrorResponse && e.status === 409)
          return { kind: 'taken', message: 'This name is in use.', fieldTree: field.name };
        this.failed.set(true); // typed values stay
        return undefined;
      }
    },
    onInvalid: field => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
  },
});
```

```html
<form [formRoot]="f">
  <label for="name">Name</label>
  <input id="name" [formField]="f.name">
  <button type="submit" [disabled]="f().submitting()">Save</button>
</form>
```

- Import `FormRoot` and `FormField`. The field is called to read its state: `f.name().errors()`.
- The model is a writable signal; start each field with a real value, not `undefined`.
- Existing reactive forms are fine. Don't convert them unasked; `compatForm` lets both live together.
- In zoneless apps `patchValue` on a reactive form does not refresh the screen by itself (FE-06).

## React 19

`<form action={fn}>` with `useActionState` gives pending state and result. Uncontrolled inputs are **reset after the action finishes, also when it returned errors**: return the submitted values and use them as `defaultValue`, or typed text is lost (FE-20). `useFormStatus` works only in a component inside the form. A server action is a public endpoint: check permission and input in it.

## Vue

`v-model.number` leaves the text as it is when it cannot be parsed, so the type is still `string | number`. `v-model.lazy` for checks on leaving.

## Long forms

Save drafts on the server or in `sessionStorage` without sensitive fields, keyed by record and user. Clear them on success and sign-out. In several steps, each step has its own address, and the server checks everything again at the end.

## Files

Show size and type limits before choosing. Upload with progress and cancel: Angular 22's default Fetch backend reports no upload progress, so `provideHttpClient(withXhr())` is needed for it. The rest, such as content checks, is in `app-security:build`.
