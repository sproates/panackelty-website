---
title: Language usability
status: published
date: 2026-12-30
publishedAt: 2026-12-30T16:11:00+01:00
summary: Clickable errors, runtime source locations and less waiting. Recent work on the everyday experience of writing Panackelty.
tags:
  - tooling
  - errors
  - compiler
  - developer experience
---

I've spent quite a lot of time making Panackelty code nicer to write. Error propagation, contextual record literals and string interpolation all help reduce the amount of code you need to express an idea.

But there's another part of language usability: what happens once you've written it?

You need to check the program, understand why something was rejected, and find the source of a failure when it runs. If each of those sends you hunting through files or trying to reconstruct what the compiler was thinking, the language is making you do unnecessary work.

Recent work has been about shortening that distance. Some of it is available in alpha.20 and the VS Code extension today. Faster repeated explanations and terminal colours are implemented on the development branch, ready for a future release.

## Take me to the code

The [Panackelty VS Code extension](/get-started/) started with syntax highlighting and ordinary editing support. It now has an explicit **Panackelty: Check project** command as well.

Open your project, save your edits and run the command. Compiler errors appear in the Problems panel, where selecting an error takes you to its source location. The complete compiler output is still available in the Output channel, including messages that don't have a location.

That sounds fairly ordinary. It should be.

You shouldn't need to copy a filename out of a terminal, find it in your project and count down to the right line. And the extension shouldn't have a different opinion from the compiler about whether your program is valid. It runs the installed compiler against the project and presents what it reports.

The command finds the nearest project manifest above the active file, within the workspace. That matters when you've opened a larger folder containing several projects: the file you're working on provides the context, rather than leaving you to assemble a command with the right paths.

There's also a less visible part of making clickable errors work. Suppose you check a file, get an error on line 20, then insert five lines above it. That old position is no longer reliable. Editing clears stale check results; you run the check again when you want an updated answer.

This is deliberately still a modest extension. Checking is explicit, rather than happening on every keystroke, and it doesn't yet provide completion, hover information or a language server. But the things it does provide need to behave predictably.

## When the program fails at runtime

A runtime failure needs a different kind of help. Knowing that an array index is out of bounds is a start, but you also need to know which expression used it and how execution got there.

Alpha.20 added source-aware runtime diagnostics. Here's a small program that tries to read beyond the end of an array. Save it as `items.panack`:

```panack
pure pick(items: [Nat], index: Nat): Nat {
  items[index]
}
main(): Void { print(pick([7], 2)) }
```

Run it with:

```sh
panack run --source-errors items.panack
```

The first line is still the original error:

```text
error: VM trap: index is out of bounds
```

The added context connects it to the source. These are excerpts from the two reported frames, with the instruction and source-map bookkeeping omitted:

```text
function: project/items.panack:pick
location: project/items.panack:2:3
expression: items[index]

function: project/items.panack:main
location: project/items.panack:4:22
expression: pick([7], 2)
```

Now I can see both the access that failed and the call that supplied the arguments. In VS Code 0.3.0, **Panackelty: Run with source diagnostics** runs the program in the integrated terminal, where those workspace locations are clickable. Runtime messages stay beside the program's output; compiler checks use the Problems panel.

The program runs once. Looking up the failure doesn't execute it again. That's particularly important for a program that writes files or sends requests: asking where it failed mustn't repeat the work it did before stopping.

There is a cost to preparing and resolving that context, so this remains an explicit development mode. It also takes care with stale source files. If the source has changed and can no longer be matched to the executed program, an honest unavailable location is better than a confident link to the wrong line.

## Waiting is part of usability

I've already written about [what `panack explain` can tell you](/articles/do-not-underestimate-panack-explain/) and [moving to an interactive explorer](/articles/a-new-direction-for-panack-explain/). The recent change is about how quickly you can get back into a review you've already opened.

An explanation can be accurate and still be frustrating if opening it interrupts your train of thought.

The latest improvement reuses a successful interactive review when its inputs are unchanged. It still validates those inputs, including the source dependencies. An edit means the old review can no longer stand in for a fresh one.

On the measured Mac, reopening an unchanged function in Panackelty's package tool took about 0.32 seconds, and one in the compiler took about 0.66 seconds. Those are median times to the first complete screen over three repeated opens. They're specific repeat-use measurements, not a claim that every explanation now opens in under a second. A first visit or a changed program still needs the underlying work.

But returning to something you've just been inspecting is a common activity. Making that quick is worthwhile in its own right.

## Easier to read, wherever you read it

The newest addition is terminal-aware colour for compiler errors and text explanations. Error labels and source markers stand out, while explanation labels are easier to pick out in a longer report.

Colour is extra information for the eye. The words, source positions and spacing still need to work without it.

Automatic mode checks the output stream it's actually writing to. If you save a text explanation to a file while leaving errors in the terminal, the saved report stays plain and terminal diagnostics can still use colour. Checking whether the command was launched from a terminal wouldn't be enough; the two destinations can be different.

`NO_COLOR` is respected, and you can explicitly choose `--color=always` or `--color=never` immediately after the command. Captured VS Code diagnostics remain plain, and the tool doesn't recolour your program's own output. A script reading a report shouldn't have to strip out decoration that was meant for a person.

These are small details compared with designing a type system. But they're details you meet repeatedly while writing a real program. I want Panackelty to make that everyday work easier, including the moments when the program isn't doing what you intended.
