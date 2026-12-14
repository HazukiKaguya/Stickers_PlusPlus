// jsdom 不下载图片，也没有 IntersectionObserver。通过手动派发事件验证后备加载队列。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');

const tick = () => new Promise(setImmediate);
const custom = 'https://images.example/test.png?w=90&h=60';

test('看板大图限制采样尺寸，密集镂空限制路径长度', () => {
    const source = readFileSync(join(__dirname, '..', 'src', 'mascot.js'), 'utf8');
    const sizes = [];
    const context = {
        drawImage(image, x, y, w, h) { sizes.push([w, h]); },
        getImageData(x, y, w, h) {
            const data = new Uint8ClampedArray(w * h * 4);
            for (let i = 3; i < data.length; i += 8) data[i] = 255;
            return { data };
        }
    };
    const shape = new Script(source + '\nmascotShape').runInNewContext({
        document: { createElement: () => ({ getContext: () => context }) }
    });
    const result = shape({ naturalWidth: 12000, naturalHeight: 12000 });
    assert.deepEqual(sizes, [[512, 512], [256, 256], [128, 128]]);
    assert.equal(result.viewBox, '0 0 128 128');
    assert.equal(result.path.match(/M/g).length, 8192);
});

test('空闲预取通过索引跳过 42 张已缓存贴纸，只请求缺少的 6 张', async () => {
    const source = readFileSync(join(__dirname, '..', 'src', 'sticker-images.js'), 'utf8');
    const urls = Array.from({ length: 48 }, (_, n) => 'https://sticker.inari.site/test/' + n + '.png');
    const cached = new Set(urls.slice(0, 42)), calls = [], timers = [];
    const images = new Script(source + '\nstickerImages').runInNewContext({
        customize: { cacheImages: true, preloadImages: true, lcimglists: [] },
        menus: { KfSmile: { addr: urls } },
        document: { hidden: false }, navigator: { onLine: true }, window: {},
        localStorage: { getItem() { return null; } },
        setTimeout: fn => timers.push(fn), clearTimeout() {},
        stickerCache: {
            available: true, has: url => cached.has(url),
            load: async url => { calls.push(url); return null; }
        }
    });
    for (let turn = 0; turn < 2; turn++) {
        images.schedule();
        while (timers.length) { timers.shift()(); await tick(); }
        assert.deepEqual(calls, urls.slice(42));
    }
});

function forum(t, script, setup) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM('<!doctype html><form><textarea name="message"></textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom;
    const doc = window.document;
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    jquery(window);
    window.alert = () => {};
    window.localStorage.StickerConf = JSON.stringify({
        version: '2.1.6', cacheImages: false, preloadImages: false, markdown: false,
        lcimglists: [0, 1, 2, 3], olimglists: []
    });
    window.localStorage.userimgst = JSON.stringify([custom]);
    if (setup) setup(window);
    doc.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        errors.push('点击贴纸时意外提交了表单');
    });
    if (!setup) assert.equal(typeof window.IntersectionObserver, 'undefined');
    script.runInContext(dom.getInternalVMContext());

    async function open(key) {
        doc.querySelector('a.stickerpp-sub-menu[data-key="' + key + '"]').click();
        await tick();
        const panel = doc.querySelector('.stickerpp-smile-panel[data-key="' + key + '"]');
        assert.ok(panel, key + ' 面板未创建');
        assert.notEqual(window.getComputedStyle(panel).display, 'none');
        return panel;
    }
    async function finish(img, type = 'load') {
        const size = type === 'load' ? 60 : 0;
        for (const name of ['naturalWidth', 'naturalHeight']) {
            Object.defineProperty(img, name, { configurable: true, value: size });
        }
        img.dispatchEvent(new window.Event(type));
        await tick();
    }
    return { doc, window, open, finish, area: doc.querySelector('textarea[name="message"]') };
}

function started(panel) {
    return Array.from(panel.querySelectorAll('img.stickerpp-smile[src]'));
}

for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', filename), 'utf8'), { filename });

    test(filename + ' 可见行优先于预读行，已完成节点和被替换的面板停止观察', async t => {
        const observers = [];
        const { open, finish, window, doc } = forum(t, script, w => {
            w.IntersectionObserver = class {
                constructor(notify) { this.notify = notify; this.items = new Set(); observers.push(this); }
                observe(tile) { this.items.add(tile); }
                unobserve(tile) { this.items.delete(tile); }
                disconnect() { this.items.clear(); }
            };
        });
        const s1 = await open('_S1');
        const entries = Array.from(s1.children).slice(0, 10).map((target, i) => ({
            target, isIntersecting: true,
            boundingClientRect: i === 0 ? { top: 0, bottom: 60 } : { top: 60, bottom: 120 },
            rootBounds: { top: 0, bottom: 274 }
        }));
        observers[0].notify(entries);
        assert.equal(s1.children[0].dataset.state, 'queued');
        assert.equal(s1.children[1].dataset.state, 'loading');
        await finish(s1.children[1].querySelector('img'));
        assert.equal(observers[0].items.has(s1.children[1]), false);
        const personal = await open('Userimg');
        assert.equal(observers[0].items.size, 0);
        observers[0].notify(entries);
        assert.equal(started(s1).length, 1);
        assert.equal(observers[1].items.size, 1);
        window.localStorage.userimgst = '[]';
        window.dispatchEvent(new window.StorageEvent('storage', { key: 'userimgst', storageArea: window.localStorage }));
        assert.equal(observers[1].items.size, 0);
        assert.equal(doc.contains(personal), false);
    });

    test(filename + ' 隐藏的看板娘不拦截点击，保留论坛的加载与缩放事件', t => {
        const handler = () => {};
        const { doc } = forum(t, script, w => {
            w.onload = w.onresize = handler;
            w.localStorage.StickerConf = JSON.stringify({ kbopacity: '0', preloadImages: false });
        });
        const box = doc.querySelector('#stickerppkanban');
        assert.equal(box.hidden, true);
        assert.equal(doc.defaultView.onload, handler);
        assert.equal(doc.defaultView.onresize, handler);
        doc.querySelector('.stickerpp-res-kbopacity').click();
        assert.equal(box.hidden, false);
        assert.equal(box.style.pointerEvents, 'none');
        assert.equal(box.querySelector('img').style.pointerEvents, 'none');
        assert.equal(box.querySelector('path').hasAttribute('d'), false);
        assert.equal(box.querySelector('button'), null);
        doc.querySelector('.stickerpp-res-hidekanban').click();
        assert.equal(box.hidden, true);
    });

    test(filename + ' 看板的全透明、半透明和镂空像素区分处理，缩放不重复读取像素', async t => {
        let reads = 0;
        const { doc, window, finish } = forum(t, script, w => {
            w.HTMLCanvasElement.prototype.getContext = () => ({
                drawImage() {},
                getImageData(x, y, width, height) {
                    reads++;
                    const data = new Uint8ClampedArray(width * height * 4);
                    // 第二张全透明。第一张仅第 0 行有像素，alpha = 1 也能操作。
                    if (reads === 1) [0, 1, 255, 0, 128, 0].forEach((a, i) => { data[4 * i + 3] = a; });
                    return { data };
                }
            });
        });
        const box = doc.querySelector('#stickerppkanban');
        const path = box.querySelector('path');
        await finish(box.querySelector('img'));
        assert.equal(path.getAttribute('d'), 'M1 0H3v1H1ZM4 0H5v1H4Z');
        window.$('#kanbansize0').val('125').trigger('blur');
        window.$('#kbopacity0').val('25').trigger('blur');
        assert.equal(box.style.width, '160px');
        assert.equal(reads, 1);
        window.$('#kanbanimg0').val('/transparent.png').trigger('blur');
        assert.equal(path.hasAttribute('d'), false);
        const image = box.querySelector('img');
        assert.equal(image.crossOrigin, null);
        await finish(image);
        assert.equal(path.getAttribute('d'), '');
        assert.equal(box.querySelector('button'), null);
        assert.equal(reads, 2);
    });

    test(filename + ' 连续换图、加载失败或隐藏后，旧请求都不能恢复点击区域', async t => {
        const { doc, window, finish } = forum(t, script);
        const box = doc.querySelector('#stickerppkanban');
        const old = box.querySelector('img');
        assert.equal(old.crossOrigin, 'anonymous');
        window.$('#kanbanimg0').val('https://images.example/new.png').trigger('blur');
        const next = box.querySelector('img');
        await finish(old, 'error');
        await finish(old);
        assert.equal(box.querySelector('img'), next);
        await finish(next, 'error');
        const retry = box.querySelector('img');
        assert.notEqual(retry, next);
        assert.equal(retry.crossOrigin, null);
        assert.equal(retry.src, next.src);
        await finish(retry, 'error');
        assert.equal(box.querySelector('img'), retry);
        assert.equal(box.querySelector('button, path[d]'), null);
        doc.querySelector('.stickerpp-res-hidekanban').click();
        await finish(retry);
        assert.equal(box.querySelector('button, path[d]'), null);
        assert.equal(box.hidden, true);
    });

    test(filename + ' 无法读取像素时只显示操作按钮，更换图片后撤回按钮', async t => {
        const { doc, window, finish } = forum(t, script, w => {
            w.HTMLCanvasElement.prototype.getContext = () => ({
                drawImage() {},
                getImageData() { throw new w.DOMException('Canvas blocked', 'SecurityError'); }
            });
        });
        const box = doc.querySelector('#stickerppkanban');
        await finish(box.querySelector('img'));
        assert.equal(box.querySelector(':scope > svg path[d]'), null);
        const button = box.querySelector('button');
        assert.equal(button.type, 'button');
        window.$('.stickerpp-language').val('ja').trigger('change');
        assert.match(button.getAttribute('aria-label'), /ドラッグ/);
        window.$('#kanbanimg0').val('/another.png').trigger('blur');
        assert.equal(box.querySelector('button'), null);
    });

    test(filename + ' 慢请求切组时释放所有名额，迟到的失败不会再触发旧面板回退', async t => {
        const signals = [];
        const { open } = forum(t, script, w => {
            w.localStorage.StickerConf = JSON.stringify({ cacheImages: true, preloadImages: false });
            w.GM_listValues = () => [];
            w.GM_getValue = (_, fallback) => fallback;
            w.GM_setValue = w.GM_deleteValue = () => {};
            w.fetch = (url, { signal }) => new Promise((_, reject) => {
                signals.push({ url, signal });
                signal.addEventListener('abort', () => reject(Error('canceled')), { once: true });
            });
        });
        const old = await open('_S1');
        assert.equal(signals.length, 6);
        const current = await open('_Acfun');
        assert.ok(signals.slice(0, 6).every(job => job.signal.aborted));
        assert.equal(signals.length, 12);
        assert.ok(signals.slice(6).every(job => !job.signal.aborted && job.url.includes('/acfun/')));
        assert.equal(current.querySelectorAll('[data-state="loading"]').length, 6);
        assert.equal(old.querySelectorAll('[data-state="loading"],[data-state="queued"],img[src]').length, 0);
        await open('Shortcut');
        assert.ok(signals.every(job => job.signal.aborted));
    });

    test(filename + ' 缓存解码失败仅回退一次，翻译重试提示，不插入缓存数据', async t => {
        const cache = new Map();
        const encoded = 'data:image/png;base64,aGVsbG8=';
        const url = 'https://sticker.inari.site/s1/1.gif';
        const key = 'StickersPP:images:v1:data:' + (Date.now() + 60000) + ':' + encoded.length + ':' + url;
        cache.set(key, encoded);
        const { open, finish, area, window } = forum(t, script, w => {
            w.localStorage.StickerConf = JSON.stringify({ language: 'en', cacheImages: true, preloadImages: false });
            w.GM_listValues = () => [...cache.keys()];
            w.GM_getValue = (key, fallback) => cache.get(key) ?? fallback;
            w.GM_deleteValue = key => cache.delete(key);
            w.GM_setValue = (key, value) => cache.set(key, value);
            w.fetch = async () => { throw Error('offline'); };
        });
        const panel = await open('_S1');
        const tile = panel.querySelector('.stickerpp-tile'), img = tile.querySelector('img');
        assert.equal(img.src, encoded);
        await finish(img, 'error');
        assert.equal(cache.has(key), false);
        assert.equal(img.src, url);
        assert.equal(tile.dataset.state, 'loading');
        await finish(img, 'error');
        assert.equal(tile.dataset.state, 'error');
        assert.match(tile.title, /retry/i);
        const selector = window.document.querySelector('.stickerpp-language');
        selector.value = 'zh-CN';
        selector.dispatchEvent(new window.Event('change', { bubbles: true }));
        assert.match(tile.title, /重试/);
        tile.click();
        assert.equal(area.value, '');
        // 另外六个名额都被占用。释放一个后优先处理用户重试。
        assert.equal(tile.dataset.state, 'queued');
        await finish(panel.querySelector('[data-state="loading"] img'));
        assert.equal(tile.dataset.state, 'loading');
        await finish(img);
        tile.click();
        assert.equal(area.value, '[img]' + url + '[/img]');
    });

    test(filename + ' 无可见性观察器时首批最多六张，完成一张才启动下一张', async t => {
        const { open, finish, area, window } = forum(t, script);
        const panel = await open('_S1');
        const tiles = panel.querySelectorAll('.stickerpp-tile');
        assert.equal(tiles.length, 248);
        const first = started(panel);
        assert.ok(first.length > 0 && first.length <= 6, '首批图片数 ' + first.length);
        for (const img of first) assert.equal(img.closest('.stickerpp-tile').dataset.state, 'loading');
        const inFlight = first[0].closest('.stickerpp-tile');
        const style = window.getComputedStyle(inFlight);
        assert.equal(style.width, '60px');
        assert.equal(style.height, '60px');
        const waiting = panel.querySelector('.stickerpp-tile[data-state="queued"]');
        assert.ok(waiting);
        inFlight.click();
        waiting.click();
        await tick();
        assert.equal(area.value, '');
        assert.equal(started(panel).length, first.length);
        await finish(first[0]);
        assert.equal(inFlight.dataset.state, 'ready');
        assert.equal(started(panel).length, first.length + 1);
        assert.equal(panel.querySelectorAll('.stickerpp-tile[data-state="loading"]').length, first.length);
    });

    test(filename + ' 失败后点击只重试，加载成功后点击才插入原始网址', async t => {
        const { open, finish, area } = forum(t, script);
        const panel = await open('Userimg');
        const tile = panel.querySelector('.stickerpp-tile');
        const image = () => tile.querySelector('img.stickerpp-smile');
        const original = custom + '#num=1';
        assert.equal(image().getAttribute('src'), original);
        await finish(image(), 'error');
        assert.equal(tile.dataset.state, 'error');
        tile.click();
        await tick();
        assert.equal(area.value, '');
        assert.equal(tile.dataset.state, 'loading');
        assert.equal(image().getAttribute('src'), original);
        await finish(image());
        assert.equal(tile.dataset.state, 'ready');
        tile.click();
        assert.equal(area.value, '[img]' + original + '[/img]');
    });

    test(filename + ' 切组后旧请求完成不会让隐藏面板继续取图', async t => {
        const { open, finish, area } = forum(t, script);
        const old = await open('_S1');
        const saved = new Set(started(old));
        assert.ok(saved.size > 0 && saved.size <= 6);
        const current = await open('_Acfun');
        for (const img of saved) await finish(img);
        assert.equal(started(old).filter(img => !saved.has(img)).length, 0);
        const active = started(current);
        assert.ok(active.length > 0 && active.length <= 6);
        await finish(active[0]);
        assert.equal(started(old).filter(img => !saved.has(img)).length, 0);
        const tile = active[0].closest('.stickerpp-tile');
        tile.click();
        assert.equal(area.value, '[img]' + active[0].dataset.src + '[/img]');
    });

    test(filename + ' 最多保留三个图片分组，文本快捷键和重新打开分组仍可用', async t => {
        const { doc, open, area } = forum(t, script);
        const imagePanels = () => Array.from(doc.querySelectorAll('.stickerpp-smile-panel'))
            .filter(panel => panel.querySelector('.stickerpp-tile'));
        for (const key of ['_S1', '_Acfun', '_Akarin', '_xiaoB', 'Userimg']) {
            const current = await open(key);
            const panels = imagePanels();
            assert.ok(panels.includes(current));
            assert.ok(panels.length <= 3, '保留的图片组数 ' + panels.length);
        }
        const text = await open('Shortcut');
        assert.equal(text.querySelector('.stickerpp-tile'), null);
        area.value = '正文';
        area.setSelectionRange(0, 2);
        text.querySelector('a[data-code="[b][/b]"]').click();
        assert.equal(area.value, '[b]正文[/b]');
        const again = await open('_S1');
        assert.equal(again.querySelectorAll('img.stickerpp-smile').length, 248);
        assert.equal(doc.querySelectorAll('.stickerpp-smile-panel[data-key="_S1"]').length, 1);
        assert.ok(imagePanels().length <= 3);
    });
}
