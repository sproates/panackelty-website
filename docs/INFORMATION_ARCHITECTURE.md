# Website information architecture

Owner-selected structure, 2026-10-06. Preserve the existing palette, typography,
components and feel; shorten the homepage by moving detailed content to focused
pages. Public page links use directory URLs with no `.html` suffix. No old-route
or old-anchor compatibility is required for this refactor.

| Page | Route | Content |
| --- | --- | --- |
| Home | `/` | Compact introduction, release outline and links onward |
| Capabilities | `/capabilities/` | Features of the promoted native release, with browser limits and examples |
| Get started | `/get-started/` | Browser/native choice, greeting, one-command installer and optional manual-download reveal |
| Examples | `/examples/` | Curated released examples and links to release-specific source |
| HTTP Server reference | `/reference/http-server/` | Released alpha.17 reference for the routed Server and ContextualServer API, linked from Examples and the shared footer |
| Compiler explanations | `/explain/` | Released command, actual proof/effect output, usage and limits |
| Under the hood | `/under-the-hood/` | Compiler/VM pipeline, bootstrap, host boundary and verification evidence |
| Releases and roadmap | `/roadmap/` | Available alpha.17, future alpha releases and first non-alpha target, separately labelled |
| Playground | `/playground/` | Separately pinned browser runtime and existing interactive examples |
| Release history | `/releases/` | Generated historical notes, availability and migration information |

Primary navigation includes Capabilities, Get started, Examples, Releases and
roadmap. All primary links, including Try it online, are always visible and aligned
in one navigation group; they wrap naturally on phones. No expanding menu. Under the hood and release history live in the shared footer,
alongside compiler explanations, coverage, GitHub and the licence. Project motivation and creator credit live on the homepage.

The homepage owns shared chrome; `scripts/site_chrome.cjs` renders page-relative
links and one current-page marker on every editorial page and the playground.
The HTTP Server API reference documents the released alpha.17 API and is linked
from Examples and the footer. Its examples must match the promoted native release.
`site/site.js` owns clipboard feedback. The release history
renderer remains based on the immutable reviewed changelog snapshot.

## Release content maintenance

- Available now means the deliberately promoted native release, not core main
  or next. Browser capabilities follow their separately promoted artifact.
- Alpha.17 is the promoted native release (`site/native-release.txt`); the
  matching browser release is v0.5.0 (`site/playground.json`).
- Keep the homepage outline and detailed roadmap consistent with core’s agreed
  release scope. Alpha.15 delivered package management, validated domain types
  and compiler explanations. Alpha.16 delivered VM/compiler optimisations,
  incremental compilation, the async stdlib, anonymous functions, closures and State.
  Alpha.17 delivered useful programs, ergonomics, concurrency, HTML/crawl and
  installation/running tools. Use core’s [release summary](https://github.com/sproates/panackelty/blob/next/docs/NEXT_RELEASE_STATUS.md)
  for implementation status. Avoid duplicate credit.
- Owner decision, 22 December 2026: combine the former alpha.18–alpha.20 allocations
  into **Future alpha releases**. Retain everyday development, interactive/connected
  applications, further ergonomics and deferred assessments/reviews without assigning
  them to individual releases or implying an order. Docker and Linux ARM64 remain
  optional; language changes require design and evidence. Select each release’s scope
  explicitly rather than automatically moving all other work back one release.
- The old `alpha-18`, `alpha-19` and `alpha-20` roadmap anchors still reach the
  consolidated future-alpha section; visible links use `future-alpha-releases`.
- Historical articles keep their publication context. Current capability pages,
  download pins and release history change only during a release promotion.
- The first non-alpha section is a target, with scope/version/date still under
  definition. Future features must not appear as current capabilities.
- A release promotion updates Get started's commands and example validation,
  native pins, Home/Capabilities/Roadmap claims and the reviewed release-history
  snapshot together. Move delivered features into Available now and revise the
  next-release outlook. Dates and performance claims need supporting evidence.

Validate clean links, anchors, shared chrome, release pins, runnable examples,
always-visible mobile navigation and clipboard fallback. The full existing browser runtime suite is
retained; additional editorial tests cover all routes at desktop and phone widths.
Provide an iPhone-accessible preview before merge approval.

Tracking: [website GI#8](https://github.com/sproates/panackelty-website/issues/8).

Owner preview feedback: Home uses a compact introduction and linked release rows;
all editorial pages share the same closing link component. Coverage entry pages
use the same assembled chrome. The external report publisher also needs matching
chrome, delivered separately without changing coverage data.

The Examples page includes complete released programs for Result handling, persistent collections, records, sorting names and Fibonacci. Release integrity executes displayed source and saved bytecode, plus the guide’s explanation query. Examples describe the promoted native release; the first non-alpha section describes integration, breadth and readiness.

## Previous releases

`/previous-releases/` preserves completed release summaries, beginning with the
full alpha.12 roadmap text. The roadmap retains the current release and future
plans and links to this archive. `/releases/` remains the detailed changelog and
migration reference. Historical articles retain their original release context.
Both the roadmap and release notes link to the archive; shared navigation marks
it within Roadmap. Future promotions move the previous current summary here.

Release cards link to website walkthroughs with prerequisites, commands, expected
results and limitations. Repository links are secondary references to specific
files or planning sections; avoid folder listings and repeated generic issue links.

## HTTP documentation alignment

The core checkout owns `docs/reference/http-client.md`, `docs/reference/http-server.md` and
`docs/guides/HTTP_PLAYBOOK.md`. The website keeps exact copies under `docs/http/`
and renders the pages with `scripts/http_docs.cjs`, using the existing Markdown
renderer. Do not independently edit the generated HTML or the snapshots.

After editing the core documents, run from this repository:

```sh
node scripts/http_docs.cjs --core ../panackelty
node scripts/http_docs.cjs --check --core ../panackelty
make check
```

Commit the core documents and matching website snapshots/HTML in companion PRs.
The core comparison catches cross-repository drift locally; website CI verifies
that the committed pages match their snapshots without needing a sibling checkout.
The playbook is the starting point; the reference is the lookup page. GitHub links
are optional source evidence, not a prerequisite for following a guide.

Release rebalance (20 October 2026): alpha.14 now contains completed methods/HTTP
and the planned HTTP reference/examples slice, with colours optional. Incomplete
foundation work moves to alpha.15, where the test-speed milestone stays. Former
alpha.15–alpha.18 themes shift to alpha.16–alpha.19. Update both homepage release
rows and roadmap sections together; keep published release pins unchanged.

The alpha.17 reference and practical guide routes are recorded in
`docs/release/snapshot.json`. They share the existing HTTP/stdlib layouts, table
renderer and local navigation. Release assembly, sitemap and link checks include
every route. Get started offers automatic shell setup and the signed macOS
package; project and application guides use the installed `panack` command.
