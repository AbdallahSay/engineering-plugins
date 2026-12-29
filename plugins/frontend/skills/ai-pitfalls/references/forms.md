# Forms and saving

### FE-18 Optimistic update without a way back
- **AI writes** The heart turns red, the request goes out, and nobody looks at the answer.
- **Looks right** It feels fast, and the request nearly always succeeds.
- **Breaks** The screen claims something the server refused. Two quick clicks can also end in the wrong final state.
- **Detect** Block the request and click.
- **Correct** Keep the previous value, restore it on failure and say so; refetch when the last mutation settles. Never optimistic for money, stock or deletion.
- **Control 3, test** Test with a 500 answer: the old value returns and a message appears.
- **Basis** [Optimistic updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)

### FE-19 Double submit
- **AI writes** A submit handler with no pending state, or automatic retry on a POST.
- **Looks right** One click makes one request.
- **Breaks** Double click, Enter plus click, or a retry after a timeout creates two orders.
- **Detect** Double-click with the network slowed down.
- **Correct** Ignore submits while pending, and an idempotency key made when the form opens. The button alone is not protection: the server must reject repeats.
- **Control 3, test** `await button.dblclick()`, then expect exactly one request; and the same key on a retry.
- **Basis** judgement

### FE-20 Typed text lost
- **AI writes** Form reset in `finally`, form replaced by an error page, or remounted when data refetches.
- **Looks right** The success path clears the form as asked.
- **Breaks** Ten minutes of typing gone because of one failed request.
- **Detect** Fill in, fail the save, look. Then with a background refetch while typing.
- **Correct** Reset only after success. Initialise from data once, by record id, not on every refetch.
- **Control 3, test** Test: fill, answer 500, expect the inputs to keep their values.
- **Basis** judgement

### FE-21 Server's objections not shown
- **AI writes** Client rules only; every server error becomes "Something went wrong".
- **Looks right** The client rules look complete.
- **Breaks** "Name already used" reaches the user as a dead end.
- **Detect** Send a value only the server can refuse.
- **Correct** Map field errors from the response to fields, the rest to a summary, and move focus to the first. Client rules are convenience; the server decides.
- **Control 3, test** Test with a 409 or 422 body: the message is next to the field, linked by `aria-describedby`.
- **Basis** [Submitting signal forms](https://angular.dev/guide/forms/signals/form-submission)

### FE-22 Submit while a check is running
- **AI writes** An async "is it free?" validator, and a submit that trusts `invalid()`.
- **Looks right** `invalid()` is false, so it must be valid.
- **Breaks** A pending check is neither valid nor invalid. Angular's `submit()` lets pending validators through by default.
- **Detect** Slow the check down and press Enter.
- **Correct** `submission: { ignoreValidators: 'none', ... }`; in reactive forms wait for `status !== 'PENDING'`.
- **Control 1, made impossible** That option blocks the submit. The server still checks uniqueness, with a constraint.
- **Basis** [Submitting signal forms](https://angular.dev/guide/forms/signals/form-submission)

### FE-23 Button that submits by accident
- **AI writes** `<button (click)="addRow()">` inside a form.
- **Looks right** It has its own handler.
- **Breaks** `type` defaults to `submit`: adding a row saves the form.
- **Detect** Rule BUTTON_NO_TYPE.
- **Correct** `type="button"` on everything that is not the submit.
- **Control 2, automatic check** BUTTON_NO_TYPE, `@angular-eslint/template/button-has-type`, `react/button-has-type`.
- **Basis** [MDN button](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button)

### FE-24 Numbers and dates misread
- **AI writes** `Number(value)`, `parseFloat(text)`, `new Date('2026-03-01')` for a birthday.
- **Looks right** Fine with Latin digits, in the developer's time zone.
- **Breaks** `Number('١٢')` is `NaN`; `parseFloat('12,5')` is 12; a date-only string is UTC midnight, so it shows the day before in the Americas. An empty field becomes 0.
- **Detect** Search for these three calls on user input.
- **Correct** Normalise digits first (`rtl` skill), keep calendar dates as strings or `Temporal.PlainDate` where supported, treat empty as empty.
- **Control 3, test** `expect(parsePrice('١٢٫٥')).toBe(12.5)`, and the date test run with `TZ=America/New_York`.
- **Basis** [MDN Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)
