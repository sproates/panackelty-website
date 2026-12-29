import {test, expect} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const siteRoot=process.env.PLAYGROUND_SITE_DIR;
if(!siteRoot) throw new Error('PLAYGROUND_SITE_DIR must point at the assembled website');
const nativeVersion=fs.readFileSync(path.join(siteRoot,'native-release.txt'),'utf8').trim();
const routes=['/','/capabilities/','/get-started/','/examples/','/explain/','/under-the-hood/','/roadmap/','/releases/','/previous-releases/','/api/','/reference/http-client/','/reference/http-server/','/playbook/http-server/',"/reference/html/","/reference/crawl/","/reference/crawl-policies/","/reference/crawl-report/","/reference/crawl-frontier/","/reference/http-url/","/playbook/html/","/playbook/crawl/","/reference/json/","/playbook/language-ergonomics/","/playbook/concurrency/","/playbook/projects/","/playbook/applications/","/playbook/share-a-tool/","/playbook/toolchain/","/playbook/developer-tools/"];
test('editorial pages have consistent clean navigation at desktop and phone widths',async({page})=>{
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:844});
    for(const route of routes){
      await page.goto(route);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('header [aria-current="page"], footer [aria-current="page"]')).toHaveCount(1);
      const releaseNavigation = page.getByRole('navigation',{name:'Release reference and guides'});
      if (await releaseNavigation.count()) {
        await expect(releaseNavigation.locator('[aria-current="page"]')).toHaveCount(1);
        await expect(releaseNavigation.locator('[aria-current="page"]')).toHaveAttribute('href','../../'+route.slice(1));
      }
      await expect(page.getByRole('link',{name:'Try it online',exact:true})).toBeVisible();
      const dimensions=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,offenders:[...document.body.querySelectorAll('*')].map(element=>{const rect=element.getBoundingClientRect();return {tag:element.tagName,className:typeof element.className==='string'?element.className:'',text:element.innerText?.slice(0,60),left:Math.round(rect.left),right:Math.round(rect.right)}}).filter(element=>element.right>innerWidth+1).sort((a,b)=>b.right-a.right).slice(0,8)}));
      expect(dimensions.page,`${route} overflows at ${dimensions.viewport}px: ${JSON.stringify(dimensions.offenders)}`).toBeLessThanOrEqual(dimensions.viewport);
      if(route==='/reference/http-server/') await expect(page.locator('.capabilities-toc')).toHaveCSS('position','static');
      await expect(page.getByRole('navigation',{name:'Primary navigation'})).toBeVisible();
      await expect(page.getByRole('button',{name:'Menu',exact:true})).toHaveCount(0);
      await expect(page.locator('.closing .closing-links')).toHaveCount(1);
      if (width >= 901) {
        const footer = await page.locator('footer').boundingBox();
        const footerLinks = await page.getByRole('navigation', {name:'Further reading'}).boundingBox();
        expect(footerLinks.x).toBeGreaterThanOrEqual(footer.x - 1);
        expect(footerLinks.x).toBeLessThanOrEqual(footer.x + 1);
        expect(footerLinks.width).toBeGreaterThan(footer.width * .8);
      }
      const links=await page.locator('a[href]').evaluateAll(anchors=>anchors.map(a=>a.getAttribute('href')));
      for(const href of links) if(!/^https?:/.test(href)) expect(href).not.toMatch(/\.html(?:[?#]|$)/);
    }
  }
});
test('release availability and copy controls remain explicit',async({page,context,browserName})=>{
  await page.goto('/roadmap/');
  await expect(page.locator('#available-now')).toContainText('Alpha.20: clearer errors and editor support.');
  await expect(page.locator('#alpha-17')).toHaveCount(1);
  await expect(page.locator('#future-alpha-releases')).toContainText('Future alpha releases.');
  await expect(page.locator('#future-alpha-releases')).toContainText('not released');
  await expect(page.locator('#first-non-alpha')).toContainText('not released');
  await page.getByRole('link', {name:'Explore previous releases →'}).click();
  await expect(page.locator('#alpha-15')).toContainText('Previously released');
  await expect(page.locator('#alpha-13')).toContainText('HTTP client and server');
  await expect(page.locator('#alpha-12')).toBeVisible();
  await expect(page.locator('#alpha-12')).toContainText('Executable namespaces');
  await expect(page.locator('#alpha-12 a[href$="/releases/tag/v0.1.0-alpha.12"]')).toHaveCount(1);
  await page.goto('/get-started/');
  const command=page.locator('#optional-install-command');
  await expect(command).toContainText(`--version ${nativeVersion}`);
  if(browserName==='chromium'){
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.getByRole('button',{name:'Copy installer command',exact:true}).click();
    await expect(page.locator('#optional-install-command-copy-status')).toHaveText('Copied to clipboard.');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await command.textContent());
  } else {
    await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('denied');}},configurable:true});});
    await page.getByRole('button',{name:'Copy installer command',exact:true}).click();
    await expect(page.locator('#optional-install-command-copy-status')).toContainText('Select and copy this text manually');
  }
});

test('manual installation is an optional alternative and explanations are discoverable',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/get-started/');
  await expect(page.locator('#optional-install-command')).toBeVisible();
  await expect(page.locator('#quick-run-commands')).toBeVisible();
  await expect(page.locator('#install-linux-commands')).not.toBeVisible();
  await page.locator('#manual-installation > summary').click();
  await expect(page.locator('#install-linux-commands')).toBeVisible();
  await page.locator('#manual-installation > summary').click();
  await expect(page.locator('#install-linux-commands')).not.toBeVisible();
  await page.getByRole('link',{name:'Compiler explanations',exact:true}).click();
  await expect(page).toHaveURL(/\/explain\/$/);
  await expect(page.locator('#explain-command')).toContainText('--function remaining');
  await expect(page.getByRole('heading', {name:'2. Follow a decision to its evidence.'})).toBeVisible();
  await expect(page.locator('#explain-proof-output')).toBeHidden();
  await page.getByText('Show the subtraction report excerpt', {exact:true}).click();
  await expect(page.locator('#explain-proof-output')).toBeVisible();
  await expect(page.locator('#explain-proof-output')).toContainText('subtraction: proved');
  await expect(page.locator('#explain-effect-output')).toContainText('effect boundary: rejected');
});

test('homepage latest article opens the matching published page', async ({page}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({width, height:844});
    await page.goto('/');
    const strip = page.locator('.home-latest-article');
    await expect(strip).toContainText('Latest article');
    const title = await strip.locator('h2 a').innerText();
    const date = await strip.locator('time').getAttribute('datetime');
    await strip.locator('h2 a').click();
    await expect(page.locator('h1')).toHaveText(title.replace(/\s*→$/, '').trim());
    await expect(page.locator('.article-byline time')).toHaveAttribute('datetime', new RegExp('^' + date));
    await expect(page.locator('.preview-notice')).toHaveCount(0);
  }
});

test('article code copies complete text and keeps controls visible on phones', async ({page, context, browserName}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto('/articles/making-shared-state-explicit/');
  const buttons = page.locator('[data-copy-target]');
  expect(await buttons.count()).toBeGreaterThan(0);
  const button = buttons.first();
  const id = await button.getAttribute('data-copy-target');
  const code = page.locator(`#${id}`);
  const status = page.locator(`#${id}-copy-status`);
  await code.evaluate(el => { el.parentElement.scrollLeft = el.parentElement.scrollWidth; });
  await button.scrollIntoViewIfNeeded();
  const bounds = await button.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await button.click();
    await expect(status).toHaveText('Copied to clipboard.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.textContent());
  }
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:{writeText:async () => {throw new Error('denied');}}, configurable:true}));
  await button.click();
  await expect(status).toContainText('Select and copy this text manually');
  await expect(button).toBeEnabled();
});
