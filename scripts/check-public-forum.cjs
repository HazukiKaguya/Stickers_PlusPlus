'use strict';
// 可选实站回归。手动运行 node scripts/check-public-forum.cjs [截图目录]。
// 仅加载公开的手机版公告帖和站内样式、脚本。新建无账号浏览器，断网后才操作原站的控件。
// 原站要求登录、验证或变更了表单时直接报告失败，不自行创建或启用回复框。
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { graphic } = require('./fixtures/shop.cjs');
const output = process.argv[2];
const thread = new URL('https://www.south-plus.net/simple/index.php?t277789.html');
const read = name => readFileSync(join(__dirname, '..', name), 'utf8');
const formSelector = 'form[name="FORM"]';
const bodySelector = formSelector + ' textarea[name="atc_content"]';

// 用独立的 JS 环境运行打包脚本，保留论坛自身的 jQuery、事件及表单。
async function install(page, file) {
    const cdp = await page.context().newCDPSession(page);
    const { frameTree } = await cdp.send('Page.getFrameTree');
    const { executionContextId } = await cdp.send('Page.createIsolatedWorld', {
        frameId: frameTree.frame.id, worldName: 'StickersPlusPlus-qa'
    });
    const run = async expression => {
        const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
            expression, contextId: executionContextId, returnByValue: true, awaitPromise: true
        });
        if (exceptionDetails) throw Error('脚本加载失败 ' + exceptionDetails.text);
        return result.value;
    };
    await run('localStorage.StickerConf=JSON.stringify({language:"zh-CN",cacheImages:false,preloadImages:false,' +
        'kanbanimg:"https://images.example/1.png"});' +
        'localStorage.userimgst=JSON.stringify(Array.from({length:16},(_,i)=>"https://images.example/"+(i+1)+".png"));void 0');
    await run(read('node_modules/jquery/dist/jquery.min.js') + '\n;void 0');
    await run(read(file) + '\n;void 0');
    return run;
}

async function check(browser, file) {
    const context = await browser.newContext({
        ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1,
        locale: 'zh-CN', colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: false
    });
    const page = await context.newPage();
    page.setDefaultTimeout(4800);
    const result = { file, status: 0, css: 0, modes: [], widths: [], baselineErrors: [], errors: [] };
    let offline = false;
    const issues = () => offline ? result.errors : result.baselineErrors;
    page.on('pageerror', error => issues().push(error.name));
    page.on('console', msg => {
        if (msg.type() === 'error' && msg.text().includes('not focusable')) issues().push('hidden invalid input');
    });
    page.on('dialog', d => { issues().push('native dialog'); return d.dismiss(); });
    await context.route('**/*', route => {
        const req = route.request(), url = new URL(req.url());
        if (offline && url.hostname === 'images.example' && req.resourceType() === 'image') {
            const index = Number(url.pathname.match(/\d+/)?.[0]) || 1;
            return route.fulfill({ contentType: 'image/svg+xml', body: graphic(index), headers: { 'access-control-allow-origin': '*' } });
        }
        if (offline || url.origin !== thread.origin || req.method() !== 'GET') return route.abort();
        if (req.resourceType() === 'document') {
            return req.frame() === page.mainFrame() && url.href === thread.href ? route.continue() : route.abort();
        }
        if (['script','stylesheet','font'].includes(req.resourceType())) return route.continue();
        return route.abort();
    });
    const loc = selector => page.locator(selector);
    const form = loc(formSelector), raw = loc(bodySelector);
    const title = form.locator('input[name="atc_title"]');
    const reply = page.locator('button[onclick^="postreply"]').first();
    const tap = selector => form.locator(selector).tap();
    async function paint() {
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    }
    async function shot(name, part = form) {
        if (output && file === 'Stickerspp.user.js') {
            await paint();
            await part.screenshot({ path: join(output, 'forum-' + name + '.png'), animations: 'disabled' });
        }
    }
    const fieldNames = () => form.evaluate(f => Array.from(new FormData(f).keys()).sort());
    const focused = async target => {
        await target.evaluate(t => new Promise(done => requestAnimationFrame(done)));
        assert.ok(await target.evaluate(t => {
            const b = t.getBoundingClientRect();
            return document.activeElement === t && b.width > 0 && b.top >= 0 && b.bottom <= innerHeight + 1;
        }), '当前可见编辑区应获得焦点并滚入视口');
    };
    try {
        const response = await page.goto(thread.href, { waitUntil: 'load', timeout: 25000 });
        result.status = response.status();
        assert.ok(response.ok());
        assert.equal(page.url(), thread.href);
        await raw.waitFor({ state: 'visible' });
        assert.ok(await raw.isEditable());
        assert.ok(await reply.count());
        result.css = await page.evaluate(() => [...document.styleSheets].filter(sheet => sheet.href?.includes('bootstrap')).length);
        assert.ok(result.css, '未加载实际论坛样式');
        await context.setOffline(true);
        offline = true;
        await page.evaluate(() => {
            window.testSubmits = 0;
            document.addEventListener('submit', event => {
                window.testSubmits++;
                event.preventDefault();
                event.stopImmediatePropagation();
            }, true);
        });
        assert.ok(await page.evaluate(() => !navigator.onLine));
        const names = await fieldNames();
        const originalTitle = await title.inputValue();
        const forumVersion = await page.evaluate(() => window.jQuery?.fn?.jquery);
        assert.equal(await raw.inputValue(), '');
        await shot('native');
        await reply.tap();
        await focused(raw);
        assert.notEqual(await title.inputValue(), originalTitle);
        const run = await install(page, file);
        await form.locator('.stickerpp-menu').waitFor();
        assert.equal(await page.evaluate(() => window.jQuery?.fn?.jquery), forumVersion);
        assert.equal(await run('editors.length'), 1);
        for (const [mode, toggle, target] of [
            ['plain','.spp-plain',raw],
            ['markdown','.stickerpp-md-mode',form.locator('.stickerpp-md-source')],
            ['visual','.realeditclick',form.locator('.StickerPPHtmlEditer')]
        ]) {
            await tap(toggle);
            await title.fill(originalTitle);
            await target.fill('');
            if (await raw.evaluate(t => t.required)) {
                await target.blur();
                assert.equal(await form.evaluate(f => f.reportValidity()), false);
                await focused(target);
            }
            await target.fill('临时草稿');
            await reply.tap();
            await focused(target);
            assert.notEqual(await title.inputValue(), originalTitle);
            assert.equal(await raw.inputValue(), '临时草稿');
            assert.deepEqual(await fieldNames(), names);
            result.modes.push(mode);
        }
        await tap('.spp-plain');
        if (await form.locator('.stickerpp-preview-toggle').isChecked()) await tap('.stickerpp-preview-toggle');
        await title.fill(originalTitle);
        await raw.fill('甲乙');
        await raw.evaluate(t => t.setSelectionRange(1,1));
        await tap('a[data-key="Userimg"]');
        const tile = form.locator('.stickerpp-tile[data-state="ready"]').first();
        await tile.tap();
        await tile.tap();
        const code = '[img]https://images.example/1.png#num=1[/img]';
        assert.equal(await raw.inputValue(), '甲' + code + code + '乙');
        assert.equal(await loc('.stickerpp-zoom-in').count(), 0);
        await raw.fill('今天也来分享一下我收藏的贴纸。');
        await shot('stickers');
        await tap('.stickerpp-user-g');
        await shot('groups');
        await tap('.spp-forward');
        await paint();
        const back = form.locator('.spp-back');
        assert.ok(await back.isEnabled());
        await back.evaluate(arrow => {
            const r = arrow.getBoundingClientRect(), m = document.querySelector('#stickerppkanban').getBoundingClientRect();
            window.scrollBy(0, r.top + r.height / 2 - m.top - m.height / 2);
        });
        await paint();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('#stickerppkanban')).visibility === 'hidden');
        result.covered = await back.evaluate(arrow => {
            const r = arrow.getBoundingClientRect();
            let covered = 0;
            for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) {
                const hit = document.elementFromPoint(r.x + (x + .5) * r.width / 6, r.y + (y + .5) * r.height / 6);
                if (!arrow.contains(hit)) covered++;
            }
            return covered;
        });
        assert.equal(result.covered, 0);
        await back.tap();
        await shot('no-overlap', form.locator('.stickerpp-menu'));
        await page.evaluate(() => window.scrollTo(0,0));
        await loc('#stickerppkanban').waitFor({ state: 'visible' });
        const search = form.locator('.spp-find input');
        await search.fill('ＢＢＣｏｄｅ');
        await search.press('Enter');
        assert.equal(await form.locator('a[data-key="Shortcut"]').getAttribute('aria-expanded'), 'true');
        await tap('.stickerpp-close-panel');
        await tap('.btn-info');
        assert.ok(await form.locator('#showface').isVisible());
        await tap('.btn-info');
        await tap('.stickerpp-user-cfg');
        await loc('#spp-tab-packs').tap();
        await loc('dialog[data-kind="settings"] [data-action=accept]').tap();
        assert.equal(await raw.inputValue(), '今天也来分享一下我收藏的贴纸。');
        await tap('.stickerpp-user-g');
        for (const width of [320,360,375,390,430,768]) {
            await page.setViewportSize({ width, height: width > 600 ? 1024 : 844 });
            await paint();
            const excess = await form.evaluate(f => {
                const selectors = '.stickerpp-menu,.spp-head,.spp-actions,.stickerpp-convert-controls,.spp-rail,.spp-drawer,.spp-tools,.spp-directory';
                return Math.max(document.documentElement.scrollWidth-innerWidth, ...Array.from(f.querySelectorAll(selectors), n => n.scrollWidth-n.clientWidth));
            });
            assert.ok(excess <= 2, width + 'px 横向溢出 ' + excess);
            result.widths.push(width);
        }
        assert.deepEqual(await fieldNames(),names);
        result.submits = await page.evaluate(() => window.testSubmits);
        assert.equal(result.submits,0);
        assert.deepEqual(result.errors,[]);
        return result;
    } finally { await context.close(); }
}

(async () => {
    if (output) mkdirSync(output, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
    const results = [];
    try {
        for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
            const result = await check(browser,file);
            results.push(result);
            console.log('PASS', JSON.stringify(result));
        }
        if (output) writeFileSync(join(output, 'forum-test.json'), JSON.stringify(results, null, 2));
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
