---
title: Less nesting, more Panackelty
summary: A preview of alpha.17 ergonomics, from flatter error handling to simpler records, calls and strings, using the programs that prompted the changes.
status: draft
tags:
  - language design
  - ergonomics
  - alpha.17
---

Writing the filesystem examples made something rather obvious: a short sequence of operations could turn into a lot of nested code. Write a file, read it back, decode the bytes. Each operation could fail, so each successful branch contained another `match`.

The types told us what could go wrong. Following what the program actually did took more effort than it should.

That became the starting point for a programme of language ergonomics improvements. The changes are implemented on the development branch and planned for alpha.17. **This is a preview of that release. The examples below need the development toolchain; they won't run unchanged in the released alpha.16 toolchain or the current website playground.**

## Start with the nesting

This is the shape of the filesystem example in alpha.16. The function returns either the note's text or an error message:

```panack
async write_and_read(file: Path): Result[Str,Str] {
  match await files.write(file, "remember the milk".encode_utf8()) {
    Error(problem) => Error(problem.render()),
    Ok(written) => match await files.read(file, 1024) {
      Error(problem) => Error(problem.render()),
      Ok(data) => match utf8.decode(data) {
        Error(decode_error) => Error("The note is not valid UTF-8."),
        Ok(text) => Ok(text)
      }
    }
  }
}
```

The imports are `stdlib/filesystem/async as files` and `stdlib/encoding/utf8 as utf8`. Nothing particularly complicated is happening here, but the indentation keeps increasing because the next operation belongs inside the previous success case.

Here is the same function using the new syntax:

```panack
async write_and_read(file: Path): Result[Str,Str] {
  await files.write(file, "remember the milk".encode_utf8()) or problem {
    return Error(problem.render())
  }
  data <- await files.read(file, 1024) or problem {
    return Error(problem.render())
  }
  text <- utf8.decode(data) or problem {
    return Error("The note is not valid UTF-8.")
  }
  Ok(text)
}
```

`data <- ...` takes the successful value out of a `Result`. If the operation fails, its error value is available as `problem` inside the `or` block. That name is chosen by the programmer. Here the block turns the filesystem's structured error into the string error that this function returns.

The write operation doesn't need a successful value, so it has no binding. We can still handle its error in exactly the same way.

When the enclosing function accepts the error type already, propagation needs no block:

```panack
data <- await files.read(file, 1024)
```

An error returns immediately from the enclosing function. The success type of that function can be different from the read operation's success type; the propagated error must fit its declared error type. There is no implicit conversion from a filesystem error to a string.

For a successful value we don't need, the equivalent explicit propagation is:

```panack
await files.remove_file(file) or return
```

`match` is still useful when we want to inspect several alternatives. We now have a shorter way to express the common case of doing the next thing after an operation succeeds.

## Cleanup stays visible

An early return skips whatever follows it. That matters when the file is temporary and we want to remove it after either a successful read or an error.

The temporary-note example saves the result of the work, attempts cleanup, then decides what to return:

```panack
async temporary_note(): Result[Str,Str] {
  file <- await files.create_temp_file(paths.current()) or problem {
    return Error(problem.render())
  }
  result = await write_and_read(file)
  await files.remove_file(file) or cleanup {
    result or original {
      return Error("${original}\nCleanup also failed: ${cleanup.render()}")
    }
    return Error(cleanup.render())
  }
  result
}
```

This adds the import `stdlib/path as paths`. The distinction between `=` and `<-` does useful work: `result = ...` keeps the whole `Result`, so a failure doesn't return before the removal attempt.

If cleanup succeeds, we return the saved result. If cleanup fails, we report that failure, preserving the original error as well when both operations failed. These are ordinary returned errors; this code doesn't promise cleanup after cancellation or process termination.

There is no `finally` block, exception mechanism or automatic cleanup hidden behind this syntax. The order of operations and the policy for competing errors are in the function.

## The HTTP service becomes easier to follow

The [status-service article](/articles/a-status-endpoint-with-something-to-report/) used a clock reading and a shared counter to report uptime and requests handled. In alpha.16, startup and the handler both needed success branches around the work that followed a clock read.

The updated handler can deal with a clock failure near the operation, then carry on with the successful response:

```panack
server.get("/status", async (request, response): Result[Unit,Str] => {
  total = await state.update(requests, (current) => current + 1)
  now <- await time.now() or problem {
    response.status(503)
    response.send("Requests counted: ${total}; uptime unavailable: the clock could not be read.")
    return Ok(())
  }
  response.send("Requests counted: ${total}; uptime: ${format.decimal(now.difference(started).as_seconds(), places: 3)} seconds")
  Ok(())
})
```

The failure path deliberately returns `Ok(())`: sending a 503 response is a handled outcome for this handler. The counter still increments before the clock read, just as it did in the original program.

The callback's parameter types come from `server.get`, and the counter callback's parameter type comes from `state.update`. They remain typed; we don't need to repeat types that the call already determines.

The response also shows expression interpolation. `${...}` can contain a field access or function call, so we don't need temporary bindings purely to put a calculated value in a string. In this example, `stdlib/format as format` supplies `format.decimal`, which prints the exact duration to three decimal places. It returns a string and also works outside interpolation.

## Give an absent argument a default

The service's port selection used to be:

```panack
port = if arguments.len() == 0 { 8082 } else { arguments[0].parse_nat() }
```

It can now be:

```panack
port = (arguments.first() ?? "8082").parse_nat()
```

`first()` returns an `Option`. `??` takes its value when present and evaluates the fallback only when it is absent. We choose the text first, then parse it once.

This handles a missing argument. It doesn't turn invalid input into the default port or validate the full port range. Those are separate decisions, which a program can express with validation and `Result` handling.

We haven't added a general `?` operator for passing missing values through arbitrary expressions. `Option`, `Result` and the point where a default is chosen remain visible.

## Records need less repetition

The named-handler version of the service collects its startup instant and counter handle in an `AppContext`:

```panack
record AppContext { started: Instant, requests: State[Nat] }
```

Where the expected type is known, we can supply the fields directly:

```panack
server = http.create_bound_contextual_server[AppContext](
  "127.0.0.1", port, { started, requests }
)
```

`{ started, requests }` is shorthand for `{ started: started, requests: requests }`. The expected `AppContext` type gives the literal its type, and the compiler checks its fields. This works in ordinary function calls that expect a record, not just in a special constructor syntax.

The handler can unpack the record in its parameter list (body omitted here):

```panack
async status({ started, requests }: AppContext, request: http.Request, response: http.ResponseWriter): Result[Unit,Str] {
  // The body can use started and requests directly.
}
```

Local bindings and loop bindings support record destructuring too.

When we need a changed copy of a record, we can keep the remaining fields from an existing value:

```panack
record Service { name: Str, port: Nat }

service: Service = { name: "status", port: 8082 }
alternative = { ..service, port: 8083 }
```

`alternative` has the same name and a different port. `service` remains unchanged.

## Calls can say what their arguments mean

Parameter defaults and named arguments make calls easier to read when a few values would otherwise be ambiguous. The formatting call above is one example: `places: 3` says what the number controls.

A function can declare a default for an ordinary parameter:

```panack
pure endpoint(host: Str, port: Nat = 8082): Str {
  "http://${host}:${port}"
}
```

These calls use the same function:

```panack
endpoint("127.0.0.1")
endpoint("127.0.0.1", port: 8083)
endpoint(port: 8083, host: "127.0.0.1")
```

Supplied argument expressions are evaluated once, in the order written at the call site. Naming arguments doesn't reorder their effects.

A stored callable can also be called directly:

```panack
address = @endpoint
address("127.0.0.1", 8082)
```

`@endpoint` refers to the function itself. There is no lookup by a string name, and the callable retains its parameter and result types.

## Patterns and early exits fit ordinary control flow

Sometimes we want a local branch around a present value, rather than a default or an early return. A conditional pattern block expresses that directly:

```panack
Some(argument) <- arguments.first() {
  print("Using port argument ${argument}")
} or {
  print("Using the default port")
}
```

The binding exists inside the matching block. There is also a pattern form of `while` for repeating while a value matches. With `Result`, an `or problem` branch can name the error rather than unpacking `Error` in another match.

Ordinary loops have `break` and `continue`, and functions can return early with a value. For example, processing a list of lines can skip empty lines and stop at a marker:

```panack
for line in lines {
  if line == "" { continue }
  if line == "STOP" { break }
  print(line)
}
```

The compiler accounts for paths that have already returned or exited a loop. We don't need a dummy value after an unconditional exit just to satisfy the surrounding expression.

## A few everyday conveniences

Local mutable bindings support the familiar updates appropriate to their types:

```panack
mut count: Nat = 0
count++
count += 4
if count > 0 { count-- }

mut message: Str = "Requests counted: "
message += "${count}"
```

These update local variables. The guard before decrementing keeps the `Nat` subtraction safe. Updating a shared State cell still uses the explicit State operation shown in the HTTP handler.

Multiline strings make a small response or piece of generated text easier to write without assembling a sequence of escaped newlines:

```panack
summary = """
  Requests counted: ${count}
  Ready for the next request.
  """
```

The shared leading indentation is removed from the nonblank content lines, so the source can stay indented with the surrounding code. Expressions work inside these strings as well.

The [updated temporary-note example](https://github.com/sproates/panackelty/blob/d5bbd969a344b42727a921492a9ed6766fd80709/examples/async_temporary_note.panack) and [complete status service](https://github.com/sproates/panackelty/blob/d5bbd969a344b42727a921492a9ed6766fd80709/examples/network/http_state_closure/src/main.panack) put these changes together. The corresponding website references, tutorials and examples will be updated with the alpha.17 release, once the supporting toolchain is available.
