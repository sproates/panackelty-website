---
title: Just run the thing
summary: Installing Panackelty, creating a project, and giving somebody else a tool they can actually use.
status: published
date: 2026-12-22
publishedAt: 2026-12-22T22:02:12Z
tags:
  - installation
  - tools
  - alpha.17
---

The old HTTP walkthrough exposed a problem with the way we were asking people to use Panackelty. Before they could run a small service, they had to find files inside a distribution, understand which folders to copy and prepare a project around them. For serving a folder, the command ought to be about serving the folder:

```sh
panack http-server --root .
```

And if someone writes their own Panackelty tool, distributing it shouldn't depend on getting its source included in Panackelty's installer. Alpha.17 brings those two cases together.

Put one command, `panack`, on PATH. Use it to create projects, install applications and run their named tools.

## Get the command onto the machine

On Apple silicon with macOS 15 or newer, you can download the [signed and notarised macOS package](https://github.com/sproates/panackelty/releases/download/v0.1.0-alpha.17/panackelty-0.1.0-alpha.17-macos-arm64.pkg), open it and follow Installer's prompts. Open a new terminal afterwards and run:

```sh
panack --version
```

The package sets up command discovery. You don't need to edit a shell file or learn where the runtime lives. Different users retain separate applications and runtime selections.

The [installation page](/get-started/) also offers a user-local shell installer for supported macOS and Ubuntu x86-64 systems. It verifies the release checksum and offers automatic Bash/zsh PATH setup. Accept that prompt and open a fresh terminal. Unattended installations can request the same setup with `--configure-path`.

Manual archives remain available for people who want them. Platform requirements and verification commands belong on the installation page, so there is one place to keep those details current.

## Give a project a sensible beginning

From your own projects directory:

```sh
panack init hello-tool
cd hello-tool
panack run
```

The generated program prints `Hello from Panackelty!`.

The project already has a manifest, dependency lock and an installable command called `hello-tool`. Edit `src/main.panack` to make it do something useful.

For an HTTP service, start with:

```sh
panack init status-tool --http
cd status-tool
panack run
```

The HTTP starter prepares the dependency as part of project creation. The [HTTP playbook](/playbook/http-server/) now builds on this workflow. You work in your project directory rather than treating the installation's internal layout as a public interface.

Dependencies have a command too. The [HTML extraction guide](/playbook/html/) uses `panack deps add` to add a package from an explicit Git source. This isn't a package-registry search: the author chooses the source, and the lock retains its resolved revision.

## Now give your tool to somebody else

Back in the `hello-tool` project, prepare an archive:

```sh
panack pack --output ../hello-tool.tar.gz
```

Give the recipient that file. With Panackelty installed, they can run:

```sh
panack install ./hello-tool.tar.gz
panack hello-tool
```

They don't create a manifest. They don't need your source checkout, and they don't add another executable to PATH.

Once installed, `panack hello-tool` works from another directory too.

You can host an archive or distribute a project through an HTTPS Git repository. A local project directory works as a source as well. The [application guide](/playbook/applications/) gives the exact forms and the options for pinning an archive digest or Git revision. Installation makes a private copy, restores locked dependencies and compiles every declared command before making the application available. It doesn't run installation hooks or execute the application.

Ordinary invocation uses saved bytecode and the retained runtime, with integrity checks; it doesn't quietly update or rebuild the tool.

Running a tool gives it your normal user permissions. Choose its publisher accordingly.

## Updates should leave a way back

Application updates are explicit:

```sh
panack update hello-tool --source ./hello-tool-v2.tar.gz
```

That command assumes the author has supplied a second archive for the same application. The new commands are compiled and checked before the installed selection changes.

A failed preparation leaves the working revision available.

If the new version isn't what you wanted:

```sh
panack rollback hello-tool
```

Rollback restores the retained previous revision and its commands. If installation files are damaged, `panack repair hello-tool` instead restores the installed revision from a verified local recovery copy. Repair doesn't mean “fetch whatever is newest”.

Offline operation is explicit where acquisition is involved. Add `--offline` when the required runtime and dependencies are already available; missing inputs fail rather than triggering an unexpected download.

## The language has versions too

An installed application's manifest declares its exact Panackelty version. A managed installation can acquire the required official runtime without changing your default or the versions used by other tools.

For your default toolchain, the commands distinguish discovery, installation and selection:

```sh
panack toolchain list --available
panack toolchain install 0.1.0-alpha.17
panack toolchain use 0.1.0-alpha.17
```

`install` retains a runtime. `use` selects an already verified one. `panack toolchain update --channel alpha` explicitly asks to acquire and select the newest eligible release in that channel.

Normal program invocation doesn't check for updates.

Alpha.17 is the first published release supporting this management protocol, so transitions between two compatible published releases still await a later version. Managed startup also has a known cost; further optimisation remains work to do.

The useful change today is that an independent author can give someone a tool with a short, recognisable installation instruction. That tool can be an HTTP service, a document extractor or something we haven't written yet.

It doesn't need to become part of the Panackelty distribution first.
