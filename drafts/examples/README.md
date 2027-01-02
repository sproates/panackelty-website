# Examples release handover

Unpublished candidate, 2 January 2027. This prepares GI#310's website handover
without changing the live examples page, released documentation snapshots,
articles, native/browser pins or installer defaults. No release is allocated.

The preview has 15 pages: an examples landing page, installation/version guide,
task catalogue, language/data, practical I/O, composition, public workers,
developer tasks, worker-ledger batch, site audit, catalogue walkthrough and
command contract, work queue, ledger and file inventory.

## Owner acceptance and distribution follow-up

The owner accepted the preview at website commit
`0a3ce83fdc85502a88260fe30329dfb8fb73e93a` on 2 January 2027, without publication
approval. The subsequent bounded distribution inspection adds factual guidance
to `install.md`: source-workspace inputs versus packed apps, exact toolchain pins,
the native recipe's missing crawl package and repository-relative archive links.
The accepted guide snapshot and executable examples are unchanged. See core's
[distribution checklist](https://github.com/sproates/panackelty/blob/next/docs/roadmap/records/idiomatic-distribution-readiness.md).
This follow-up is not a claim that the owner has reviewed new wording or that
release package gaps have been fixed. PR #100 remains an unpublished draft.

## Source and maintenance


`snapshot.json` records each canonical core source path, immutable revision and
SHA-256. The 13 files under `sources/` are byte-for-byte copies from core
`926e7d3a3ffa7249603ad7185bfc422216f7b5e6`. Do not edit those copies independently;
refresh from a reviewed committed core revision and update the hashes together.
`index.md` and `install.md` are website-owned introductions, not duplicate
application contracts. Existing repository guides remain canonical.

The renderer reuses the website's Markdown, tables, contents lists and shared
chrome. It maps included guide links onto local routes and other core references
to immutable source URLs. It is deliberately absent from normal assembly.
The current local preview has LAN canonical metadata and noindex; no production
URL is used for sharing metadata on candidate pages.

## Rebuild and review

Use a new output directory for the base preview; the build refuses existing paths.
Substitute this Mac's current LAN address below when it changes:

```sh
node scripts/examples_preview.cjs --check
node --test tests/examples_preview.test.cjs tests/release_docs.test.cjs
node scripts/preview.cjs build build/examples-review
node scripts/examples_preview.cjs --preview build/examples-review --origin http://LAN-IP:4300
panack-http-server --root build/examples-review --host 0.0.0.0 --port 4300 --no-cache --noindex
```

Visit `/examples/` and `/examples/install/`. Existing application execution evidence
is reused. The focused checks cover snapshot identity, guide anchors, code-block
preservation, rendering and production isolation. Local acceptance additionally
checked all 15 served page bodies and 675 local links/anchors, and inspected the
landing/navigation in the browser. No native release validation, application
execution, full verification or publication was performed.

## Publication prerequisites

- Owner reviews this preview and selects the release containing the later APIs.
- Confirm the actual native/compiler/stdlib versions and bytecode compatibility;
  update candidate wording and version matrix against those accepted packages.
- Inspect archive inventory before claiming examples or fixtures are bundled.
  Provide tested source/package acquisition links and identify independent app
  archives only when they have actually been published.
- Review changes since the retained execution evidence. Run focused acceptance
  only for changed packaging, commands or behaviour; unchanged core evidence is
  not an instruction to repeat the whole project.
- Promote these routes through reviewed production assembly and navigation,
  keeping the existing catalogue's useful links accessible. Obtain explicit
  website publication approval and verify the deployed pages afterwards.

The last steps are release work, not completed by preparing this draft. The
existing alpha.20 site stays truthful and unchanged until that promotion.

The packaging-correction follow-up updates installation guidance to distinguish
the corrected development install recipe from unchanged published alpha.20
packages. Core application READMEs now provide immutable source-workspace links.
The accepted guide snapshot remains unchanged; selected-release artifacts, pins
and publication still require separate completion.
