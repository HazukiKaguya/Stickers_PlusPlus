'use strict';
// 可选离线回归。安装 Chrome 并确保 Node 能找到 playwright 后运行 node scripts/check-multiple-editors.cjs。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');

async function check(browser, file) {
    const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [], alerts = [], pickers = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => { alerts.push(dialog.message()); return dialog.dismiss(); });
    page.on('filechooser', chooser => pickers.push(chooser));
    const forum = 'https://forum.example/';
    const html = `<!doctype html><meta charset="utf-8">
        <style>form{margin-left:160px;width:520px}#popup{position:fixed;right:20px;top:20px;background:white}</style>
        <form><section id="first"><textarea name="message"></textarea></section>
        <section id="second"><textarea name="note"></textarea></section></form>
        <aside><textarea disabled></textarea><textarea readonly></textarea></aside>`;
    let png, uploads = 0;
    await context.route('**/*', route => {
        const request = route.request(), url = request.url();
        if (url === forum) return route.fulfill({ contentType: 'text/html', body: html });
        if (url === forum + 'upload' && request.method() === 'POST') {
            const image = forum + 'uploaded-' + (++uploads) + '.png';
            return route.fulfill({ json: { status: true, data: { links: { url: image } } } });
        }
        if (url.startsWith(forum) && request.resourceType() === 'image') {
            return route.fulfill({ contentType: 'image/png', body: png });
        }
        return route.abort();
    });
    await page.goto(forum);
    png = Buffer.from(await page.evaluate(forum => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 32;
        canvas.getContext('2d').fillRect(0, 0, 32, 32);
        localStorage.StickerConf = JSON.stringify({
            language: 'zh-CN', kanbanimg: forum + 'mascot.png', imgapi: forum,
            cacheImages: false, preloadImages: false, lcimglists: [1], olimglists: []
        });
        localStorage.userimgst = JSON.stringify([forum + 'sticker.png']);
        return canvas.toDataURL().split(',')[1];
    }, forum), 'base64');
    await page.addScriptTag({ path: require.resolve('jquery/dist/jquery.min.js') });
    await page.addScriptTag({ path: join(__dirname, '..', file) });
    const values = () => page.locator('textarea[name]').evaluateAll(areas => areas.map(area => area.value));
    const menus = count => page.waitForFunction(n => document.querySelectorAll('.stickerpp-menu').length === n, count);
    const sticker = '[img]' + forum + 'sticker.png#num=1[/img]';
    async function insert(id) {
        await page.locator(id + ' a[data-key="Userimg"]').click();
        await page.locator(id + ' .stickerpp-tile[data-state="ready"]').click();
    }
    async function mascot() {
        const rect = await page.locator('img.stickerppkanban').boundingBox();
        await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
    }
    async function upload(id) {
        const n = pickers.length + 1;
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), mascot()]);
        assert.ok(await chooser.element().evaluate((el, id) => !!el.closest(id), id));
        await chooser.setFiles({ name: 'local.png', mimeType: 'image/png', buffer: png });
        const result = '[img]' + forum + 'uploaded-' + n + '.png[/img]';
        await page.waitForFunction(([id, result]) => document.querySelector(id + ' textarea[name]').value.includes(result), [id, result]);
        assert.equal(pickers.length, n);
        assert.equal(uploads, n);
        return result;
    }

    await menus(2);
    assert.equal(await page.locator('aside .stickerpp-menu').count(), 0);
    await page.waitForFunction(() => {
        const box = document.querySelector('#stickerppkanban'), r = box.getBoundingClientRect();
        return box.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
    alerts.length = 0;
    await mascot();
    assert.equal(alerts.length, 0, '不应调用浏览器弹窗');
    assert.match(await page.locator('#stickerpp-ui .notice-text').textContent(), /先点一下/);
    assert.equal(pickers.length, 0);
    await insert('#first');
    assert.deepEqual(await values(), [sticker, '']);
    await insert('#second');
    const second = sticker + await upload('#second');
    assert.deepEqual(await values(), [sticker, second]);

    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
        '<form role="dialog" id="popup"><textarea name="message"></textarea></form>'));
    await menus(3);
    await insert('#popup');
    const popup = sticker + await upload('#popup');
    assert.deepEqual(await values(), [sticker, second, popup]);
    // 论坛弹窗可能取出并复用同一个节点。检查原位置的工具栏被清理，重新插入后只有一份。
    const detached = await page.locator('#popup textarea').evaluateHandle(el => { el.remove(); return el; });
    await menus(2);
    assert.equal(await page.locator('#popup .stickerpp-output').count(), 0);
    await page.locator('#popup').evaluate((form, area) => form.appendChild(area), detached);
    await menus(3);
    await page.locator('#popup .stickerpp-md-mode').check();
    await page.locator('#popup .stickerpp-md-source').fill('**弹窗**');
    assert.deepEqual(await values(), [sticker, second, '[b]弹窗[/b]']);
    assert.equal(await page.locator('.stickerpp-menu').count(), 3);
    await page.locator('#popup').evaluate(el => el.remove());
    await menus(2);
    await page.locator('#first textarea').press('End');
    const first = sticker + await upload('#first');
    assert.deepEqual(await values(), [first, second]);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(file, '通过多编辑框、动态弹窗、独立贴纸和看板上传测试');
}

(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
    try {
        for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) await check(browser, file);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
