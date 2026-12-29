# Alpha.20 website promotion

The website selects published native alpha.20 and browser 0.6.0. It reuses the
accepted native archives, signed macOS package and browser artifact; no compiler
or browser package is rebuilt. VS Code 0.3.0 adds runtime diagnostics integration.
The release guides are refreshed from the released core revision and include the
runtime-error guide. Historical articles and the separately labelled alpha.17
stdlib snapshot keep their version context.

Because the playground pin and documentation change, this promotion retains the
complete website integration suite, including all three browser engines. That is
site acceptance, not full core verification. Website CI now obtains its preview
server from the checksum-verified published native toolchain for both ordinary
and native-only release routes. The installer source is pinned and the version is
explicit; no build or adjacent core checkout is needed.

Public archive/package verification, website examples, assembly, links, navigation
and execution checks remain required. Deployment reuses the successful PR artifact
when its tree exactly matches main, then verifies deployed bytes and provenance.

## Native-only maintenance route

The `native` website route accepts a changed native version only when the
playground pin, preview-source pin and browser validation workflow are unchanged.
It permits the named release metadata, static homepage/roadmap copy, version-only
Get started substitutions and explicit routing controls. Changed examples,
scripts in pages, styles, unrelated files, missing history, unexpected file modes
or malformed pins retain the broad route.

Native promotion still checks published archive/package digests, runs the website
examples with the selected native toolchain, checks assembly and links, and runs
editorial/navigation checks plus the three-engine browser smoke suite. It obtains
the preview server from the published toolchain instead of compiling core source.
No full compiler verification or full browser integration is selected. Publication
reuses the exact validated website artifact; current-main and live-byte checks
still apply. Merge approval and live deployment verification remain required.

Get started, homepage availability, release history and roadmap describe alpha.20.
Historical articles and alpha.17 language/reference snapshots retain their original
versions. The release history links to the reviewed core changelog snapshot.
