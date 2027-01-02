# Learn by building something useful

Start with a task, read a complete program, then change it to fit your own work.
These examples show how Panackelty's types, exact numbers, error handling and
resource ownership fit together in applications you can install and run.

The suite contains 67 learning units and six substantial applications. You do
not need to work through everything in order. Choose a learning path when you
want to understand a technique, or an application when you have a job to do.

## Before you start

Read [Installation and versions](/examples/install/). These pages are an
unpublished documentation candidate based on a fixed development revision.
The public alpha.20 download does not contain the whole suite or the public
worker API. The version guide separates released capabilities from additions
that need the matching development toolchain.

## Choose a learning path

| Your next task | Start here | What you will learn |
| --- | --- | --- |
| Validate configuration and work with exact data | [Language and data](/examples/language-data/) | Option and Result, records, JSON, collections, exact numbers and domain rules |
| Read files or input and write a useful result | [Practical I/O](/examples/practical-io/) | Bytes versus text, confinement, explicit cleanup and create-only publication |
| Combine several operations safely | [Composition](/examples/composition/) | Deadlines, streaming, decompression, failure handling and tests |
| Do several things while waiting for I/O | [Workers](/examples/workers/) | Scoped lifetimes, typed channels, streaming pools, cancellation and recovery |

For a specific language feature, use the [task catalogue](/examples/tasks/).
The guides connect each lesson to canonical source and explain a realistic change
you can try. Deliberately failing inputs have an expected outcome; they are part
of learning how to handle errors.

## Choose an application

| Application | A useful job | What makes it instructive |
| --- | --- | --- |
| [Developer tool](/examples/developer-tasks/) | Check, compile, exercise and package a real project | Configured sequences, subprocess status and configurable deadlines; extend it with a [worker batch](/examples/worker-build/) |
| [Site auditor](/examples/site-audit/) | Find HTTP failures and missing metadata across linked pages | Concurrent crawling, robots rules, configurable budgets and partial reports |
| [Catalogue collector](/examples/catalogue/) | Extract validated product records into JSON or CSV | Site-specific selectors, exact prices, category identity and deterministic output |
| [Work-queue service and client](/examples/work-queue/) | Submit, claim and complete jobs through HTTP | Shared state, API contracts and client/server failures |
| [Exact ledger reconciler](/examples/ledger/) | Check transactions against running and closing balances | Exact arithmetic, strict input validation and useful discrepancy reports |
| [File inventory](/examples/file-inventory/) | Find added, removed and changed files between scans | Bounded traversal, incremental digests and safe snapshot publication |

These applications have explicit scopes. The auditor does not execute JavaScript;
the collector needs selectors matching the target site; the ledger checks supplied
transactions rather than matching two independent accounting sources. Each guide
states limits and explains what its success status does and does not establish.

## Read, run, adapt

Choose the guide and its matching source revision. Run the supplied successful
case, then the documented failure case. Inspect both the report and exit status.
Finally, make one meaningful change: add an audit check, import a transaction
format, configure a project task or alter the collector's selectors.

For application users, [install a named command](/examples/install/#install-an-application)
and invoke it through `panack`. For authors, the source links expose the input,
calculation, orchestration and reporting boundaries so you can reuse a pattern
without recreating the whole application.
