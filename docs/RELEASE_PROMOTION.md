# Native maintenance release promotion

Alpha.19 is the website-selected native release. Alpha.18 introduced independent
HTTP ownership, updates and recovery; alpha.19 fixes GitHub signed-asset downloads.
Both maintenance releases preserve alpha.17's language, compiler, VM and standard
library. The playground remains on its reviewed alpha.17 pin.

The installer, native archives and signed/notarised macOS package were accepted
in [core release run 51560468886](https://github.com/sproates/panackelty/actions/runs/51560468886).
[Public HTTP consumer acceptance](https://github.com/sproates/panackelty/actions/runs/51562398386)
passed on Linux and macOS with the alpha.19 manager and retained alpha.18 runtime.
This promotion does not rebuild or republish any of those releases.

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

Get started, homepage availability, release history and roadmap describe alpha.19.
Historical articles and alpha.17 language/reference snapshots retain their original
versions. The release history links to the reviewed core changelog snapshot.
