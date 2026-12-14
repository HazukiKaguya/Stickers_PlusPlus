'use strict';
// 可选浏览器回归。安装 Chrome 并确保 Node 能找到 playwright 后运行 node scripts/check-mascot.cjs。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');

async function check(browser, file) {
    const context = await browser.newContext({
        offline: true, serviceWorkers: 'block', hasTouch: true, viewport: { width: 1000, height: 800 }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const forum = 'https://forum.example/', host = 'https://images.example/';
    const html = `<!doctype html><meta charset="utf-8">
        <button id="under" style="position:fixed;inset:0;width:100%;height:100%;z-index:87">论坛按钮</button>
        <form><textarea name="message"></textarea></form>`;
    const images = {};
    await context.route('**/*', route => {
        const url = route.request().url();
        if (url === forum) return route.fulfill({ contentType: 'text/html', body: html });
        if (!images[url]) return route.abort();
        // Playwright 在缺省情况下会自动补上请求的源，需要显式指定不匹配的源。
        const headers = { 'Access-Control-Allow-Origin': url.endsWith('blocked.png') ? 'https://other.example' : '*' };
        return route.fulfill({ contentType: 'image/png', headers,
            body: Buffer.from(images[url], 'base64') });
    });
    await page.goto(forum);
    Object.assign(images, await page.evaluate(host => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 96;
        const g = canvas.getContext('2d');
        const png = () => canvas.toDataURL().split(',')[1];
        // 外圈留白，内部镂空，左侧实色，右侧半透明。第二张图仅保留中心。
        g.fillRect(16, 16, 48, 64);
        g.fillStyle = 'rgba(0,0,255,0.5)';
        g.fillRect(64, 16, 48, 64);
        g.clearRect(48, 32, 32, 32);
        const ring = png();
        g.clearRect(0, 0, 128, 96);
        g.fillRect(48, 32, 32, 32);
        localStorage.StickerConf = JSON.stringify({
            kanbanimg: host + 'ring.png', kanbansize: '100', kbopacity: '100',
            cacheImages: false, preloadImages: false, lcimglists: [1], olimglists: []
        });
        window.counts = { clicks: 0, uploads: 0, saves: 0, drags: 0 };
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key === 'imgmovePc') counts.saves++;
            return set.call(this, key, value);
        };
        const under = document.querySelector('#under');
        under.onclick = e => { if (e.isTrusted) counts.clicks++; };
        under.onpointerdown = e => under.setPointerCapture(e.pointerId);
        under.onpointermove = e => { if (e.isTrusted && e.buttons) counts.drags++; };
        return { [host + 'ring.png']: ring, [host + 'center.png']: png(), [host + 'blocked.png']: ring };
    }, host));
    await page.addScriptTag({ path: require.resolve('jquery/dist/jquery.min.js') });
    await page.addScriptTag({ path: join(__dirname, '..', file) });
    await page.evaluate(() => document.querySelector('.stickerpp-user-p').addEventListener('click', e => {
        e.preventDefault();
        counts.uploads++;
    }));

    const img = page.locator('img.stickerppkanban');
    const counts = () => page.evaluate(() => window.counts);
    const change = (key, value) => page.locator('#' + key + '0').evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('blur'));
    }, value);
    async function points(width, center = false) {
        await page.waitForFunction(({ width, center }) => {
            const image = document.querySelector('img.stickerppkanban');
            const r = image.getBoundingClientRect();
            const hit = x => document.elementFromPoint(r.left + x * r.width, r.top + r.height / 2);
            return image.complete && image.naturalWidth && r.width === width &&
                hit(center ? 0.5 : 0.25)?.closest('#stickerppkanban');
        }, { width, center });
        const r = await img.boundingBox();
        assert.equal(r.height, width * 0.75);
        const coords = [1 / 16, 1 / 4, 1 / 2, 3 / 4].map(x => [r.x + x * r.width, r.y + r.height / 2]);
        const hits = await page.evaluate(coords => coords.map(([x, y]) => {
            const target = document.elementFromPoint(x, y);
            return target.closest('#stickerppkanban') ? 'mascot' : target.id;
        }), coords);
        assert.deepEqual(hits, center ? ['under', 'under', 'mascot', 'under'] : ['under', 'mascot', 'under', 'mascot']);
        return coords;
    }
    async function drag([x, y]) {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 80, y + 80, { steps: 8 });
        await page.mouse.up();
    }
    const [edge, solid, hole, translucent] = await points(128);
    await page.mouse.click(...edge);
    await page.touchscreen.tap(...hole);
    await page.mouse.click(...solid);
    await page.touchscreen.tap(...translucent);
    assert.deepEqual(await counts(), { clicks: 2, uploads: 2, saves: 0, drags: 0 });
    const initial = await img.boundingBox();
    await drag(hole);
    const afterHole = await counts();
    assert.ok(afterHole.drags > 0);
    assert.equal(afterHole.saves, 0);
    assert.deepEqual(await img.boundingBox(), initial);
    await drag(solid);
    assert.deepEqual(await counts(), { ...afterHole, uploads: 2, saves: 1 });
    assert.deepEqual(await img.boundingBox(), { ...initial, x: initial.x + 80, y: initial.y + 80 });

    // 手指从镂空处向上滑动应滚动论坛，从实色处滑动只移动看板。
    const touch = await context.newCDPSession(page);
    async function swipe([x, y]) {
        for (let step = 0; step <= 8; step++) {
            await touch.send('Input.dispatchTouchEvent', {
                type: step ? 'touchMove' : 'touchStart', touchPoints: [{ x, y: y - step * 10 }]
            });
        }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    const [, touchSolid, touchHole] = await points(128);
    await page.evaluate(() => { document.body.style.height = '2200px'; });
    await swipe(touchSolid);
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal((await counts()).saves, 2);
    assert.equal((await img.boundingBox()).y, initial.y);
    await swipe([touchHole[0], touchHole[1] - 80]);
    await page.waitForFunction(() => scrollY > 0);
    assert.equal((await counts()).saves, 2);
    assert.equal((await counts()).uploads, 2);
    await change('kanbansize', '50');
    await points(64);
    await change('kanbanimg', host + 'center.png');
    const [, , center] = await points(64, true);
    await page.mouse.click(...center);
    assert.equal((await counts()).uploads, 3);

    // 粘贴预览由真实 FileReader 产生，拦截上传并手动推进预览的 4 秒计时。
    await page.evaluate(bytes => {
        window.jQuery.ajax = () => window.jQuery.Deferred();
        const timer = window.setTimeout;
        window.setTimeout = (fn, ms, ...args) => {
            if (ms !== 4000) return timer(fn, ms, ...args);
            window.restoreMascot = fn;
        };
        const data = new DataTransfer();
        data.items.add(new File([new Uint8Array(bytes)], 'paste.png', { type: 'image/png' }));
        document.querySelector('textarea').dispatchEvent(new ClipboardEvent('paste', {
            bubbles: true, cancelable: true, clipboardData: data
        }));
    }, [...Buffer.from(images[host + 'ring.png'], 'base64')]);
    await points(64);
    await page.evaluate(() => window.restoreMascot());
    await points(64, true);

    // 图源不允许跨域读取时，保留显示和一个操作按钮，图片本身不挡点击。
    await change('kanbanimg', host + 'blocked.png');
    const handle = page.locator('#stickerppkanban button');
    await handle.waitFor({ state: 'visible' });
    assert.equal(await img.evaluate(el => el.naturalWidth), 128);
    assert.equal(await page.evaluate(p => document.elementFromPoint(...p).id, center), 'under');
    await handle.click();
    assert.equal((await counts()).uploads, 4);
    const button = await handle.boundingBox();
    await drag([button.x + button.width / 2, button.y + button.height / 2]);
    assert.equal((await counts()).saves, 3);
    assert.equal((await counts()).uploads, 4);
    await change('kanbanimg', host + 'center.png');
    const [, , last] = await points(64, true);
    assert.ok(await handle.isHidden());
    await change('kbopacity', '0');
    assert.ok(await img.isHidden());
    assert.equal(await page.evaluate(p => document.elementFromPoint(...p).id, last), 'under');
    assert.deepEqual(errors, []);
    await context.close();
    console.log(file, '通过鼠标、触摸、拖动、缩放、换图、粘贴、跨域回退和隐藏测试');
}

(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
    try {
        for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) await check(browser, file);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
