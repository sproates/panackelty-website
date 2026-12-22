---
title: While one request waits
summary: How Panackelty keeps useful work moving, and what its workers own.
status: published
date: 2026-12-22
publishedAt: 2026-12-22T22:08:00Z
tags:
  - concurrency
  - workers
  - alpha.17
---

A web server spends quite a lot of its life waiting.

It waits for requests, for files, for another service to reply. A crawler has much the same problem: fetching one page shouldn't prevent it from making progress on another.

Alpha.17 gives Panackelty a way to keep several operations in progress, with explicit ownership of the work and the data passing between them. The HTTP server and crawler are the first substantial users of that machinery. To understand it, we need to separate three things: an async function, a worker, and the component responsible for deciding what runs.

## Awaiting doesn't launch a group

Inside an async function, this fragment makes two requests in sequence:

```panack
first <- await client.get(first_url)
second <- await client.get(second_url)
```

The first request must finish before the second starts. `await` obtains its result and can suspend the current work while that result is unavailable. It doesn't turn the following statements into independent tasks.

While that request is suspended, other runnable work can make progress. An HTTP server can admit another request handler; a crawler can have another page fetch in flight. In alpha.17, Panackelty worker execution is cooperative. The VM gives runnable work bounded turns, and supported asynchronous operations can yield while waiting. A ready result needn't cause a suspension. Large indivisible operations can still hold things up.

This overlaps waiting. It doesn't assign a CPU core to every worker.

Four workers parsing four large documents still have to share the available Panackelty execution time, and scheduling and moving data have costs of their own. Choose concurrency for the application's workload rather than assuming that a larger number is faster.

## Someone owns the work

For an HTTP service, the listener owns the admitted handlers. For a crawl, the crawl operation owns the page invocations, delivery and completion reporting. That ownership answers questions which otherwise tend to get scattered around an application. How many operations may start? What happens when one fails? Who stops the others? When is it safe to release the resources they were using?

The public APIs give those questions concrete answers. The server has explicit close and destroy operations. The crawler has page and whole-run limits, a serial sink and completion reports. A page handler receives a worker endpoint through its invocation; it doesn't invent one or look up a queue by number.

There is no general public `spawn` or `join` API in alpha.17. You use the supported service that owns the concurrent work. The machinery underneath has broader uses, but exposing a general task API is a separate design decision.

## Shared state is a deliberate choice

Consider the request counter in the HTTP example. Several handlers need to update the same total. A captured ordinary value doesn't quietly become mutable shared storage; the program uses `State[Nat]` explicitly.

With `state` imported from `stdlib/state/async`, the update inside the handler is:

```panack
total = await state.update(requests, (current) => current + 1)
```

The callback performs the entire read-modify-write operation atomically and runs once. A separate read followed by a later write could lose another handler's increment. Keeping both parts inside one update avoids that race. The callback is pure. It can't await a network operation or reach into another State cell halfway through the update. The [complete HTTP example](/playbook/share-a-tool/#create-a-stateful-http-service) shows the cell and handler together.

Crawler workers use a different arrangement. Their contexts and emitted items cross the boundary as validated immutable snapshots. A record of extracted strings is suitable data to send. A State handle, open resource or callable isn't something to hide inside that record and share with the receiver.

Registered handlers can retain supported immutable configuration, such as selectors. Route handles stay with the orchestrator or sink. These distinctions let an extraction worker concentrate on its page while the owner controls what happens next.

## A result needs a meaning

When a crawler handler awaits `crawl.emit(output, item)`, it waits for the serial sink to acknowledge the item. This gives the producer feedback from the consumer, rather than leaving it to fill an unbounded queue.

But acknowledgement means what the sink actually did.

A sink that stores an item in memory hasn't necessarily saved it to disk. If a write happens and the sink fails before acknowledging it, blindly retrying could write the item twice. Completion reports preserve these distinctions. Receiving `Ok(report)` means a report was returned; the application still checks whether the work completed successfully. Cancellation stops work according to its owner's contract, but it doesn't undo a request already sent or a record already written.

The crawler's `finish` callback is part of that API's lifecycle. It isn't a language `finally` block, and terminal caller cancellation doesn't promise to run it. Ordinary resource cleanup remains explicit in the program.

## Watch it do useful work

The [crawler guide](/playbook/crawl/) is a practical way to see the model. Give the scheduler two active page slots, serve two linked pages locally, and observe the results arrive through one sink. Raise the limit when overlapping more network waits helps; keep response sizes, request count and retained output bounded as well.

The [next article](/articles/from-html-to-something-useful/) follows that path in more detail: from a fetched response, through an immutable HTML document, to an ordinary record the rest of your program can use.
