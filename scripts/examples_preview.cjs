// Unpublished examples handover. Deliberately absent from production assembly.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {renderMarkdown, headings} = require('./stdlib_docs.cjs');
const chrome = require('./site_chrome.cjs');
const root = path.resolve(__dirname, '..');
const draft = path.join(root, 'drafts/examples');
const escape = text => text.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read() {
  const metadata = JSON.parse(fs.readFileSync(path.join(draft, 'snapshot.json'), 'utf8'));
  if (metadata.schema !== 1 || metadata.repository !== 'sproates/panackelty' || metadata.publication !== 'unpublished' || !/^[0-9a-f]{40}$/.test(metadata.revision)) throw Error('Invalid examples snapshot');
  const documents = metadata.documents.map(doc => {
    if (!/^sources\/[a-z-]+\.md$/.test(doc.file) || !/^examples\/[a-z-]+$/.test(doc.route)) throw Error('Invalid draft path');
    const text = fs.readFileSync(path.join(draft, doc.file), 'utf8');
    if (crypto.createHash('sha256').update(text).digest('hex') !== doc.sha256) throw Error('Snapshot hash mismatch: '+doc.file);
    return {...doc, text};
  });
  documents.unshift({route:'examples/install', title:'Install and run the examples', intro:'Choose the matching toolchain, install a named application and share it with others.', text:fs.readFileSync(path.join(draft,'install.md'),'utf8')});
  documents.unshift({route:'examples', title:'Learn by building something useful', intro:'Complete programs, idiomatic patterns and applications you can adapt.', text:fs.readFileSync(path.join(draft,'index.md'),'utf8')});
  return {metadata,documents};
}
function rewrite(doc, documents, metadata) {
  if (!doc.source) return doc.text;
  return doc.text.split(/(```[\s\S]*?```)/g).map(part => part.startsWith('```') ? part : part.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (whole,label,target) => {
    const core = target.match(/^https:\/\/github\.com\/sproates\/panackelty\/blob\/[^/]+\/(.+)$/);
    if (/^https?:/.test(target) && !core) return whole;
    const [file,fragment] = (core ? core[1] : target).split('#');
    const source = core ? file : file ? path.posix.normalize(path.posix.join(path.posix.dirname(doc.source),file)) : doc.source;
    const destination = documents.find(d => d.source === source);
    if (destination) {
      const heading = fragment && headings(destination.text).find(h => h.id === fragment || h.text.toLowerCase().replace(/[`.,:()[\]]/g,'').replace(/ /g,'-') === fragment);
      if (fragment && !heading) throw Error('Unknown draft anchor: '+target);
      return `[${label.replace(/`/g,'')}](/${destination.route}/${fragment ? '#'+heading.id : ''})`;
    }
    return `[${label.replace(/`/g,'')}](https://github.com/${metadata.repository}/blob/${metadata.revision}/${source}${fragment ? '#'+fragment : ''})`;
  })).join('');
}
function render(destination, origin) {
  const output = path.resolve(destination);
  if (!output.startsWith(path.join(root,'build')+path.sep) || !fs.existsSync(path.join(output,'preview.json'))) throw Error('Use an existing preview build under build/');
  const url = new URL(origin);
  if (url.protocol !== 'http:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password || /(^|\.)panackelty\.com$/.test(url.hostname)) throw Error('Use a local HTTP preview origin');
  const {metadata,documents} = read();
  const home = fs.readFileSync(path.join(root,'site/index.html'),'utf8');
  const sourceBase = `https://github.com/${metadata.repository}/blob/${metadata.revision}/`;
  for (const doc of documents) {
    const body = rewrite(doc,documents,metadata).replace(/^# [^\n]+\n/,'');
    const toc = headings(body).map(h=>`<li class="toc-level-${h.level}"><a href="#${h.id}">${escape(h.text)}</a></li>`).join('');
    const nav = documents.map(d=>`<a href="/${d.route}/"${doc.route===d.route?' aria-current="page"':''}>${escape(d.title)}</a>`).join(' · ');
    const content = renderMarkdown(body).replace(/(?:href|src)="\.\.\/\.\.\//g, match=>match.slice(0,match.indexOf('"')+1)+'/');
    const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="${escape(doc.intro)}"><link rel="canonical" href="${url.origin}/${doc.route}/"><meta property="og:url" content="${url.origin}/${doc.route}/"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/chrome.css"><link rel="icon" href="/favicon.svg"><title>${escape(doc.title)} · Panackelty</title></head><body><a class="skip-link" href="#main">Skip to content</a><!-- SITE_HEADER --><main id="main" class="capabilities-page http-docs stdlib-api-reference"><section class="capabilities-hero"><p class="eyebrow">Examples · unpublished review</p><h1>${escape(doc.title)}</h1><p class="lede">${escape(doc.intro)}</p><p>Development snapshot <a href="https://github.com/${metadata.repository}/tree/${metadata.revision}">${metadata.revision.slice(0,8)}</a>. <a href="/examples/install/">Check version and installation requirements</a>.</p><details><summary>Learning paths and applications</summary><nav aria-label="Examples guides">${nav}</nav></details></section><div class="capabilities-layout"><nav class="capabilities-toc" aria-label="On this page"><p class="eyebrow">On this page</p><ul>${toc}</ul></nav><article class="capabilities-content http-docs-content">${content}<p class="source-reference">${doc.source ? `<a href="${sourceBase}${doc.source}">Canonical source guide</a> · ` : ''}<a href="https://github.com/${metadata.repository}/archive/${metadata.revision}.tar.gz">Reviewed source archive</a> · <a href="${sourceBase}CONTRIBUTING.md">Contributor setup</a>. Existing execution evidence is reused; this preview does not publish a toolchain or application.</p></article></div></main><!-- SITE_FOOTER --><script src="/site.js" defer></script></body></html>`;
    const target = path.join(output,doc.route,'index.html');
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,chrome(home,page,doc.route==='examples'?'examples':'playbook/http-server'));
  }
  fs.writeFileSync(path.join(output,'examples-handover.json'),JSON.stringify(metadata,null,2)+'\n');
  return documents.map(d=>'/'+d.route+'/');
}
module.exports={read,rewrite,render};
if (require.main===module) {
  const args=process.argv.slice(2);
  if (args[0]==='--check' && args.length===1) { const {metadata,documents}=read(); for(const doc of documents) rewrite(doc,documents,metadata); console.log('Examples snapshot and guide anchors passed'); }
  else if(args[0]==='--preview' && args[2]==='--origin' && args.length===4) console.log(render(args[1],args[3]).join('\n'));
  else throw Error('Use --check or --preview build/DESTINATION --origin http://LAN-IP:PORT');
}
