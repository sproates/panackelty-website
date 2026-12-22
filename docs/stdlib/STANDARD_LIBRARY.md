# Standard library

Find the **alpha.17 standard-library** module for your task, then open its
reference for signatures, parameters, results, errors and limits. Install the matching
compiler, VM and library together. Host I/O examples require the native toolchain.

## Choose an import, keep the function names

```panack
import stdlib/time as time
```

An ordinary function calls `time.now()` directly. An async function instead uses:

```panack
import stdlib/time/async as time
```

and calls `await time.now()`. Both return `Result[Instant,ClockError]`. Pure helpers
such as `time.seconds(5)` remain ordinary pure calls, even through the async import.
An async import does not make every exported function async.

The module path selects the effect. Async functions may call pure code and await
async operations; importing an ordinary blocking function does not make calling
that function safe inside an async handler. A clock read is impure because its
result depends on when the call occurs.

## Module map

Paths below follow `stdlib/`. An `/async` counterpart exports the same value and
error identities where both interfaces exist. Each module page includes signatures, parameters, return values, behaviour and
errors. Ordinary and async forms are documented together.

| Need | Ordinary module | Async module | Main operations |
| --- | --- | --- | --- |
| Monotonic clock and timers | [time](../../src/stdlib/time.panack) | [time/async](../../src/stdlib/time/async.panack) | `now`, `sleep`; pure duration factories |
| Shared cells | [state](../../src/stdlib/state.panack) | [state/async](../../src/stdlib/state/async.panack) | `create`, `read`, `update` |
| Environment | [environment](../../src/stdlib/environment.panack) | [environment/async](../../src/stdlib/environment/async.panack) | `get` |
| Checked console I/O | [console](../../src/stdlib/console.panack) | [console/async](../../src/stdlib/console/async.panack) | `read`, `write`, `write_line`, `write_error`, `write_error_line` |
| Subprocesses | [process](../../src/stdlib/process.panack) | [process/async](../../src/stdlib/process/async.panack) | `run(Command)`, `arguments`, `exit` |
| Files and directories | [filesystem](../../src/stdlib/filesystem.panack) | [filesystem/async](../../src/stdlib/filesystem/async.panack) | metadata, bounded reads, writes, directory operations |
| Confined filesystem access | [filesystem/confined](../../src/stdlib/filesystem/confined.panack) | [filesystem/confined/async](../../src/stdlib/filesystem/confined/async.panack) | `read`, `read_link`, `root_identity` |
| Staged directory publication | [filesystem/staging](../../src/stdlib/filesystem/staging.panack) | [filesystem/staging/async](../../src/stdlib/filesystem/staging/async.panack) | `create`, `path`, `create_directory`, `write_chunk`, `create_symlink`, `publish`, `discard` |
| SHA-256 | [digest/sha256](../../src/stdlib/digest/sha256.panack) | [digest/sha256/async](../../src/stdlib/digest/sha256/async.panack) | `create`, `update`, `finish`, `close`; pure `hash` |
| Gzip decoding | [compression/gzip](../../src/stdlib/compression/gzip.panack) | [compression/gzip/async](../../src/stdlib/compression/gzip/async.panack) | `create_decoder`, `decode_chunk`, `close` |
| Raw HTTP transport | [network/http_stream](../../src/stdlib/network/http_stream.panack) | [network/http_stream/async](../../src/stdlib/network/http_stream/async.panack) | `open`, `read`, `close` |
| TCP clients and services | No canonical blocking counterpart | [network/tcp/async](../../src/stdlib/network/tcp/async.panack) | `exchange`, `serve_bounded`, `serve_stream`, `serve`, `read_chunk` |
| Nested bytecode execution | [runtime/bytecode](../../src/stdlib/runtime/bytecode.panack) | No async counterpart | Ordinary runtime support; not a handler API |

Pure operations need no async twin: [path construction](../../src/stdlib/path.panack),
[byte slicing](../../src/stdlib/bytes.panack),
[checked UTF-8 decoding](../../src/stdlib/encoding/utf8.panack), numeric operations
and persistent collections can be called from either kind of function.

The [testing modules](../../src/stdlib/testing.panack) provide assertions;
[testing/filesystem](../../src/stdlib/testing/filesystem.panack),
[testing/process](../../src/stdlib/testing/process.panack) and
[testing/reporting](../../src/stdlib/testing/reporting.panack) have `/async`
counterparts for effectful test support.

## Streams and owned resources

Use the module reference for each resource's ownership, limits, cancellation and
cleanup contract. The [async resource guide](/playbook/async-resources/) shows
complete SHA-256 and gzip workflows. The [input and publication guide](/playbook/async-input-and-files/)
combines console input, staging and confined reads.

For complete HTTP requests, start with the [HTTP Client reference](/reference/http-client/).
For incoming requests, use the [HTTP Server reference](/reference/http-server/)
and [Server Playbook](/playbook/http-server/).

## Handle domain errors

Read the error contract on the relevant module page. Where an error exposes a
category, use it for control flow and its documented rendering method for a human
explanation. Do not parse diagnostic prose or automatically retry every error.
There is no universal error record or rendering method.

For example, [filesystem errors](/reference/stdlib-filesystem/#filesystemerror),
[process errors](/reference/stdlib-process/#processerror) and
[HTTP stream errors](/reference/stdlib-http-stream/#httpstreamerror) have different
context and native-detail types. Pure value failures are documented with
[paths](/reference/stdlib-path/), [durations](/reference/stdlib-time/)
and [UTF-8 decoding](/reference/stdlib-utf8/#utf8error).

See the [migration guide](/playbook/stdlib-migration/) when replacing compatibility imports.

## Testing reference

- [Assertions](/reference/stdlib-testing/)
- [Checked reporting](/reference/stdlib-testing-reporting/)
- [Filesystem helpers](/reference/stdlib-testing-filesystem/)
- [Process helpers](/reference/stdlib-testing-process/)

## Anonymous functions, closures and State

The [callable and State guide](../../docs/guides/CALLABLES_AND_STATE.md) combines
these features in a standalone counter and equivalent async HTTP handlers.

## New in alpha.17

[JSON parsing and encoding](/reference/json/) preserves exact numeric values.
The [language ergonomics guide](/playbook/language-ergonomics/) covers result
propagation, Option defaults, records and interpolation.
