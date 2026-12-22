const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const checkPages = require('../scripts/check_pages.cjs');
test('assembled website navigation and deployed bytes resolve; failures remain visible', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-links-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.cpSync('site', root, {recursive: true});
  require('../scripts/release_docs.cjs').publish(root);
  execFileSync('node', ['scripts/articles.cjs', '.', root]);
  fs.mkdirSync(path.join(root, 'releases'));
  fs.writeFileSync(path.join(root, 'releases/index.html'), execFileSync('sh', ['scripts/release_history.sh', '.']));
  fs.mkdirSync(path.join(root, 'playground'));
  fs.writeFileSync(path.join(root, 'playground/index.html'), '<a href="../">home</a>');
  const version = 'a'.repeat(64);
  const assets = `playground/assets/${version}`;
  fs.mkdirSync(path.join(root, assets), {recursive:true});
  fs.writeFileSync(path.join(root, 'playground/asset-version.txt'), version + '\n');
  for (const name of ['vm.wasm', 'compiler.bc', 'stdlib.json', 'worker.mjs', 'provenance.json']) {
    fs.writeFileSync(path.join(root, assets, name), 'fixture');
  }
  fs.mkdirSync(path.join(root, 'help/topics'), {recursive:true});
  fs.writeFileSync(path.join(root, 'help/index.html'), '<a href="topics/example.html">topic</a>');
  fs.writeFileSync(path.join(root, 'help/topics/example.html'), '<a href="../index.html">back</a>');
  const targets = await checkPages(root);
  assert(targets.has('help/topics/example.html'));
  assert(targets.has('playground/index.html'));
  fs.writeFileSync(path.join(root, 'publication.json'), JSON.stringify({schema:1,site_sha:'5'.padStart(40, '0'),check_run:5}));
  const visited = [];
  let stale = false;
  let broken = false;
  let wrongMime = false;
  let staleWasm = false;
  t.mock.method(global, 'fetch', async url => {
    assert.equal(url.origin, 'https://example.test', 'must not depend on external coverage host');
    const file = url.pathname.endsWith('/') ? url.pathname.slice(1) + 'index.html' : url.pathname.slice(1);
    visited.push(file);
    if (broken) return {ok: false, status: 404};
    return {ok: true,
      headers: new Map([['content-type', wrongMime ? 'text/html' : 'application/wasm']]),
      arrayBuffer: async () => staleWasm && file === `${assets}/vm.wasm`
        ? Buffer.from('stale') : fs.readFileSync(path.join(root, file)),
      text: async () => stale && file === 'publication.json'
      ? 'old provenance' : fs.readFileSync(path.join(root, file), 'utf8')};
  });
  await checkPages(root, 'https://example.test/');
  assert(visited.includes('help/topics/example.html'));
  assert(visited.includes(`${assets}/vm.wasm`));
  assert(visited.includes(`${assets}/worker.mjs`));
  wrongMime = true;
  await assert.rejects(checkPages(root, 'https://example.test/'), /MIME/);
  wrongMime = false; staleWasm = true;
  await assert.rejects(checkPages(root, 'https://example.test/'), /playground content/);
  staleWasm = false;
  stale = true;
  await assert.rejects(checkPages(root, 'https://example.test/'), /provenance/);
  stale = false; broken = true;
  await assert.rejects(checkPages(root, 'https://example.test/'), /404/);
  broken = false;
  fs.writeFileSync(path.join(root, 'coverage/summary.txt'), 'stale bundled report');
  await assert.rejects(checkPages(root), /Unexpected bundled coverage/);
  fs.unlinkSync(path.join(root, 'coverage/summary.txt'));
  fs.unlinkSync(path.join(root, 'help/topics/example.html'));
  await assert.rejects(checkPages(root), /ENOENT/);
  fs.writeFileSync(path.join(root, 'help/index.html'), '<a href="../../outside.html">escape</a>');
  await assert.rejects(checkPages(root), /Escaping link/);
});

test('homepage section navigation and example references have unique targets', () => {
  const html = ['examples/index.html','get-started/index.html'].map(file => fs.readFileSync(`site/${file}`, 'utf8')).join('');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  for (const file of ['examples/index.html','get-started/index.html']) {
    const pageIds = [...fs.readFileSync(`site/${file}`, 'utf8').matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(pageIds).size, pageIds.length, `${file}: duplicate page anchor`);
  }
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
    assert(ids.includes(target), `missing anchor: ${target}`);
  }
  for (const [, labels] of html.matchAll(/aria-labelledby="([^"]+)"/g)) {
    for (const label of labels.split(/\s+/)) assert(ids.includes(label), `missing accessible label: ${label}`);
  }
  for (const name of ['hello', 'guards', 'exact']) {
    assert(ids.includes(`${name}-source`), `missing runnable example: ${name}`);
    assert(ids.includes(`${name}-output`), `missing expected output: ${name}`);
  }
});

test('HTTP API link stays out of the footer and homepage Explore links', () => {
  const html = fs.readFileSync('site/index.html', 'utf8');
  const explore = html.match(/<section class="closing">[\s\S]*?<\/section>/)?.[0];
  assert(explore, 'homepage has an Explore section');
  assert.doesNotMatch(explore, /reference\/http-server\//);
  const footer = html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
  assert(footer, 'homepage has the shared footer');
  assert.doesNotMatch(footer, /reference\/http-server\//);
  assert.doesNotMatch(footer, /HTTP Server reference · alpha\.14 development/);
});

test('HTTP documents are synchronized and every local anchor resolves', () => {
  const {run, documents} = require('../scripts/http_docs.cjs');
  run(undefined, true);
  for (const doc of documents) {
    const html = fs.readFileSync(`site/${doc.route}/index.html`, 'utf8');
    const source = fs.readFileSync(`docs/http/${doc.name}`, 'utf8');
    const blocks = [...source.matchAll(/```[\w-]*\n([\s\S]*?)\n```/g)].map(m => m[1]);
    const rendered = [...html.matchAll(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g)].map(m => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
    assert.deepEqual(rendered, blocks, 'all code blocks retain their exact source text');
    assert(!html.includes('\u0000'), 'rendered content contains no unresolved Markdown tokens');
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'document IDs are unique');
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
      assert(ids.includes(target), `missing anchor: ${target}`);
    }
    assert.doesNotMatch(html, /Alpha\.14 development API — unreleased/);
  }
});

test('homepage contributor links include the personal website', () => {
  const html = fs.readFileSync('site/index.html', 'utf8');
  assert.match(html, /<span class="contributor-name">Ian Sproates<\/span>/);
  assert.match(html, /<a class="contributor-link" href="https:\/\/sproates\.net" aria-label="Ian Sproates personal website" title="Personal website">[\s\S]*?<span>Website<\/span><\/a>/);
});


test('wrapped Markdown bullet text remains inside its list item', () => {
  const {markdown} = require('../scripts/articles.cjs');
  const html = markdown('- `address`: Bind address. Use `127.0.0.1` for\n  connections from the local machine only.\n- `port`: Port.\n\nA separate paragraph.');
  assert.match(html, /<li><code>address<\/code>: Bind address\. Use <code>127\.0\.0\.1<\/code> for connections from the local machine only\.<\/li>/);
  assert.equal((html.match(/<li>/g) || []).length, 2);
  assert.match(html, /<\/ul>\n<p>A separate paragraph\.<\/p>/);
  assert.equal(markdown('```panack\n  first\n    second\n```'), '<pre><code class="language-panack">  first\n    second</code></pre>');
});
