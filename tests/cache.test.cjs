// 每个上下文模拟一个论坛标签页，共用同一份 GM 存储。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getEventListeners } = require('node:events');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'src', 'sticker-cache.js'), 'utf8');
const cacheModule = new Script(source + '\nstickerCache', { filename: 'sticker-cache.js' });
const base = 'https://sticker.inari.site/test/';
const url = base + '1.png';
const response = (headers = {}, size = 3) => new Response(new Uint8Array(size), {
    headers: { 'Content-Type': 'image/png', ...headers }
});

class FileReader {
    async readAsDataURL(blob) {
        const data = Buffer.from(await blob.arrayBuffer()).toString('base64');
        this.result = 'data:' + blob.type + ';base64,' + data;
        this.onload();
    }
}

function fixture() {
    const store = new Map(), calls = [];
    let now = Date.now();
    const open = (overrides = {}) => cacheModule.runInNewContext({
        Date: { now: () => now }, URL, FileReader, AbortController, setTimeout, clearTimeout,
        GM_getValue: (key, fallback) => store.has(key) ? store.get(key) : fallback,
        GM_setValue: (key, value) => store.set(key, value),
        GM_deleteValue: key => store.delete(key),
        GM_listValues: () => [...store.keys()],
        fetch: async (url, options) => { calls.push({ url, options }); return response(); },
        ...overrides
    });
    return { store, calls, open, advance: ms => { now += ms; } };
}

test('同页并发仅下载一次，关闭再打开或切换论坛仍能复用', async () => {
    const { open, calls } = fixture();
    const page = open({ location: new URL('https://forum-a.example/') });
    const [first, second] = await Promise.all([page.load(url), page.load(url)]);
    assert.equal(first, 'data:image/png;base64,AAAA');
    assert.equal(second, first);
    const other = open({ location: new URL('https://forum-b.example/') });
    assert.equal(await other.load(url), first);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.mode, 'cors');
    assert.equal(calls[0].options.redirect, 'error');
    assert.equal(other.stats().count, 1);
    assert.equal(other.stats().bytes, first.length);
});

// 刻意模拟忽略取消信号的网络层，检查队列能立即释放，迟到的响应也不会写入。
function delayedFetch(open) {
    const requests = [];
    const page = open({ fetch: (_, { signal }) => {
        const { promise, resolve } = Promise.withResolvers();
        requests.push({ signal, resolve });
        return promise;
    } });
    return { page, requests };
}

test('同一图片取消一个面板的订阅不打断另一个面板，完成后解绑', async () => {
    const { page, requests } = delayedFetch(fixture().open);
    const a = new AbortController(), b = new AbortController();
    const first = page.load(url, a.signal), second = page.load(url, b.signal);
    a.abort();
    assert.equal(await first, null);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].signal.aborted, false);
    requests[0].resolve(response());
    assert.ok(await second);
    assert.equal(getEventListeners(b.signal, 'abort').length, 0);
    assert.equal(page.has(url), true);
});

test('无信号调用和数组 map 不会因其他订阅者取消而中断', async () => {
    const { page, requests } = delayedFetch(fixture().open);
    const controller = new AbortController();
    const first = page.load(url, controller.signal);
    const others = [page.load(url), ...[url, url].map(page.load)];
    controller.abort();
    assert.equal(await first, null);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].signal.aborted, false);
    requests[0].resolve(response());
    assert.ok((await Promise.all(others)).every(Boolean));
});

test('已取消的订阅不请求，最后一个订阅离开后可立即重新下载', async () => {
    const { page, requests } = delayedFetch(fixture().open);
    assert.equal(await page.load(url, AbortSignal.abort()), null);
    assert.equal(requests.length, 0);
    const a = new AbortController(), b = new AbortController();
    const first = page.load(url, a.signal), second = page.load(url, b.signal);
    a.abort();
    b.abort();
    assert.equal(requests[0].signal.aborted, true);
    assert.deepEqual(await Promise.all([first, second]), [null, null]);
    const retry = page.load(url);
    assert.equal(requests.length, 2);
    requests[0].resolve(response({}, 12));
    await new Promise(setImmediate);
    assert.equal(page.has(url), false);
    requests[1].resolve(response());
    assert.equal(await retry, 'data:image/png;base64,AAAA');
});

test('清除缓存会中止本页全部任务，包括没有传入信号的下载', async () => {
    const { page, requests } = delayedFetch(fixture().open);
    const signal = new AbortController().signal;
    const results = [page.load(url), page.load(base + '2.png', signal)];
    assert.equal(page.clear(), true);
    assert.ok(requests.every(item => item.signal.aborted));
    assert.deepEqual(await Promise.all(results), [null, null]);
    assert.equal(getEventListeners(signal, 'abort').length, 0);
    requests.forEach(request => request.resolve(response()));
    await new Promise(setImmediate);
    assert.equal(page.stats().count, 0);
});

test('预取检查只看索引与过期时间，不读取图片正文或写入存储', async () => {
    const { open, store, advance } = fixture();
    await open({ fetch: async () => response({ 'Cache-Control': 'max-age=1' }) }).load(url);
    const reads = [], writes = [];
    const index = () => open({
        GM_getValue(key, fallback) {
            const value = store.get(key) ?? fallback;
            if (value?.startsWith('data:image/')) reads.push(key);
            return value;
        },
        GM_setValue: key => writes.push(key),
        GM_deleteValue: key => writes.push(key)
    });
    const page = index();
    assert.equal(page.has(url), true);
    assert.equal(page.has(base + '2.png'), false);
    advance(1000);
    assert.equal(page.has(url), false);
    assert.equal(index().has(url), false);
    assert.deepEqual(reads, []);
    assert.deepEqual(writes, []);
});

test('解码失败仅淘汰该 URL，另一页的已有索引也会更新', async () => {
    const { open, calls } = fixture();
    const first = open(), other = open(), keep = base + '2.png';
    await Promise.all([first.load(url), first.load(keep)]);
    assert.equal(other.has(url), true);
    assert.equal(first.discard(url), true);
    assert.equal(other.has(url), false);
    assert.equal(other.has(keep), true);
    assert.equal(first.discard(url), false);
    assert.equal(other.stats().count, 1);
    await other.load(url);
    assert.equal(calls.length, 3);
    assert.equal(first.stats().count, 2);
});

test('仅访问指定来源的公开无参数图片，忽略受限、非图片和超大响应', async () => {
    const { open, calls } = fixture();
    const page = open();
    for (const link of [url + '?q=1', url + '#id', 'https://images.example/1.png', url.replace('https:', 'http:')]) {
        assert.equal(await page.load(link), null);
    }
    assert.equal(calls.length, 0);
    for (const policy of ['private', 'public, no-store', 'no-cache', 'max-age=0']) {
        const restricted = open({ fetch: async () => response({ 'Cache-Control': policy }) });
        assert.equal(await restricted.load(url), null);
    }
    for (const res of [response({ 'Content-Type': 'text/html' }), response({}, 0), response({}, 512 * 1024 + 1)]) {
        assert.equal(await open({ fetch: async () => res }).load(url), null);
    }
    assert.equal(page.stats().count, 0);
});

test('缓存寿命取响应剩余有效期与 30 天的较短值', async () => {
    const { open, advance } = fixture();
    const page = open({ fetch: async () => response({ 'Cache-Control': 'max-age=60', Age: '45' }) });
    await page.load(url);
    advance(14999);
    assert.equal(page.stats().count, 1);
    advance(1);
    assert.equal(page.stats().count, 0);
    const other = open();
    await other.load(url);
    advance(30 * 86400000);
    assert.equal(other.stats().count, 0);
});

test('总容量按编码后的字节数限制为 12 MiB，自动淘汰旧图片', async () => {
    const { open, calls, store } = fixture();
    const page = open({ fetch: async () => response({}, 512 * 1024) });
    for (let i = 0; i < 20; i++) assert.ok(await page.load(base + i + '.png'));
    let reads = 0;
    const next = open({ GM_getValue(key, fallback) {
        const value = store.get(key) ?? fallback;
        if (value?.startsWith('data:image/')) reads++;
        return value;
    } });
    const { bytes, count } = next.stats();
    assert.ok(bytes > 11 * 1024 * 1024 && bytes <= 12 * 1024 * 1024);
    assert.ok(count > 0 && count < 20);
    assert.equal(reads, 0);
    await next.load(base + '19.png');
    assert.equal(reads, 1);
    assert.equal(calls.length, 0);
    await next.load(base + '0.png');
    assert.equal(calls.length, 1);
});

test('清除缓存不碰其他 GM 数据，也不允许旧页面的迟到响应重新写入', async () => {
    const { open, store } = fixture();
    store.set('user', 'unchanged');
    const page = open();
    await page.load(url);
    const deferred = Promise.withResolvers();
    const old = open({ fetch: () => deferred.promise });
    const pending = old.load(base + '2.png');
    assert.equal(page.clear(), true);
    deferred.resolve(response());
    assert.equal(await pending, null);
    assert.equal(old.stats().count, 0);
    assert.equal(open().stats().bytes, 0);
    assert.equal(store.get('user'), 'unchanged');
});

test('缺少授权、网络异常或无法写入时安全回退', async () => {
    const { open } = fixture();
    const fail = () => { throw new Error('offline'); };
    const missing = open({ GM_listValues: undefined });
    assert.equal(missing.available, false);
    assert.equal(await missing.load(url), null);
    for (const overrides of [{ fetch: fail }, { GM_getValue: fail }, { GM_setValue: fail }]) {
        const page = open(overrides);
        assert.equal(await page.load(url), null);
        assert.equal(page.stats().count, 0);
    }
});
