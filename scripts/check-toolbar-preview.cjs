'use strict';
// node scripts/check-toolbar-preview.cjs <离线预览.html>
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { dirname, join } = require('node:path');
const preview = process.argv[2];
async function verify(browser, width, height, dark) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block',
        offline: true, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror', error => { console.error(error); errors.push(error.message); });
        page.on('console', msg => { if (msg.type() === 'error') { console.error(msg.text().slice(0, 150)); errors.push(msg.text()); } });
        page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
        page.on('dialog', dialog => { errors.push(dialog.message()); return dialog.dismiss(); });
        await page.addInitScript(() => {
            window.copied = '';
            Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
        });
        const el = selector => page.locator(selector);
        const first = selector => el('.demo-reply').first().locator(selector);
        const second = selector => el('#demo-second').locator(selector);
        const click = selector => el(selector).click();
        const escape = () => page.keyboard.press('Escape');
        await page.goto(pathToFileURL(preview).href);
        await first('.stickerpp-tile[data-state=ready]').nth(15).waitFor();
        assert.equal(await el('.stickerpp-menu').count(), 1);
        await page.screenshot({ path: join(dirname(preview), 'demo-' + width + '.png') });
        assert.equal(await el('#demo-site').inputValue(), 'forum.example');
        await click('#demo-appearance');
        assert.ok(await el('#spp-pref-appearance').isVisible());
        await click('input[name=spp-mode][value=light]');
        await click('input[name=spp-accent][value="#33489B"]');
        await click('dialog[data-kind=settings] [data-action=accept]');
        const look = () => first('.stickerpp-container').evaluate(n => [n.dataset.sppTheme,n.style.getPropertyValue('--spp-main')]);
        assert.deepEqual(await look(), ['light','#33489B']);
        await el('#demo-site').selectOption('club.example');
        assert.deepEqual(await look(), ['dark','#008174']);
        await click('#demo-appearance');
        assert.match(await el('.spp-scope-help').textContent(),/club\.example/);
        await click('.spp-theme-reset');
        await escape();
        assert.deepEqual(await look(), [dark?'dark':'light','#6745D7']);
        await el('#demo-site').selectOption('forum.example');
        assert.deepEqual(await look(), ['light','#33489B']);
        assert.match(await el('#demo-color').textContent(),/#33489B/);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await first('.stickerpp-tile').first().click();
        const original = await first('[name=message]').inputValue();
        assert.match(original, /\[img\]https:\/\/images\.example\/1\.png#num=1\[\/img\]/);
        await first('.realeditclick').click();
        await first('.StickerPPHtmlEditer img').waitFor();
        await first('.demo-output').click();
        assert.equal(await first('.demo-source').textContent(), original);
        await first('.spp-plain').click();
        await click('#demo-other');
        await second('.stickerpp-menu').waitFor();
        await second('[name=message]').fill('**Hello**');
        await second('.stickerpp-md-mode').click();
        await second('.demo-output').click();
        assert.equal(await second('.demo-source').textContent(), '[b]Hello[/b]');
        assert.equal(await first('[name=message]').inputValue(), original);
        await click('#demo-other');
        await el('#demo-language').selectOption('ja');
        await first('.stickerpp-user-cfg').click();
        await el('.stickerpp-language').selectOption('en');
        assert.equal(await el('#demo-language').inputValue(), 'en');
        await click('#spp-tab-packs');
        await click('.spp-open-shop');
        await el('.sticker-item').first().click();
        await click('dialog[data-kind=detail] [data-action=accept]');
        await escape();
        assert.equal(await el('#olimglists0').inputValue(), '25,1');
        await escape();
        await first('.stickerpp-user-t').click();
        assert.ok(await el('.notice-text').last().isVisible());
        await click('#demo-error');
        await click('.error-actions .copy-log');
        const report = await page.evaluate(() => JSON.parse(window.copied));
        assert.equal(report.httpStatus, 429);
        assert.equal(report.environment.adapter, 'preview');
        await click('.error-actions .retry');
        await el('.sticker-item').first().waitFor();
        await escape();
        assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
        await page.reload();
        await first('.stickerpp-tile[data-state=ready]').first().waitFor();
        assert.equal(await el('#demo-language').inputValue(), 'zh-CN');
        assert.equal(await el('#olimglists0').inputValue(), '25');
        assert.doesNotMatch(await first('[name=message]').inputValue(), /\[img\]/);
        assert.deepEqual(errors, []);
        console.log('PASS offline demo', width, height, 'two replies, settings, shop, diagnostic copy, reset, no network requests');
    } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
    try {
        await verify(browser, 1360, 820, false);
        await verify(browser, 390, 844, true);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
