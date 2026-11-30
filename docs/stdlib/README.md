# Website standard library documentation

`snapshot.json` records the reviewed core revision and all public routes. The
reference is self-contained: module pages must document imports, function
signatures, each parameter, return values, behaviour, errors and relevant bounds
and ownership. Value methods and error-rendering methods use the same entry
format as module functions. Ordinary and async forms belong together.
The standard-library index owns module
navigation and shared import/error guidance; detailed API contracts belong on
the module pages. Avoid maintaining shortened copies of those contracts in the
index. Link to other website reference entries and complete examples;
GitHub is an optional implementation
reference, never a substitute for API documentation.

The twenty `API_*.md` module pages, standard-library index, practical walkthrough,
three concept pages and Functions and State cookbook are website-authored.
The migration, resource and input guides retain the core examples with
website-specific release guidance. Twelve example files are copied from the
recorded core revision.
`api-signatures.json` records the 75 reviewed
public function signatures and their defining source files, including re-exports.
Compatibility and internal support APIs are identified where relevant rather
than presented as the recommended application interface.

Run `node scripts/stdlib_docs.cjs` to regenerate pages.
`node scripts/stdlib_docs.cjs --check` checks synchronization; `make check`
checks signature presence, parameter/return sections, local module navigation,
examples, anchors, assembly and preview behaviour. When the core API changes,
review the prose and limits as well as refreshing signatures and example bytes.
A signature check alone does not verify behaviour.

Release guidance is promoted together with native and playground pins.
Published articles are unchanged. Owner preview review and separately approved
website integration/publication remain required.
