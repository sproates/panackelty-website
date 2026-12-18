# HTML and crawler documentation

These seven pages are a complete snapshot of the core references and playbooks,
rendered with the existing standard-library Markdown renderer and HTTP layouts.
Edit the canonical core pages first; do not maintain a second API description here.
`snapshot.json` records the source revision, document hashes and routes.

Publication is held until alpha.17 is released. The pages use finished release
prose, without preview or unreleased notices. This directory is deliberately
absent from production assembly; preparing or merging its source does not publish
the documentation. Release integration must register the routes in assembly,
navigation and page checks, review installation/version guidance, remove the
review artifact's noindex policy and verify deployed pages after publication.

Refresh from a reviewed, committed core checkout:

```sh
node scripts/html_crawl_docs.cjs --core ../panackelty
node scripts/html_crawl_docs.cjs --check
node --test tests/html_crawl_docs.test.cjs tests/stdlib_docs.test.cjs
```

For local editing only, `--allow-dirty` records an explicitly dirty snapshot.
The final snapshot must have `dirty: false` and identify the reviewed core commit.

Build and add these pages to a review artifact:

```sh
node scripts/preview.cjs build build/html-crawl-review
node scripts/html_crawl_docs.cjs --preview build/html-crawl-review --origin http://LAN-IP:4187
panack-http-server --root build/html-crawl-review --host 0.0.0.0 --port 4187 --no-cache --noindex
```

Open `/reference/html/` or `/playbook/crawl/`; all seven pages link to each
other. The API index in this artifact also links to them. Website-local links
replace core reference links; other source links retain the pinned core revision.
Code blocks are preserved verbatim. The checks cover snapshot tampering, route
metadata, rendered tables, code, anchors and the production publication boundary.
