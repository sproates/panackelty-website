const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {documents,readSnapshot,rewrite,render,preview}=require('../scripts/release_docs.cjs');
const directory=path.resolve(__dirname,'../docs/release');
const home=fs.readFileSync(path.resolve(__dirname,'../site/index.html'),'utf8');
const decode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');

test('all seventeen complete references and playbooks render with code, tables and valid local anchors',()=>{
  const {metadata,sources}=readSnapshot();
  const pages=new Map(documents.map(d=>['/'+d.route+'/',render(d,metadata,sources,home)]));
  assert.equal(pages.size,17);
  for(const doc of documents){
    const html=pages.get('/'+doc.route+'/');
    assert.doesNotMatch(html,/preview|unreleased|local draft|Prepared for alpha/i);
    assert.doesNotMatch(html,/rel="canonical"|property="og:url"|SITE_HEADER|SITE_FOOTER|<p>\|/);
    const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,doc.route+' duplicate id');
    for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert(ids.includes(id),doc.route+': '+id);
    let localLinks=0;
    for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
      const target=new URL(href,'https://docs.example/'+doc.route+'/');
      if(target.origin==='https://docs.example' && pages.has(target.pathname)){
        localLinks++;
        if(target.hash) assert(pages.get(target.pathname).includes(`id="${target.hash.slice(1)}"`),doc.route+': '+href);
      }
    }
    assert(localLinks>=documents.length,doc.route+' must check the rendered navigation');
    const blocks=[...html.matchAll(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g)].map(m=>decode(m[1]).trimEnd());
    for(const [,source] of sources[doc.source].matchAll(/```[^\n]*\n([\s\S]*?)\n```/g)) assert(blocks.includes(source.trimEnd()),doc.route+' changed code');
    assert(html.includes('capabilities-toc'));
    assert.doesNotMatch(html,/&lt;!-- (?:example:|output:|end-example)/);
  }
  assert.match(pages.get('/reference/html/'),/<table><thead>/);
  assert.match(pages.get('/reference/crawl-policies/'),/fetch_outcome/);
  assert.match(pages.get('/playbook/crawl/'),/async main/);
});

test('snapshot rejects changed content, route metadata and missing document inventory',()=>{
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'html-crawl-docs-'));
  try{
    fs.cpSync(directory,temporary,{recursive:true});
    readSnapshot(temporary);
    const file=path.join(temporary,documents[0].name);
    fs.appendFileSync(file,'Changed');
    assert.throws(()=>readSnapshot(temporary),/hash mismatch/);
    fs.copyFileSync(path.join(directory,documents[0].name),file);
    const manifest=path.join(temporary,'snapshot.json');
    const metadata=JSON.parse(fs.readFileSync(manifest,'utf8'));
    metadata.documents[0].route='reference/wrong';
    fs.writeFileSync(manifest,JSON.stringify(metadata));
    assert.throws(()=>readSnapshot(temporary),/route mismatch/);
    delete metadata.documents;
    fs.writeFileSync(manifest,JSON.stringify(metadata));
    assert.throws(()=>readSnapshot(temporary),/Invalid Release documentation/);
  } finally {fs.rmSync(temporary,{recursive:true,force:true});}
});

test('core links become local references, code stays literal, and unknown anchors fail',()=>{
  const {metadata,sources}=readSnapshot();
  const doc=documents[0];
  assert.equal(rewrite(doc,'[crawler](crawl.md)',metadata,sources),'[crawler](/reference/crawl/)');
  assert.equal(rewrite(doc,'[crawler](https://github.com/sproates/panackelty/blob/next/docs/reference/crawl.md)',metadata,sources),'[crawler](/reference/crawl/)');
  const code='```text\n[not a link](crawl.md)\n```';
  assert.equal(rewrite(doc,code,metadata,sources),code);
  assert.throws(()=>rewrite(doc,'[bad](crawl.md#absent-heading)',metadata,sources),/Unknown documentation anchor/);
});

test('review sharing metadata uses the supplied LAN origin without a visible release notice',()=>{
  const {metadata,sources}=readSnapshot();
  const html=render(documents[0],metadata,sources,home,'http://10.0.0.9:4187');
  assert.match(html,/<link rel="canonical" href="http:\/\/10\.0\.0\.9:4187\/reference\/html\/">/);
  assert.match(html,/<meta property="og:url" content="http:\/\/10\.0\.0\.9:4187\/reference\/html\/">/);
  assert.doesNotMatch(html,/preview|unreleased|local draft/i);
});

test('production assembly includes release pages while preview stays isolated',()=>{
  assert.throws(()=>preview('site'),/existing build/);
  assert.throws(()=>preview('build/nonexistent-html-crawl-test'),/existing build/);
  const assembly=fs.readFileSync(path.resolve(__dirname,'../scripts/assemble_site.sh'),'utf8');
  assert.match(assembly,/release_docs.cjs/);
  const {metadata,sources}=readSnapshot();
  const html=render(documents[0],metadata,sources,home,'https://panackelty.com',true);
  assert.match(html,/rel="canonical" href="https:\/\/panackelty.com\/reference\/html\/"/);
  assert.doesNotMatch(html,/noindex/);
});
