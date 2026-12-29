# Tools, commands, risks

Everything here reads. Some of it still pauses or loads the process: on production, ask first and take one instance.

## .NET

Install with `dotnet tool install -g <name>`, or run once with `dnx <name>` from .NET 10. In containers without an SDK, use the single-file downloads or `dotnet-monitor` as a neighbour container. The tool must run as the same user as the process and share its `/tmp`.

| Tool | Question | Cost |
|---|---|---|
| `dotnet-counters monitor -n App` | what kind of problem is it? | very low |
| `dotnet-counters collect -n App --format csv` | how does it develop? | very low |
| `dotnet-stack report -n App` | what is everybody waiting for? | short pause |
| `dotnet-trace collect -n App --duration 00:00:30` | which code uses CPU, which waits? | noticeable while it runs |
| `dotnet-gcdump collect -n App` | which types fill the memory? | pause for a full collection |
| `dotnet-dump collect -n App --type Heap` | everything | pause and disk; contains secrets |
| `dotnet-monitor` | the same over HTTP, with rules ("dump when over 1 GB") | needs protected access |

In `dotnet-dump analyze`: `clrthreads`, `clrstack -all`, `parallelstacks`, `dumpasync`, `syncblk`, `dumpheap -stat`, `gcroot`, `threadpool`, `pe` (last exception).

Counters worth knowing:

| Counter | Look closer when |
|---|---|
| `dotnet.thread_pool.queue.length` | above 0 for more than some seconds |
| `dotnet.thread_pool.thread.count` | keeps climbing |
| `dotnet.gc.pause.time` | above about 10% of the time |
| `dotnet.gc.last_collection.heap.size` | rises over hours |
| `dotnet.monitor.lock_contentions` | hundreds per second |
| `dotnet.exceptions` | more than a few per second |
| `http.server.active_requests` | rises with constant traffic |
| `http.server.request.duration` | p95 and p99 per route |
| `kestrel.queued_requests` | above 0 |

The thresholds are judgement, to be replaced by your own normal values. [Tools overview](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-counters).

## Node

```bash
node --cpu-prof server.js                       # .cpuprofile at exit; open in Chrome DevTools
node --heapsnapshot-signal=SIGUSR2 server.js    # snapshot on signal; pauses, needs memory
node --report-on-signal server.js               # diagnostic report with stacks and handles
```

Never open `--inspect` to the network: whoever reaches the port runs code. Tunnel through SSH.

## Python, Go, Java

- Python: `py-spy top --pid N`, `py-spy dump --pid N` without changing the program; `tracemalloc` for memory.
- Go: `net/http/pprof` on an internal port; `go tool pprof -http=: profile`; `goroutine?debug=2` for hangs.
- Java: `jcmd <pid> Thread.print`, `jcmd <pid> JFR.start duration=60s filename=x.jfr`, `jmap -histo:live` (forces a collection).

## Linux

```bash
systemctl status app; journalctl -u app --since "1 hour ago" -p warning
ss -tanp state established | awk '{print $4}' | sort | uniq -c | sort -rn | head     # connections per target
ss -s                                             # many in TIME-WAIT: connections not reused
cat /proc/<pid>/limits | grep "open files"; ls /proc/<pid>/fd | wc -l
vmstat 1 5; iostat -x 1 3; df -h; df -i           # also inodes: "disk full" with free space
dmesg -T | grep -i -E "oom|killed" | tail
```

Quick order for a machine: for each resource (CPU, memory, disk, network) ask for utilisation, saturation, errors ([USE method](https://www.brendangregg.com/usemethod.html)).

## One request in detail

```bash
curl -s -o /dev/null -w 'dns %{time_namelookup} connect %{time_connect} tls %{time_appconnect} first %{time_starttransfer} total %{time_total} size %{size_download}\n' https://api.example.com/health/live
```

Large gap between `tls` and `first`: the server is thinking. Between `first` and `total`: size or network. Compare from inside the machine and from outside to exclude the proxy.

## Handling the files

Dumps, traces, snapshots and HAR files contain passwords, tokens and customer data. Keep them on the machine or in protected storage, delete them after the analysis, never attach them to an issue, and do not upload them to online viewers.
