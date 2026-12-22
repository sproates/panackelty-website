---
title: From HTML to something useful
summary: A pure HTML parser, an owned crawler, and the small handler that connects them.
status: draft
previewOrder: 2
tags:
  - HTML
  - crawling
  - workers
  - alpha.17
---

The starting point for Panackelty's HTML work was the sort of program people reach for Beautiful Soup to write. Read a page, select the parts you care about, and turn them into useful data. Then perhaps follow a few links and do the same thing again.

That gave us two related jobs. Parsing needs to understand a document. Crawling needs to organise work across pages. Keeping them separate makes both easier to use.

The `html` package is a pure parser and query API. It can work entirely on a saved string. The `crawl` package owns page workers, scheduling and delivery. Your handler connects them by fetching a response, decoding it, parsing it and emitting records.

The parser doesn't start workers itself. When used in a crawler, it runs inside a page handler.

## Start with a document

Here is a complete small extraction program. It takes HTML text and returns ordinary strings:

```panack
import html/document as html

pure labels(source: Str): Result[[Str],Str] {
  document <- html.parse(source) or problem { return Error(problem.detail) }
  links <- document.select("a[href]") or problem { return Error(problem.render()) }
  mut result: [Str] = []
  for link in links {
    label <- link.text() or problem { return Error(problem.render()) }
    result = result.append(label)
  }
  Ok(result)
}

main(): Unit {
  source = "<a href='/notebook'>Notebook</a><a href='/pens'>Pen &amp; pencil</a>"
  match labels(source) {
    Ok(values) => { for value in values { print(value) } },
    Error(problem) => { print(problem) }
  }
  ()
}
```

It prints:

```text
Notebook
Pen & pencil
```

The parser decodes the character reference. The selector says which elements we want, and `.text()` supplies their text. We don't need to know how the tree is stored or walk implementation nodes to perform an ordinary query.

To run it with alpha.17, create a project and add the released package explicitly, then replace `src/main.panack` with the program above:

```sh
panack init page-labels
cd page-labels
panack deps add html --git https://github.com/sproates/panackelty.git --ref v0.1.0-alpha.17 --subdir packages/html
panack run
```

The dependency lock records the resolved commit. The HTML and crawler packages are separate dependencies; they aren't directories the user must locate inside an installation.

## Query the record you mean

For a catalogue, selecting every title and every price separately is tempting. It also breaks as soon as one product has no price and the two lists stop lining up.

Instead, select each product card and query within it. The [product extraction example](/playbook/html-extraction/#keep-each-record-inside-its-own-element) does this and produces records containing a name, price and address. Missing required fields become useful errors attached to that extraction step.

The API distinguishes a valid query with no match from a query that couldn't run. `select_first` returns an optional element inside a Result. An attribute can likewise be absent or present with an empty value. Your program decides whether absence means “optional”, “use a default”, or “this page isn't usable”.

For less regular documents, you can navigate children and inspect node values directly. The [nested-section example](/playbook/html-extraction/#extract-nested-sections-without-copying-child-prose) exports a handbook without accidentally copying a child section's prose into its parent. Templates have an explicit content boundary, and literal IDs can be encoded with `html.identifier` before interpolation into a selector.

Documents and their handles are immutable. A failed query doesn't damage the document. An element retains its document, though, so extracting small records and releasing the tree matters when processing many pages.

## Let the crawler organise the pages

The catalogue crawler has separate listing and product routes. A listing handler finds product links and pagination links. A product handler extracts a record. Both emit values to the same sink.

The sink receives those values serially. For a discovery, it submits another request through the appropriate retained route handle. For a product, it writes a JSON Lines or CSV record. The scheduler doesn't contain product selectors, and the HTML parser doesn't contain scheduling policy.

That separation also keeps the worker boundary small: page context goes in, extracted values come out. Handler configuration can be immutable captured data. Mutable counters and route handles stay on the sink side.

The scheduler is rolling. When one page finishes, a free slot can take another page while its peers are still running. A slow response doesn't force every other page into a wait-for-the-whole-batch barrier. As described in [the concurrency article](/articles/while-one-request-waits/), workers overlap waiting; they don't imply parallel parsing on several CPU cores.

## Make a crawl's boundaries visible

The crawler supports explicit origin scope, robots rules, per-site pacing, redirect limits and bounded transient retries. Its fetch helper checks policy across attempts and redirects. A retry retries an eligible GET; it doesn't rerun an extraction handler or replay a sink write.

Scheduling identity includes the route, URL, policy and context key. That lets the application distinguish different processing intentions while avoiding duplicate work. Links are resolved against the response's final URL, and HTML `<base>` isn't silently applied.

The complete example checks its completion report before claiming success. Previously written output can remain after a failure, so consumers must also check the process exit status. This is useful behaviour for an actual export tool: a partial file shouldn't quietly look like a complete catalogue.

## What this first version promises

Parsing repairs supported malformed HTML by default. You can request strict parsing when recovery would hide an input problem, and inspect diagnostics when recovery is acceptable. Input, tree depth, node count and work budgets are explicit. Unsupported behaviour or an exhausted budget returns an error rather than a successful partial document.

This is still a bounded HTML implementation, not a browser engine. It doesn't execute JavaScript or calculate layout, and full HTML5 conformance and Beautiful Soup/Scrapy performance parity aren't claims of alpha.17.

What we do have is a usable path from a saved document to a concurrent, policy-controlled export, with the same extraction code along the way. The [crawler guide](/playbook/crawling/) includes a complete two-page local exercise and the larger catalogue example, so you can start with a site you control and see every part of that path.
