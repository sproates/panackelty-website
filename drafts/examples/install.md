# Install and run the examples

An installed Panackelty toolchain and an installed application are different
things. The toolchain provides `panack`; installing an application gives that
command a new name to dispatch, such as `panack ledger` or `panack site-audit`.
You do not add a separate executable to PATH for every application.

## Which version do I need?

The website currently offers **0.1.0-alpha.20**. These unpublished guides describe
a later, fixed development snapshot. No new release number has been assigned to
this suite, and no application archive is being offered for download here yet.

| Material | Version guidance |
| --- | --- |
| Existing exact arithmetic, JSON, filesystem, HTTP and crawler APIs | Available in alpha.20; the new application sources are obtained separately |
| Ledger, inventory, work queue and crawler applications | Use the reviewed source snapshot. Retained alpha.20 evidence covers representative installed applications, not every current combination |
| Public workers, channels, worker-ledger build and `workers.map` | Need the matching post-alpha.20 compiler, VM and standard library |
| Checked numeric conversion and updated grouped-order/Map examples | Need the matching post-alpha.20 toolchain |
| Configured task and worker-build timeout options | Need the updated application source and post-alpha.20 checked numeric conversion. Updating the toolchain alone does not update an installed application's private copy |
| Site-audit response and timeout flags | Belong to the updated application source and use existing HTTP/crawler APIs; install that version of the application to get the flags |
| Browser playground | Separately versioned. It is not the environment for these filesystem, subprocess, server and installed-tool journeys |

For the published toolchain, follow [Get started](/get-started/). For this complete
candidate suite, contributors need the matching development toolchain described
below. Do not assume an alpha.20 compiler can read newer saved bytecode.

## What each download contains

The **source workspace** contains the lessons, guides, project task files and
worker-batch sample inputs. A **named application package** contains its manifest,
lock, application source and selected supporting files. For example, the ledger
package includes `balanced.json` and `discrepancy.json`, but not the repository's
`tasks.json` or `batch/` directory. Keep the source workspace when following those
authoring walkthroughs; installing `dev-tools` does not install the ledger project.

The development native install recipe now includes `packages/crawl` alongside
HTTP and HTML, correcting the omission found during distribution review. This
does not change published alpha.20 packages. The separately prepared application
packages also vendor those dependencies. Full repository guides are obtained
through the source workspace or website, rather than assumed to exist in the
native archive. The selected release archive still needs its own contents check.

Manifest toolchain versions are **exact matches**, not minimum requirements.
The development manifests still say alpha.20, including applications that use
later APIs. Use the reviewed development source and matching toolchain; the
version string alone does not establish published alpha.20 compatibility.
Release preparation must align application/dependency pins and regenerate locks
once the new toolchain version is selected. Application READMEs now link to an
immutable source workspace for material outside their archives; final release
preparation must select the corresponding release snapshot for those links.

## Work from one reviewed source snapshot


Use the immutable source links shown on every page. The downloadable source
snapshot and exact revision are linked in each page's provenance note. Extract it
into a working directory; commands mentioning `examples/` start at that directory's
root unless a guide says otherwise.

This is a contributor route until a release containing the suite is selected.
Follow the snapshot's `CONTRIBUTING.md` for build prerequisites and development
setup. Use its `./bin/panack` with its matching compiler, VM and library; do not
replace your stable installation with an unaccepted development build. This
handover does not require you to run the project's full verification suite.

A standalone lesson has this shape:

```sh
./bin/panack run examples/decode_message.panack
```

A project already includes its manifest:

```sh
./bin/panack run --project examples/tools/developer_tools/panack.json --help
```

You do not write a new `panack.json` to run one of these projects. Inputs such as
`balanced.json` are ordinary files, resolved from your current working directory;
installing the command does not make their filenames globally available.

## Install an application

Once using a matching toolchain, the dependency-free ledger can be installed
from the checked-out application directory:

```sh
panack install --path examples/tools/ledger --offline
panack ledger reconcile examples/tools/ledger/balanced.json
```

This makes an owned copy. Moving the original source directory does not remove
the command, but input file paths must still point to real files. Later edits to
the source checkout do not silently change the installed application.

The HTTP/HTML examples have package dependencies. Their existing preparation
utility copies the application and required packages into one contained directory.
For the site auditor, from the source root:

```sh
panack run examples/html/prepare_application.panack . /tmp site-audit site_audit
panack deps lock --project /tmp/site-audit/panack.json
panack install --path /tmp/site-audit --offline
panack site-audit https://example.com/ --max-pages 64
```

Choose an unused preparation directory. The helper refuses existing destinations
and unsafe input entries. The command above contacts a real site; for the
walkthrough, substitute a site you own or have permission to audit. Repository
acceptance uses controlled local fixtures instead.

## Give someone else your application

Inside a prepared application directory, package it with:

```sh
panack pack --output ../site-audit.tar.gz
```

A recipient with a compatible toolchain can then run:

```sh
panack install ./site-audit.tar.gz --offline
panack site-audit https://example.com/
```

The package contains the manifest and sources its author prepared. Recipients do
not need the author's repository layout or a hand-written manifest. The archive
name here illustrates an author-created package; it is not a published download.
See [Share a tool](/playbook/share-a-tool/) and [Manage installed applications](/playbook/applications/)
for the existing installation, update, repair and rollback workflow.

## Before these pages are published

Release preparation must select a toolchain containing the later APIs, verify
which examples and input fixtures its archive actually includes, and replace
candidate guidance with the tested version and download locations. Application
archives need their own confirmed publication details if offered independently.
The accepted source/saved and installed-user evidence is retained; additional
checks should target changes to the selected packages and commands.
