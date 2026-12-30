---
title: Language usability
status: draft
summary: Understanding a compiler decision, finding a runtime failure and getting back to your code. The everyday experience of working with Panackelty.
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

This is deliberately still a modest extension. Checking is explicit, rather than happening on every keystroke, and it doesn't yet provide completion, hover information or a language server. Editing clears stale check results so yesterday's error doesn't keep pointing at today's code.

## Why does the compiler accept this?

Sometimes the useful question goes beyond where the error is. You want to know why the compiler thinks something is safe, or which assumption it couldn't establish.

Panackelty has `panack explain` for that. For example, save this as `example.panack`:

```panack
pure remaining(n: Nat): Nat {
  if n >= 2 { n - 2 } else { 0 }
}

main(): Void {
  print(remaining(5))
}
```

`Nat` represents non-negative whole numbers, so the compiler needs to establish that the subtraction won't produce a negative result. Here the surrounding condition gives it the information it needs.

Ask for a text explanation:

```sh
panack explain --text example.panack --function remaining
```

Among the other decisions, the report includes:

```text
subtraction: proved
source: project/example.panack:2:15-2:20
expression: n - 2
operand types: Nat, Nat
obligation: left >= right
right constant: 2
left lower bound: 2
guard branch: true
source: project/example.panack:2:6-2:12
expression: n >= 2
reason: retained lower bound is at least the right constant
```

The interesting part is the connection between the subtraction and the condition. The compiler has retained the lower bound established by `n >= 2`, and the explanation shows where that fact came from. Change the subtraction to `n - 3` and that bound is no longer enough.

These are decisions retained from the actual checker. The explanation doesn't run a separate analysis and hope to arrive at the same answer. It can also show inferred types, argument checks and effect requirements. Where information is unavailable, it says so.

Without `--text`, a terminal opens the interactive explorer. You can select a source statement and inspect the decisions behind it. I like being able to ask these questions about accepted code too. Understanding why something works is useful when you're learning the language or changing a function you haven't looked at for a while.

## When the program fails at runtime

A runtime failure needs a different kind of help. Knowing that an array index is out of bounds is a start, but you also need to know which expression used it and how execution got there.

Alpha.20 added source-aware runtime diagnostics. From the command line, use `panack run --source-errors` with your source file. In VS Code 0.3.0, **Panackelty: Run with source diagnostics** provides the same facility, with clickable source locations in the integrated terminal.

The original runtime error remains visible. Added context identifies the source expression and retained callers, where that information can be validated. The program runs once; looking up the failure doesn't execute it again.

There is a cost to preparing and resolving that context, so this remains an explicit development mode. It also takes care with stale source files. If the source has changed and can no longer be matched to the executed program, an honest unavailable location is better than a confident link to the wrong line.

## Waiting is part of usability

An explanation can be accurate and still be frustrating if opening it interrupts your train of thought.

The latest improvement reuses a successful interactive review when its inputs are unchanged. It still validates those inputs, including the source dependencies. An edit means the old review can no longer stand in for a fresh one.

On the measured Mac, reopening an unchanged function in Panackelty's package tool took about 0.32 seconds, and one in the compiler took about 0.66 seconds. Those are median times to the first complete screen over three repeated opens. They're specific repeat-use measurements, not a claim that every explanation now opens in under a second. A first visit or a changed program still needs the underlying work.

But returning to something you've just been inspecting is a common activity. Making that quick is worthwhile in its own right.

## Easier to read, wherever you read it

The newest addition is terminal-aware colour for compiler errors and text explanations. Error labels and source markers stand out, while explanation labels are easier to pick out in a longer report.

Colour is extra information for the eye. The words, source positions and spacing still need to work without it.

Automatic mode checks the output stream it's actually writing to. Redirected output stays plain, and `NO_COLOR` is respected. You can also choose `--color=always` or `--color=never` immediately after the command. Captured VS Code diagnostics remain plain, and the tool doesn't recolour your program's own output.

These are small details compared with designing a type system. But they're details you meet repeatedly while writing a real program. I want Panackelty to make that everyday work easier, including the moments when the program isn't doing what you intended.
