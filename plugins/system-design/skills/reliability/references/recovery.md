# The way back

## Targets per flow

- **RPO**: how much recent data may be lost. **RTO**: how long until customers work again, including noticing, deciding and checking.
- Set both per flow. Orders may need minutes and reports a day; one figure for everything is either too dear or too weak.
- The backup interval is the best possible RPO; the time of the last drill is the honest RTO.

| Target | Usually needs |
| --- | --- |
| RPO a day, RTO a day | Nightly backup elsewhere, written steps, one drill a quarter |
| RPO minutes, RTO hours | Continuous log backup, a rebuildable environment, a drill with a clock |
| RPO near zero, RTO minutes | Synchronous second copy, tested failover, people on call |
| Several regions writing | Conflict rules in the business logic. Rarely worth it |

## Half-finished work

For each flow list the steps that change something, and stop the process in thought after each one.

| Stopped after | What remains | Found by | Finished by |
| --- | --- | --- | --- |
| Order saved, message not sent | Outbox row, unsent | Age of oldest unsent row | Relay |
| Supplier called, reply lost | Booking `Unknown` | Job over states older than 10 minutes | Lookup by our reference |
| Refund refused | `RefundFailed` | Alert to support | A person, with written steps |

Rules that make this work:

- **Every waiting state has a maximum age**, an owner and an exit. A state nobody looks at is where orders go to die.
- **Repeat, don't undo, where you can.** Steps that can run again until they succeed need no compensation.
- **Reconcile with the outside.** Compare your list with the supplier's each day, in both directions: what we have and they don't, and the reverse. Report differences; correct automatically only the kinds you understand.
- **Keep the raw message** long enough to process it again, with personal data protected.

## Overload

1. Is the trigger gone, and is the system still down? Then something sustains it: retries, a cold cache, a backlog, health checks that remove slow machines.
2. Lower the load first. Restarting into full traffic repeats the failure.
3. Return traffic in steps and watch the resource that was full.
4. Work through the backlog slower than capacity allows, with live traffic first.

Design for this beforehand: a switch that refuses the least important requests, a limit on concurrent work, retry budgets, and expiry on queued work. Test it: raise the load until it breaks, bring it back to normal, and see whether the system returns by itself. [Google's chapter](https://sre.google/sre-book/addressing-cascading-failures/) recommends testing past the breaking point for this reason.

## A bad release or bad configuration

- The old version must still run on the new schema: expand first, contract releases later.
- Configuration, flags and rules files get the same care as code: validated, staged, reversible, and refused by the reader when malformed, which then keeps the last good one.
- Know the point after which going back loses data, and write it down before the release.

## Bad data

Failover does not help; the mistake is on every copy.

- **Soft deletion with a delay** turns most accidents into a click. Mind privacy duties: the final deletion must still happen.
- **Restore beside, not over.** Restore to a separate place, compare, copy back what is missing. Overwriting loses everything written since.
- **One customer out of many.** In shared tables this is a program, not a button: which tables, in which order, what about IDs, files, search and events already sent? Write it before the first big customer asks.
- **Other stores.** A database restored to 10:00 beside files and queues from 11:00 disagrees with them. Say which one leads and how the rest are rebuilt.

## A lost machine, zone or region

- Machine or zone: spare capacity already running. Creating machines during the outage depends on the same provider's control system.
- Region: decide who may order the switch, what happens to writes that exist only in the old one, and how to return. Switching back is a second migration; practise it as well.
- What is needed to begin: access, DNS, certificates, secrets, images, licences. If they live only inside the lost place, there is no plan. Keep the steps readable from outside.

## Drill record

Date · what was broken · noticed after · restored after · data lost · surprises · fixed by. Two lines are enough. A plan without a record is a hope.
