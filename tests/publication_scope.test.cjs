const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const {select,contentOnly,staticFragment,editorialExpectationOnly}=require('../scripts/publication_scope.cjs');
test('real Git changes select articles only for regular article and draft Markdown',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'article-scope-'));
  const git=args=>execFileSync('git',args,{cwd:dir,encoding:'utf8'});
  const write=(p,s)=>{fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),s);};
  const commit=()=>{git(['add','.']);git(['-c','user.name=Test','-c','user.email=test@example.com','commit','-qm','fixture']);return git(['rev-parse','HEAD']).trim();};
  try {
    git(['init','-q']);write('content/articles/one.md','first');const base=commit();
    write('content/articles/one.md','edited');const edit=commit();assert.equal(select(base,edit,git),'articles');
    write('drafts/two.md','draft');const draft=commit();assert.equal(select(edit,draft,git),'articles');
    fs.renameSync(path.join(dir,'drafts/two.md'),path.join(dir,'content/articles/two.md'));const published=commit();assert.equal(select(draft,published,git),'articles');
    fs.unlinkSync(path.join(dir,'content/articles/two.md'));const removed=commit();assert.equal(select(published,removed,git),'articles');
    write('scripts/articles.cjs','changed renderer');const mixed=commit();assert.equal(select(base,mixed,git),'full');
    fs.unlinkSync(path.join(dir,'content/articles/one.md'));fs.symlinkSync('../../scripts/articles.cjs',path.join(dir,'content/articles/one.md'));const symlink=commit();assert.equal(select(mixed,symlink,git),'full');
    assert.equal(select(base,base,git),'full');assert.equal(select('',base,git),'full');
    assert.equal(select('0'.repeat(40),base,git),'full');assert.equal(select(base,'f'.repeat(40),git),'full');
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('unknown paths, images, workflows and unavailable history retain full validation',()=>{
  for (const file of ['site/images/chart.svg','site/index.html','.github/workflows/check.yml','README.md','content/articles/a.json','drafts/nested/a.md']) {
    assert.equal(select('a'.repeat(40),'b'.repeat(40),()=>file+'\0'),'full');
  }
  assert.equal(select('a'.repeat(40),'b'.repeat(40),()=>{throw Error('unavailable');}),'full');
});
test('article gate requires assembly success and skipped unrelated jobs, never failed jobs',()=>{
  const workflow=fs.readFileSync('.github/workflows/check.yml','utf8');
  const gate=workflow.match(/        run: \|\n(          test "\$LOOKUP"[\s\S]*?)\n\n  publish:/)[1].replace(/^          /gm,'');
  const env={LOOKUP:'success',REUSED_RUN:'',SCOPE:'articles',ASSEMBLY:'success',RELEASE:'skipped',BROWSER:'skipped'};
  const check=env=>spawnSync('/bin/sh',['-e','-c',gate],{env}).status;
  assert.equal(check(env),0);
  for(const key of ['LOOKUP','ASSEMBLY','RELEASE','BROWSER']) for(const value of ['failure','cancelled']) assert.notEqual(check({...env,[key]:value}),0);
  assert.notEqual(check({...env,SCOPE:'unknown'}),0);
  assert.notEqual(check({...env,ASSEMBLY:'skipped'}),0);
  for(const name of ['Read pinned preview tool revision','Check out pinned preview tool source','Install native tool build prerequisites','Build the preview tool once']) assert.ok(workflow.includes(`name: ${name}\n        if: needs.reuse.outputs.scope == 'full'`));
  for(const job of ['release','browser']) assert.match(workflow.split(`  ${job}:`)[1].split(/\n  [a-z]+:/)[0],/needs.reuse.outputs.scope == 'full'/);
  assert.match(workflow,/run: node --test tests\/articles.test.cjs tests\/sitemap.test.cjs/);
  assert.match(workflow,/- run: make build/);
  assert.match(workflow,/Verify deployed website bytes and provenance/);
});

test('roadmap route accepts static content but preserves the surrounding page and executable boundaries',()=>{
  const wrap=body=>`<head><script src="site.js"></script></head><main id="main">${body}</main><footer>Unchanged</footer>`;
  const before=wrap('<section id="alpha-18"><h2>Alpha.18</h2><p>Planned</p></section>');
  const after=wrap('<section id="future-alpha-releases"><h2>Future alpha releases.</h2><p>Not released</p></section>');
  assert.equal(contentOnly('site/roadmap/index.html',before,after),true);
  for(const injection of ['<script>alert(1)</script>','<style>body{display:none}</style>','<iframe></iframe>','<img src="x">','<p onclick="run()">x</p>','<p style="color:red">x</p>','<a href="javascript:run()">x</a>','<a href=" javascript:run()">x</a>','<a href="//example.com">x</a>','<a href="jav&#97;script:run()">x</a>','<!--><script>x</script>-->','<p><malformed']) {
    assert.equal(contentOnly('site/roadmap/index.html',before,wrap(injection)),false,injection);
  }
  assert.equal(contentOnly('site/roadmap/index.html',before,after.replace('site.js','other.js')),false);
  assert.equal(contentOnly('site/roadmap/index.html',before,after.replace('<footer>Unchanged','<footer>Changed')),false);
  assert.equal(contentOnly('site/roadmap/index.html',before,after.replace('</main>','')),false);
  const home=label=>`<header>Navigation</header><div class="release-overview"><a href="roadmap/">${label}</a></div><p>Other homepage text</p>`;
  assert.equal(contentOnly('site/index.html',home('Alpha.18'),home('Future alpha releases')),true);
  assert.equal(contentOnly('site/index.html',home('Alpha.18'),home('Future alpha releases').replace('Other homepage text','Changed')),false);
  assert.equal(staticFragment('<p>Text &amp; more <code>panack</code></p><!-- SITE_CLOSING -->'),true);
});

test('roadmap Git routing includes focused plumbing but rejects unrelated, mixed and unusual entries',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'roadmap-scope-'));
  const git=args=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const write=(p,s)=>{fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),s);};
  const commit=()=>{git(['add','.']);git(['-c','user.name=Test','-c','user.email=test@example.com','commit','-qm','fixture']);return git(['rev-parse','HEAD']).trim();};
  try {
    git(['init','-q']);
    write('site/index.html','<div class="release-overview"><p>Alpha.18</p></div>');
    write('site/roadmap/index.html','<main id="main"><p>Alpha.18</p></main>');
    const controls=['scripts/publication_scope.cjs','tests/publication_scope.test.cjs','.github/workflows/check.yml'];
    for(const p of controls)write(p,'original');
    write('tests/website.browser.mjs',"await expect(page.locator('#alpha-18')).toContainText('Alpha.18');");
    const base=commit();
    write('site/index.html','<div class="release-overview"><p>Future alpha releases</p></div>');
    write('site/roadmap/index.html','<main id="main"><p>Future alpha releases</p></main>');
    write('ROADMAP.md','Future alpha releases');
    write('tests/website.browser.mjs',"await expect(page.locator('#future-alpha-releases')).toContainText('Future alpha releases.');");
    for(const p of controls)write(p,'updated');
    const focused=commit();assert.equal(select(base,focused,git),'roadmap');
    for(const file of ['site/styles.css','site/playground.json','site/native-release.txt','scripts/assemble_site.sh','.github/workflows/browser-validation.yml','site/examples/index.html','content/articles/mixed.md']) {
      git(['reset','--hard',focused]);write(file,'unrelated');const head=commit();assert.equal(select(base,head,git),'full',file);
    }
    git(['reset','--hard',focused]);write('tests/website.browser.mjs','unrelated test rewrite');assert.equal(select(base,commit(),git),'full');
    git(['reset','--hard',focused]);fs.chmodSync(path.join(dir,'site/index.html'),0o755);assert.equal(select(base,commit(),git),'full');
    git(['reset','--hard',focused]);fs.unlinkSync(path.join(dir,'site/roadmap/index.html'));fs.symlinkSync('../index.html',path.join(dir,'site/roadmap/index.html'));assert.equal(select(base,commit(),git),'full');
    git(['reset','--hard',focused]);fs.unlinkSync(path.join(dir,'.github/workflows/check.yml'));assert.equal(select(base,commit(),git),'full');
    assert.equal(select(base,'f'.repeat(40),git),'full');
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('editorial expectation changes are mechanical, not permission to change browser behaviour',()=>{
  const before="await expect(page.locator('#alpha-18')).toContainText('Alpha.18');\nawait expect(page.locator('#alpha-18')).toContainText('not released');";
  const after="await expect(page.locator('#future-alpha-releases')).toContainText('Future alpha releases.');\nawait expect(page.locator('#future-alpha-releases')).toContainText('not released');";
  assert.equal(editorialExpectationOnly(before,after),true);
  assert.equal(editorialExpectationOnly(before,after.replace('not released','available')),false);
});

test('roadmap gate requires focused validation and skips only unrelated jobs',()=>{
  const workflow=fs.readFileSync('.github/workflows/check.yml','utf8');
  const gate=workflow.match(/        run: \|\n(          test "\$LOOKUP"[\s\S]*?)\n\n  publish:/)[1].replace(/^          /gm,'');
  const env={LOOKUP:'success',REUSED_RUN:'',SCOPE:'roadmap',ASSEMBLY:'success',RELEASE:'skipped',BROWSER:'skipped'};
  const check=env=>spawnSync('/bin/sh',['-e','-c',gate],{env}).status;
  assert.equal(check(env),0);
  for(const key of ['LOOKUP','ASSEMBLY','RELEASE','BROWSER']) for(const value of ['failure','cancelled']) assert.notEqual(check({...env,[key]:value}),0);
  assert.notEqual(check({...env,ASSEMBLY:'skipped'}),0);
  assert.notEqual(check({...env,SCOPE:'unknown'}),0);
  assert.equal(check({...env,SCOPE:'full',RELEASE:'success',BROWSER:'success'}),0);
  assert.notEqual(check({...env,SCOPE:'full'}),0);
  const step=workflow.split('name: Validate roadmap content and publication routing')[1].split('      - run: make build')[0];
  assert.match(step,/if: needs.reuse.outputs.scope == 'roadmap'/);
  for(const file of ['publication_scope','publication','reuse_website_candidate','navigation','articles','sitemap'])assert.ok(step.includes(`tests/${file}.test.cjs`));
  assert.match(step,/sh tests\/pages.sh/);
  assert.match(workflow,/- run: make build/);
  assert.match(workflow,/Verify deployed website bytes and provenance/);
});
