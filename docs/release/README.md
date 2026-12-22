# Released references and practical guides

The seventeen documents in this directory are copied from the reviewed core
commit in `snapshot.json`. Each entry records its source path, content hash and
public route. The HTTP/stdlib layout provides tables, code, a contents list and
local links. Edit the canonical core document first, then refresh the snapshot.

`scripts/release_docs.cjs --core ../panackelty REVISION` reads committed files,
never uncommitted working-tree edits. `--check` verifies the complete inventory
and every hash. Production assembly uses `--site OUTPUT` to render the public
routes with canonical metadata. The preview builder removes production sharing
metadata and prevents indexing before serving the complete review artifact.

Refreshes must preserve code blocks and resolve local anchors. Run the release
document tests, whole-site link/assembly checks and appropriate released-example
acceptance. Website approval and publication remain separate from core releases.
