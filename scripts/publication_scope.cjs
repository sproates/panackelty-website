// Focused publication is limited to articles or the roadmap's static content and
// its publication-routing controls. Unrelated/mixed changes retain full checks.
const {execFileSync}=require('node:child_process');
const roadmapPaths=new Set([
  'site/index.html', 'site/roadmap/index.html', 'ROADMAP.md',
  'docs/INFORMATION_ARCHITECTURE.md', 'docs/ARTICLES.md', 'CONTRIBUTING.md',
  'tests/website.browser.mjs', 'scripts/publication_scope.cjs',
  'tests/publication_scope.test.cjs', '.github/workflows/check.yml'
]);
const tags=new Set('a article br code details div em h1 h2 h3 li ol p section span strong summary ul'.split(' '));
const attributes=new Set(['class','id','href','title','role','aria-label','aria-labelledby','aria-hidden']);
function staticFragment(fragment) {
  fragment=fragment.replaceAll('<!-- SITE_CLOSING -->','');
  // A conservative grammar, not a general HTML parser: unfamiliar markup uses
  // the full route. No scripts, styles, events, embedded programs or entities in
  // attributes can enter through roadmap prose.
  let end=0;
  for(const token of fragment.matchAll(/<([^<>]*)>/g)) {
    if(fragment.slice(end,token.index).includes('<')) return false;
    const match=token[1].match(/^(\/)?([a-z][a-z0-9]*)([\s\S]*)$/);
    if(!match || !tags.has(match[2])) return false;
    let rest=match[3];
    if(match[1]) { if(rest.trim()) return false; }
    else {
      while(rest.trim()) {
        const attr=rest.match(/^\s+([a-z][a-z-]*)="([^"<>&\x00-\x1f]*)"/);
        if(!attr || !attributes.has(attr[1])) return false;
        if(attr[1]==='href' && (!attr[2] || /\s/.test(attr[2]) || attr[2].startsWith('//') || (!attr[2].startsWith('https://') && attr[2].includes(':')))) return false;
        rest=rest.slice(attr[0].length);
      }
    }
    end=token.index+token[0].length;
  }
  return !fragment.slice(end).includes('<');
}
function contentOnly(file,before,after) {
  const open=file==='site/index.html' ? '<div class="release-overview">' : '<main id="main">';
  const close=file==='site/index.html' ? '</div>' : '</main>';
  const parts=html=>{
    const start=html.indexOf(open),end=html.indexOf(close,start+open.length);
    if(start<0 || end<0 || html.indexOf(open,start+open.length)!==-1) return null;
    const body=html.slice(start+open.length,end);
    return staticFragment(body) ? [html.slice(0,start+open.length),body,html.slice(end)] : null;
  };
  const old=parts(before),next=parts(after);
  return !!old && !!next && old[0]===next[0] && old[2]===next[2];
}
function editorialExpectationOnly(before,after) {
  // The existing release assertion follows the renamed section; unrelated test
  // edits must not quietly enter this documentation route.
  return after===before.replaceAll("page.locator('#alpha-18')","page.locator('#future-alpha-releases')")
    .replace("toContainText('Alpha.18')","toContainText('Future alpha releases.')");
}
const nativePaths=new Set([
  'site/native-release.json','site/native-release.txt','release-source.json','CHANGELOG.md',
  'site/index.html','site/get-started/index.html','site/roadmap/index.html',
  'README.md','CONTRIBUTING.md','ROADMAP.md','docs/RELEASE_PROMOTION.md',
  'scripts/publication_scope.cjs','tests/publication_scope.test.cjs',
  'tests/website.browser.mjs','.github/workflows/check.yml'
]);
function nativePromotion(paths,base,head,git) {
  if(!paths.every(p=>nativePaths.has(p))) return false;
  const read=(ref,file)=>git(['show',`${ref}:${file}`]);
  const before=JSON.parse(read(base,'site/native-release.json'));
  const after=JSON.parse(read(head,'site/native-release.json'));
  const oldSource=JSON.parse(read(base,'release-source.json'));
  const source=JSON.parse(read(head,'release-source.json'));
  if(before.version===after.version || !/^0\.1\.0-alpha\.\d+$/.test(after.version)) return false;
  if(read(head,'site/native-release.txt').trim()!==after.version) return false;
  if(!['linux-x86_64','macos-arm64'].every(p=>/^[a-f0-9]{64}$/.test(after.sha256?.[p])) || !/^[a-f0-9]{64}$/.test(after.installerSha256)) return false;
  if(source.repository!==oldSource.repository || source.notes!==oldSource.notes || source.documentationCommit!==oldSource.documentationCommit || ![source.commit,source.installerCommit].every(s=>/^[a-f0-9]{40}$/.test(s))) return false;
  for(const file of ['site/playground.json','preview-tool.json','.github/workflows/browser-validation.yml']) if(read(base,file)!==read(head,file)) return false;
  for(const file of paths) {
    for(const ref of [base,head]) {
      const entry=git(['ls-tree',ref,'--',file]);
      if(!entry.startsWith('100644 blob ') && !(file==='docs/RELEASE_PROMOTION.md' && ref===base && !entry)) return false;
    }
    if(['site/index.html','site/get-started/index.html'].includes(file)) {
      const normalised=read(base,file).replaceAll(before.version,after.version)
        .replaceAll(before.version.replace('0.1.0-',''),after.version.replace('0.1.0-',''))
        .replaceAll(oldSource.installerCommit,source.installerCommit);
      if(file==='site/get-started/index.html' ? normalised!==read(head,file) : !contentOnly(file,normalised,read(head,file))) return false;
    } else if(file==='site/roadmap/index.html' && !contentOnly(file,read(base,file),read(head,file))) return false;
    else if(file==='tests/website.browser.mjs') {
      const expected=read(base,file).replace("toContainText('Alpha.17: build useful programs.')","toContainText('Alpha.19: independent HTTP tools.')");
      if(read(head,file)!==expected) return false;
    }
  }
  return true;
}

function select(base,head,git=args=>execFileSync('git',args,{encoding:'utf8'})) {
  if (![base,head].every(x=>/^[a-f0-9]{40}$/.test(x||'')) || /^0+$/.test(base)) return 'full';
  try {
    const paths=git(['diff','--name-only','--no-renames','-z',base,head]).split('\0').filter(Boolean);
    if(!paths.length) return 'full';
    try { if(nativePromotion(paths,base,head,git)) return 'native'; } catch {}
    const articles=paths.every(p=>/^(content\/articles|drafts)\/[a-z0-9][a-z0-9-]*\.md$/.test(p));
    if(!articles && !paths.every(p=>roadmapPaths.has(p))) return 'full';
    for (const ref of [base,head]) for (const p of paths) {
      const entry=git(['ls-tree',ref,'--',p]);
      if (entry && !entry.startsWith('100644 blob ')) return 'full';
      if (!articles && ['site/','scripts/','tests/','.github/'].some(prefix=>p.startsWith(prefix)) && !entry.startsWith('100644 blob ')) return 'full';
    }
    if(articles) return 'articles';
    for(const file of paths) {
      if(file==='site/index.html' || file==='site/roadmap/index.html') {
        if(!contentOnly(file,git(['show',`${base}:${file}`]),git(['show',`${head}:${file}`]))) return 'full';
      } else if(file==='tests/website.browser.mjs') {
        if(!editorialExpectationOnly(git(['show',`${base}:${file}`]),git(['show',`${head}:${file}`]))) return 'full';
      }
    }
    return 'roadmap';
  } catch { return 'full'; }
}
module.exports={select,contentOnly,staticFragment,editorialExpectationOnly};
if(require.main===module) console.log(select(process.env.SCOPE_BASE,process.env.SCOPE_HEAD));
