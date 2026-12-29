# Data and messages: SD-20 to SD-27

Format and levels as in `requirements.md`. Table design and isolation inside one database: the `database` plugin.

### SD-20 Save, then publish
"The order is stored and an event is sent." One sentence, two systems. · A crash between them loses the event; publishing first announces an order that never existed. · `lint-design`; in code, a publish next to a commit. · An outbox row in the same transaction, sent by a relay, or change data capture. The relay may send twice, so consumers stay idempotent. **2.** Test: kill the process between the two steps and look for the event. *Documented*: [transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html).

### SD-21 "The broker guarantees exactly once"
Vendors use the phrase. · The guarantee ends at the broker's edge. In [SQS FIFO](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html) duplicate sends are recognised for five minutes; a consumer that sends an e-mail and dies before confirming sends it again. [RabbitMQ](https://www.rabbitmq.com/docs/reliability) promises at least once with acknowledgements. · `lint-design`. · Record the message ID under a unique constraint in the same transaction as the effect. For effects outside the database pass a key the receiver recognises. **1** by constraint, **3**: deliver the same message twice, count one effect. *Documented.*

### SD-22 Two owners of one fact
Customer details live in ordering and in billing, "synchronised by events", both editable. Each service looks independent. · The copies differ and no rule says which is right. · For each field that appears twice ask: who may change it? Two answers is the finding. · One owner; copies are read-only, have a stated age and can be rebuilt. **1** where the copy's database user cannot write it from outside the sync, else **4**, because ownership is a decision and not a pattern in text. *Documented* as one entity, one place, in [Helland's paper](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf).

### SD-23 A lock that carries correctness
"A Redis lock prevents overselling." Works in every test. · The holder pauses, the lock expires, another client enters, and both write. Checking the expiry first does not help; the pause can come after the check. · `lint-design`. · A constraint or conditional update in the store that holds the data. If a lock must stay, that store rejects old fencing tokens. A plain lock is fine when it only saves duplicate work. **1.** *Documented*: [Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html).

### SD-24 "It is in a transaction, so it is safe"
Read the balance, decide, write, all inside a transaction. · Defaults do not stop this race. The author of a [test suite for isolation](https://martin.kleppmann.com/2014/11/25/hermitage-testing-the-i-in-acid.html) found that a payments race passed under the default settings of four major databases, and that "repeatable read" means something different in each. · Name the invariant, then ask which statement refuses to break it. · Constraint or conditional update first; serializable with a retry loop when the rule spans rows. **1**, **3**: two parallel requests, one must lose. *Documented.*

### SD-25 Stale reads nobody mentioned
A replica or cache is added "for performance"; the user saves, reloads and sees the old value. The diagram does not show time. · Support tickets, double entries, decisions on old stock. · For every read from a copy: how old may it be, and does the writer see the own change? · State the age per read; send "read your own write" to the primary; show in-between states such as "confirming". **3**: write, then read at once through the normal path. *Documented* trade-off: [PACELC](https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf).

### SD-26 Tenant isolation only in the tables
Rows carry a tenant ID. Cache keys, queue messages, file paths, search index, exports, logs and scheduled jobs do not. The design says "multi-tenant" once. · One customer sees another's data through the side door. · Walk each store and each message in the parts list and ask where the tenant is. · Tenant in every key, path and envelope, set by the server; one noisy tenant limited separately; restore of a single tenant planned. **1** by a key type that needs a tenant, **3** by a two-tenant test through each store. `app-security` owns the attack side. *Judgement.*

### SD-27 A saga whose undo cannot fail
"If shipping fails, compensate." One arrow back. · The refund call can fail too; an e-mail cannot be unsent; other users act on the state in between. · For each step: can it be undone, by what, and what if the undo fails? · Undoable steps first, then the point of no return, then only steps that can be repeated until they succeed. Persist the state, alert when it stops moving, name a person for the rest. Better: move the border so that one local transaction is enough. **3**: fail each step once and check the final state. *Documented*: [saga pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga).
