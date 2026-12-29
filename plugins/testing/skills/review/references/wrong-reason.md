# Passing for the wrong reason

A test is a claim: "this is green **because** the rule holds". Ask what else would make it green.

## The method: twin and reversal

- **Twin**: beside each "is refused, hidden, absent, fails" put the case that differs in exactly one thing and succeeds. If the twin fails as well, the setup was broken, not the rule at work.
- **Reversal**: remove the rule and see red, *with the expected message*. Red because of a compile error or a missing database proves nothing.

## Catalogue

| The test says | It is also green when | Add |
| --- | --- | --- |
| `Throws<InvalidOperationException>` when starting with bad settings | Any other start-up problem occurs: missing service, database, second provider. In our trials a failure in `Program` arrived as exactly this type | Valid twin that starts; check that the message names the setting |
| Refuses a bad file, folder or permission on Linux | The check returns early on Windows; the test body does the same | Skip visibly, run on both systems, compare reports |
| B gets 404 for A's item | The address is wrong, the item was never saved, or B isn't signed in | A gets 200 at the same address; B gets 200 for B's own |
| Anonymous user gets 200 on the public page | The client followed a redirect to the sign-in page | No automatic redirects; check a text that only the page has |
| 400 for an invalid price | Another field was missing, or the CSRF token | Valid body gives 201; change one field; check the error's field name |
| 403 without permission | The rate limiter, CSRF check or a proxy answered | Same request with permission succeeds; check the error code |
| Message isn't visible | Page empty, selector mistyped, not loaded | First show it in the case where it must appear |
| Nothing was sent | The code crashed before that point | Marker that the step was reached; twin in which it is sent |
| Cache works: second answer is equal | No cache, same data | Change the data behind it, expect the old answer; expire, expect the new |
| List contains only A's rows | B has no rows | B has similar rows; check the count |
| Retry works | The first call succeeded | The fake counts the calls: exactly 2 |
| Transaction rolls back | The failure happened before the first write | Fail **after** the first write; read with a new connection |
| Concurrency is safe | Requests ran one after the other | Remove the guard and see it fail |
| Loop over results: each is valid | The list is empty | Check the expected count first |
| Time-out is respected | The call failed at once for another reason | Check the elapsed time on a fake clock, and the kind of error |

## Input that never reaches the rule

A field is only tested when a wrong value in it would change the result. Published post-mortem: a security product's tests used a "match anything" value for the 21st field. The program supplied only 20 values, so [reading that field crashed the system](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf) as soon as real content used it. Look for (**TE-54**):

- defaults, zeros, empty strings, `*`, `Arg.Any`, `true` everywhere;
- identical values in different fields, so that mixing them up isn't noticed;
- only one tenant, one language, one currency, one role;
- a validator and a program that are tested separately, each with its own idea of the format.

For each field: one test in which *only* this field decides.

## Names count

In experiments, language models recognised the intended behaviour better [when tests and variables had meaningful names](https://arxiv.org/abs/2410.21136). If the name says "refuses", the body must contain a refusal.
