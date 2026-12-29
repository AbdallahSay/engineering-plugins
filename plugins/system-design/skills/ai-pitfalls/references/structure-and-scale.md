# Parts and scale: SD-13 to SD-19

Format and levels as in `requirements.md`.

### SD-13 A part nobody needed
A cache, a gateway and a search engine appear because such diagrams have them. The picture looks professional. · Each part is another thing to patch, watch and pay for, and another way to fail. · `lint-design`: a part with no requirement ID, or drawn but never explained. · Name the requirement or constraint each part serves, or delete it. The linter proves only that an ID is there; a reviewer checks that it fits. **2.** *Judgement.*

### SD-14 Distributed by reflex
Microservices, a broker and an orchestrator for one team and 20 requests per second. It is what most published examples show. · One transaction becomes a saga, a function call becomes a timeout, and three people run a platform. · Run `estimate`; under about 1,000 rps the reason must be teams, isolation or law, not load. · One deployable with modules, one database, one queue table. The split trigger is written down. Good sources differ: [Fowler](https://martinfowler.com/bliki/MonolithFirst.html) says start whole and calls his evidence thin; replacing a known system with stable borders is his exception. **4**: fit is a judgement, the estimate only informs it. *Documented.*

### SD-15 Scaling the part that is not full
"Add more app servers" when the database is the limit; "shard" before an index was tried. Adding machines sounds like scaling. · More servers open more connections and the database falls sooner. A [paper on data systems](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) found clusters of 128 cores losing to one laptop thread on the same graph tasks. · Ask for the measurement that names the full resource. · Measure, fix the query, enlarge the node, then distribute. `capacity` holds the order. **3**: load the current system until it breaks and note what was full. *Documented.*

### SD-16 Straw options
Three options, two of them absurd, or one "option" with a table around it. The document has the right headings. · The decision was made before the comparison, so its real cost is never seen. · `lint-design` catches a single described option. For the rest ask: "When would the rejected one win?" No answer means it was never considered. · Two or three options a sensible team would choose, one of them "change nothing". **2** for the first form, **4** for the second, because honesty of a comparison has no syntax. *Judgement.*

### SD-17 Availability by wishing
"99.95%, since the cloud guarantees it." · Three hard dependencies at 99.9% give 99.7% before your own bugs and releases. An SLA is a refund rule with exclusions: Microsoft's [guidance](https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics) lowers published figures and adds code, configuration and operations before setting a target. Multiplying redundant copies as if independent errs the other way; they share deploys, certificates and networks. · `estimate --slo … --deps …`. · Lower the target, or remove the dependency from the critical path. **2.** *Documented.*

### SD-18 Arithmetic in the head
"One million users, so about 1,000 requests per second." Said with confidence. · Wrong by ten or a hundred: per day read as per second, bits as bytes, thousands dropped. · Repeat each figure with `estimate`; check the unit in every step. · Paste the command and its output into the design. **2.** *Judgement.*

### SD-19 Limits that multiply, forgotten
Autoscaling to 40 instances, each with a pool of 100, on a database that accepts 500 connections. Each number is a sensible default. · The outage starts at the moment of success. The same pattern: supplier rate limits shared by all instances, open sockets, partitions as the ceiling on consumers. · `estimate --pool … --db-connections …`; for the others, one line per shared limit in the design. · The sum over the maximum number of instances stays below the limit, with room for a deployment, when old and new run together. Read the limit in the current vendor page or the server's own setting. **1** where the platform can cap instances, otherwise **2.** *Judgement.*
