// Reviewed release documentation, shared by production and review builds.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {renderMarkdown, headings} = require('./stdlib_docs.cjs');
const chrome = require('./site_chrome.cjs');
const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'docs/release');
const documents = [
  ['docs/reference/html.md','reference/html','HTML reference','Parsing, selectors, opaque values and diagnostics.'],
  ['docs/reference/crawl.md','reference/crawl','Crawler reference','Typed handlers, routes, delivery and finalisation.'],
  ['docs/reference/crawl-policy.md','reference/crawl-policies','Crawl fetch and policies','Redirects, robots, pacing, retries and origin scopes.'],
  ['docs/reference/crawl-report.md','reference/crawl-report','Crawl reports','Terminal outcomes, accounting and partial success.'],
  ['docs/reference/crawl-frontier.md','reference/crawl-frontier','Crawl frontier','Pure same-origin FIFO admission and deduplication.'],
  ['docs/reference/http-url.md','reference/http-url','HTTP URL reference','Parse, normalise and resolve supported HTTP URLs.'],
  ['docs/reference/http-client.md','reference/http-client','HTTP client reference','Fetch pages with explicit limits and diagnostic errors.'],
  ['docs/guides/HTML_EXTRACTION.md','playbook/html','HTML extraction playbook','Extract products and nested sections from saved HTML.'],
  ['docs/guides/CRAWLING.md','playbook/crawl','Crawler playbook','Run a concurrent catalogue crawl and export JSON Lines.'],
  ['docs/reference/json.md','reference/json','JSON reference','Parse and write JSON with exact numbers and explicit limits.'],
  ['docs/guides/LANGUAGE_ERGONOMICS.md','playbook/language-ergonomics','Language ergonomics','Propagate and recover, build records and write clearer expressions.'],
  ['docs/guides/CONCURRENCY.md','playbook/concurrency','Concurrency','Compose bounded concurrent operations with explicit ownership.'],
  ['docs/guides/PROJECTS.md','playbook/projects','Create and run projects','Start a project or HTTP service and run it through panack.'],
  ['docs/guides/APPLICATIONS.md','playbook/applications','Install and manage tools','Install, update, repair and roll back named applications.'],
  ['docs/guides/SHARE_A_TOOL.md','playbook/share-a-tool','Share a tool','Package a useful program and give users a simple installation command.'],
  ['docs/guides/TOOLCHAIN.md','playbook/toolchain','Manage the toolchain','Install releases, select a version and recover interrupted work.'],
  ['docs/guides/RUNTIME_ERRORS.md','playbook/runtime-errors','Runtime errors','Find source locations for runtime failures without changing program I/O.'],
  ['docs/guides/DEVELOPER_TOOLS.md','playbook/developer-tools','Build developer tools','Complete file-discovery, subprocess and small build-tool programs.'],
].map(([source,route,title,intro])=>({source,route,title,intro,name:path.posix.basename(source)}));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const escape = text => text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function snapshot(core, revision='HEAD') {
  const git = (...args)=>execFileSync('git',['-C',core,...args]);
  revision=git('rev-parse',revision+'^{commit}').toString().trim();
  fs.mkdirSync(directory,{recursive:true});
  const entries=documents.map(doc=>{
    const text=git('show',revision+':'+doc.source);
    fs.writeFileSync(path.join(directory,doc.name),text);
    return {...doc,sha256:hash(text)};
  });
  fs.writeFileSync(path.join(directory,'snapshot.json'),JSON.stringify({schema:1,repository:'sproates/panackelty',revision,dirty:false,release:'alpha.20',publication:'release',documents:entries},null,2)+'\n');
}

function readSnapshot(sourceDirectory=directory) {
  const metadata=JSON.parse(fs.readFileSync(path.join(sourceDirectory,'snapshot.json'),'utf8'));
  if(metadata.schema!==1 || metadata.repository!=='sproates/panackelty' || !/^[0-9a-f]{40}$/.test(metadata.revision) ||
    typeof metadata.dirty!=='boolean' || metadata.release!=='alpha.20' || metadata.publication!=='release' ||
    !Array.isArray(metadata.documents) || metadata.documents.length!==documents.length) throw new Error('Invalid Release documentation snapshot');
  const sources={};
  documents.forEach((doc,i)=>{
    const item=metadata.documents[i];
    for(const key of ['source','route','title','intro','name']) if(item[key]!==doc[key]) throw new Error('Snapshot route mismatch');
    const text=fs.readFileSync(path.join(sourceDirectory,doc.name),'utf8');
    if(hash(text)!==item.sha256) throw new Error('Snapshot hash mismatch: '+doc.name);
    sources[doc.source]=text;
  });
  return {metadata,sources};
}
function rewrite(doc,text,metadata,sources) {
  return text.split(/(```[\s\S]*?```)/g).map(part=>part.startsWith('```')?part:part.replace(/\[([^\]]+)\]\(([^)]+)\)/g,(whole,label,target)=>{
    const coreLink=target.match(/^https:\/\/github\.com\/sproates\/panackelty\/blob\/[^/]+\/(.+)$/);
    if(/^https?:/.test(target) && !coreLink) return whole;
    const [file,fragment]= (coreLink?coreLink[1]:target).split('#');
    const resolved=coreLink?file:file?path.posix.normalize(path.posix.join(path.posix.dirname(doc.source),file)):doc.source;
    const destination=documents.find(d=>d.source===resolved);
    if(destination){
      const heading=fragment && headings(sources[resolved]).find(h=>h.id===fragment || h.text.toLowerCase().replace(/[`.,:()[\]]/g,'').replace(/ /g,'-')===fragment);
      if(fragment && !heading) throw new Error('Unknown documentation anchor: '+target);
      return `[${label.replace(/`/g,'')}](/${destination.route}/${fragment?'#'+heading.id:''})`;
    }
    const existing = {'docs/reference/http-client.md':'/reference/http-client/'};
    if(existing[resolved]) return `[${label}](${existing[resolved]}${fragment?'#'+fragment:''})`;
    return `[${label.replace(/`/g,'')}](https://github.com/${metadata.repository}/blob/${metadata.revision}/${resolved}${fragment?'#'+fragment:''})`;
  })).join('');
}
function render(doc,metadata,sources,home,origin,indexable=false) {
  // Core acceptance markers are metadata, but fenced examples remain literal.
  const prose=sources[doc.source].split(/(```[\s\S]*?```)/g).map(part=>part.startsWith('```')?part:part.replace(/^<!-- (?:(?:example|output):[a-z0-9-]+|end-example) -->\s*$/gm,'')).join('');
  const source=rewrite(doc,prose.replace(/^# [^\n]+\n/,''),metadata,sources);
  const toc=headings(source).map(h=>`<li class="toc-level-${h.level}"><a href="#${h.id}">${escape(h.text)}</a></li>`).join('\n');
  const navigation=documents.map(d=>`<a href="../../${d.route}/"${doc.route===d.route?' aria-current="page"':''}>${escape(d.title)}</a>`).join(' · ');
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${indexable?'':'<meta name="robots" content="noindex,nofollow">'}<meta name="theme-color" content="#15130f">
${origin?`<link rel="canonical" href="${escape(origin+'/'+doc.route+'/')}"><meta property="og:url" content="${escape(origin+'/'+doc.route+'/')}">`:''}
<meta name="description" content="${escape(doc.intro)}"><link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../styles.css"><link rel="stylesheet" href="../../chrome.css">
<title>${escape(doc.title)} — Panackelty</title></head><body>
<a class="skip-link" href="#main">Skip to content</a><!-- SITE_HEADER -->
<main id="main" class="capabilities-page http-docs stdlib-api-reference">
<section class="capabilities-hero" aria-labelledby="page-title"><p class="eyebrow">Alpha.20 · reference and guides</p>
<h1 id="page-title">${escape(doc.title)}</h1><p class="lede">${escape(doc.intro)}</p>
<details><summary>More alpha.20 references and guides</summary><nav aria-label="Release reference and guides">${navigation}</nav></details></section>
<div class="capabilities-layout"><nav class="capabilities-toc" aria-label="On this page"><p class="eyebrow">On this page</p><ul>${toc}</ul></nav>
<article class="capabilities-content http-docs-content">${renderMarkdown(source)}
<p class="source-reference">Core documentation: <a href="https://github.com/${metadata.repository}/blob/${metadata.revision}/${doc.source}">${metadata.revision.slice(0,8)}</a>.</p>
</article></div><!-- SITE_CLOSING --></main><!-- SITE_FOOTER --><script src="../../site.js" defer></script></body></html>\n`;
  // These pages share the existing two-level API/playbook chrome and API nav state.
  return chrome(home,html,doc.route.startsWith('playbook/')?'playbook/http-server':'reference/http-client');
}
function preview(destination,origin) {
  destination=path.resolve(destination);
  const build=path.join(root,'build')+path.sep;
  if(!destination.startsWith(build) || !fs.existsSync(path.join(destination,'preview.json'))) throw new Error('Use an existing build/ preview artifact, never site/ or a production output');
  const address=new URL(origin);
  if(!['http:','https:'].includes(address.protocol) || address.origin!==origin || address.username || address.password || address.hostname==='panackelty.com' || address.hostname==='www.panackelty.com') throw new Error('Use the reachable review origin, without a path or production hostname');
  const {metadata,sources}=readSnapshot();
  const home=fs.readFileSync(path.join(root,'site/index.html'),'utf8');
  for(const doc of documents){
    const target=path.join(destination,doc.route,'index.html');
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,render(doc,metadata,sources,home,origin));
  }
  const index=path.join(destination,'api/index.html');
  const html=fs.readFileSync(index,'utf8');
  if(!html.includes('id="release-docs-preview"')) fs.writeFileSync(index,html.replace('</main>',`<section class="content-section" id="release-docs-preview"><h2>Release reference and guides</h2><ul>${documents.map(d=>`<li><a href="../${d.route}/">${escape(d.title)}</a></li>`).join('')}</ul></section></main>`));
  fs.writeFileSync(path.join(destination,'release-docs-preview.json'),JSON.stringify(metadata,null,2)+'\n');
  return documents.map(d=>'/'+d.route+'/');
}
function publish(destination) {
  const {metadata,sources}=readSnapshot();
  const home=fs.readFileSync(path.join(root,'site/index.html'),'utf8');
  for(const doc of documents){
    const target=path.join(destination,doc.route,'index.html');
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,render(doc,metadata,sources,home,'https://panackelty.com',true));
  }
}
module.exports={documents,snapshot,readSnapshot,rewrite,render,preview,publish};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args[0]==='--core' && args[1]) snapshot(path.resolve(args[1]),args[2]||'HEAD');
  else if(args[0]==='--site' && args[1]) publish(path.resolve(args[1]));
  else if(args[0]==='--preview' && args[1] && args[2]==='--origin' && args[3]) console.log(preview(args[1],args[3]).join('\n'));
  else if(args.length===1 && args[0]==='--check') {readSnapshot();console.log('Release documentation snapshot hashes passed');}
  else throw new Error('Use --core CHECKOUT [REVISION], --check, --site OUTPUT, or --preview build/PREVIEW --origin http://LAN-IP:PORT');
}
