const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {read,rewrite,render}=require('../scripts/examples_preview.cjs');
const root=path.resolve(__dirname,'..');
const decode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');

test('unpublished snapshot resolves guide anchors and preserves every code block',()=>{
  const {metadata,documents}=read();
  assert.equal(documents.length,15);
  assert.equal(metadata.publication,'unpublished');
  const output=fs.mkdtempSync(path.join(root,'build/examples-render-test-'));
  try {
    fs.writeFileSync(path.join(output,'preview.json'),'{}');
    render(output,'http://127.0.0.1:4300');
    for(const doc of documents){
      const html=fs.readFileSync(path.join(output,doc.route,'index.html'),'utf8');
      assert.match(html,/noindex,nofollow/);
      assert.match(html,/EXAMPLES|Examples/);
      assert.doesNotMatch(html,/canonical[^>]+https:\/\/panackelty.com|SITE_HEADER|SITE_FOOTER|<p>\|/);
      const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
      assert.equal(new Set(ids).size,ids.length,doc.route+' duplicate anchor');
      for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert(ids.includes(id),doc.route+' '+id);
      const blocks=[...html.matchAll(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g)].map(m=>decode(m[1]).trimEnd());
      for(const [,code] of doc.text.matchAll(/```[^\n]*\n([\s\S]*?)\n```/g)) assert(blocks.includes(code.trimEnd()),doc.route+' changed code');
      assert(rewrite(doc,documents,metadata).includes(doc.text.match(/^# .+/)[0]));
    }
    assert.throws(()=>render(output,'https://panackelty.com'),/local HTTP/);
    assert.throws(()=>render(path.join(root,'site'),'http://127.0.0.1:4300'),/preview build/);
  } finally {fs.rmSync(output,{recursive:true,force:true});}
});

test('draft renderer is absent from production assembly and release pins stay alpha.20',()=>{
  assert.doesNotMatch(fs.readFileSync(path.join(root,'scripts/assemble_site.sh'),'utf8'),/examples_preview|drafts\/examples/);
  assert.equal(fs.readFileSync(path.join(root,'site/native-release.txt'),'utf8').trim(),'0.1.0-alpha.20');
});
