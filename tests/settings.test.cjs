// 在仓库根目录安装开发依赖后运行 node tests/settings.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');

const group = {
    id: 7, name: '_Example', title: '测试组', desc: '在线测试贴纸', cover: 'https://images.example/1.png',
    addr: '_ExampleList', numstart: [1], numend: [3], url1: ['https://images.example/'], url2: ['.png']
};
const item = { id: group.id, title: group.title, content: JSON.stringify(group) };

function otherTab(page, changes, notify = true) {
    const oldValue = page.local.StickerConf;
    page.local.StickerConf = JSON.stringify({ ...page.config(), ...changes });
    if (notify) page.window.dispatchEvent(new page.window.StorageEvent('storage', {
        key: 'StickerConf', oldValue, newValue: page.local.StickerConf, storageArea: page.local
    }));
}

function groupResult(id, title = '组' + id) {
    return { ret: 200, data: { content: JSON.stringify({ ...group, id, name: '_Example' + id, title }) } };
}

function forum(t, source, previous) {
    const errors = [], virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const { window } = new JSDOM('<!doctype html><textarea></textarea>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    const $ = jquery(window), local = window.localStorage;
    // 模拟同一标签页刷新，保留持久数据和会话缓存。
    if (previous) {
        Object.assign(local, previous.localStorage);
        Object.assign(window.sessionStorage, previous.sessionStorage);
    }
    const ui = dialogs(window);
    $.ajax = () => $.Deferred().resolve({ ret: 200, data: { page: 1, total: 1, items: [item] } });
    window.eval(source);
    return {
        $, window, local, ui, config: () => JSON.parse(local.StickerConf),
        click: selector => $(selector)[0].click(), reload: () => forum(t, source, window)
    };
}

for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const source = readFileSync(join(__dirname, '..', filename), 'utf8');

    test(`${filename} 首次打开即显示全部十个默认本地组`, t => {
        const page = forum(t, source);
        assert.equal(page.config().lcimglists.length, 10);
        assert.equal(page.$('.stickerpp-sub-menu[data-key^="_"]').length, 10);
        page.click('a[data-key="_Acfun"]');
        assert.ok(page.$('.stickerpp-smile').length > 0);
    });

    test(`${filename} 用户取消全部本地组后刷新仍为空`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-loc');
        assert.equal(page.$('.locbt:checked').length, 10);
        page.$('.locbt:checked').each((_, box) => box.click());
        const next = page.reload();
        assert.deepEqual(next.config().lcimglists, []);
        assert.equal(next.$('.stickerpp-sub-menu[data-key^="_"]').length, 0);
    });

    test(`${filename} 首次修改后恢复默认值会同步更新存储和输入框`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-cfg');
        const field = page.$('#kanbansize0');
        assert.equal(field.val(), '64');
        field.val('45').trigger('blur');
        assert.equal(page.config().kanbansize, '45');
        page.click('.stickerpp-res-kanbansize');
        assert.equal(page.config().kanbansize, '64');
        assert.equal(field.val(), '64');
        for (const key of ['kbopacity', 'kanbanimg', 'onlineraw', 'imgapi']) {
            const original = page.config()[key];
            const input = page.$('#' + key + '0');
            input.val(key === 'kbopacity' ? '25' : 'https://custom.example/').trigger('blur');
            assert.notEqual(page.config()[key], original);
            page.click('.stickerpp-res-' + key);
            assert.equal(page.config()[key], original);
            assert.equal(input.val(), original);
        }
    });

    test(`${filename} 点击商店卡片、图片或名称均可确认或取消启用和停用`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-oln');
        for (const selector of ['.sticker-item', '.sticker-item img', '.sticker-item-name']) {
            for (const [confirm, ids] of [[false, []], [true, [7]], [false, [7]], [true, []]]) {
                page.ui.click(selector);
                if (confirm) page.ui.accept('detail');
                else page.ui.cancel('detail');
                assert.deepEqual(page.config().olimglists, ids, selector);
                assert.deepEqual(JSON.parse(page.local.onlineraws || '[]').map(raw => raw.id), ids, selector);
                assert.equal(page.$('a[data-key="_Example"]').length, ids.length);
            }
        }
    });

    test(`${filename} 手动编辑 ID 顺序不受请求先后影响，重置后忽略迟到的数据`, async t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-cfg');
        page.click('#writeable0');
        const field = page.$('#olimglists0');
        const pending = new Map();
        page.$.ajax = ({ url }) => {
            const id = Number(new URL(url).searchParams.get('id'));
            const request = page.$.Deferred();
            pending.set(id, () => request.resolve({ ret: 200, data: {
                content: JSON.stringify({ ...group, id, name: '_Example' + id })
            }}));
            return request;
        };
        field.val('7,2,7').trigger('blur');
        pending.get(2)();
        pending.get(7)();
        await new Promise(setImmediate);
        assert.deepEqual(page.config().olimglists, [7, 2]);
        assert.equal(field.val(), '7,2');

        field.val('3').trigger('blur');
        page.click('.stickerpp-res-olimglists');
        assert.deepEqual(page.config().olimglists, [7, 2]);
        page.ui.accept('confirm');
        pending.get(3)();
        await new Promise(setImmediate);
        assert.deepEqual(page.config().olimglists, []);
        assert.equal(page.local.getItem('onlineraws'), null);
        assert.equal(field.val(), '');
        assert.equal(page.$('a[data-key^="_Example"]').length, 0);
    });

    test(`${filename} 2.3.0 迁移补齐外观和上传偏好，保留用户地址、分组、访客提示和位置`, t => {
        const page = forum(t, source);
        const existing = {
            version: '2.1.6', language: 'ja', cacheImages: false, preloadImages: false,
            cloudapi: 'https://account.example/custom/', imgapi: 'https://image.example/v1/',
            onlineraw: 'https://packs.example/api/', lcimglists: [], olimglists: [7],
            kanbanimg: 'https://image.example/user.png', kbopacity: '53', showMascot: false
        };
        const records = { onlineraws: JSON.stringify([group]), userimgst: '["https://image.example/1.png"]',
            imgmovePc: '[0.2,0.5]', imgmoveMb: '[0.6,0.3]', Alertless: 'true' };
        Object.assign(page.local, records, { StickerConf: JSON.stringify(existing) });
        const upgraded = page.reload();
        const config = upgraded.config();
        assert.equal(config.version, '2.3.0');
        assert.deepEqual(config.upload,{paste:'edit',pick:'direct',drop:'native',format:'webp',quality:88,limit:2560});
        assert.deepEqual(config.siteUploads,{});
        assert.deepEqual(config.appearance, { mode:'auto', accent:'#6745D7' });
        assert.deepEqual(config.siteThemes, {});
        for (const [key,value] of Object.entries(existing)) {
            if (key !== 'version') assert.deepEqual(config[key], value, key);
        }
        for (const [key,value] of Object.entries(records)) assert.equal(upgraded.local[key], value, key);
        assert.equal(upgraded.reload().local.StickerConf, upgraded.local.StickerConf);
    });

    test(`${filename} 无版本的配置沿用已选配色，遇到新版配置不降级写回`, t => {
        const page = forum(t, source);
        const appearance = { mode:'dark',accent:'#33489B' };
        const siteThemes = { 'forum.example':{ mode:'light',accent:'#008174' } };
        page.local.StickerConf = JSON.stringify({ appearance, siteThemes });
        const upgraded = page.reload();
        assert.equal(upgraded.config().version, '2.3.0');
        assert.deepEqual(upgraded.config().appearance, appearance);
        assert.deepEqual(upgraded.config().siteThemes, siteThemes);
        const future = JSON.stringify({ version:'2.10.0', newField:{ enabled:true }, appearance });
        upgraded.local.StickerConf = future;
        assert.equal(upgraded.reload().local.StickerConf, future);
    });

    test(`${filename} 旧配置升级保留选中的分组，忽略未选中的缓存`, t => {
        const page = forum(t, source);
        page.local.StickerConf = JSON.stringify({ ...page.config(), version: '2.1.5', olimglists: ['7'] });
        const saved = [group, { ...group, id: 8, name: '_Obsolete' }];
        page.local.onlineraws = JSON.stringify(saved);
        page.window.sessionStorage.OnlineSmile = JSON.stringify(saved);
        const next = page.reload();
        assert.equal(next.$('a[data-key="_Example"]').length, 1);
        assert.equal(next.$('a[data-key="_Obsolete"]').length, 0);
    });

    test(`${filename} 另一标签页清空后，当前页启用新组不会恢复旧组`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-oln');
        page.ui.click('.sticker-item');
        page.ui.accept('detail');
        page.ui.close();
        const oldValue = page.local.StickerConf;
        page.local.removeItem('onlineraws');
        page.local.StickerConf = JSON.stringify({ ...page.config(), olimglists: [] });
        page.window.dispatchEvent(new page.window.StorageEvent('storage', {
            key: 'StickerConf', oldValue, newValue: page.local.StickerConf, storageArea: page.local
        }));
        assert.equal(page.$('a[data-key="_Example"]').length, 0);
        const other = { ...group, id: '8', name: '_Other' };
        page.$.ajax = () => page.$.Deferred().resolve({ ret: 200, data: {
            page: 1, total: 1, items: [{ ...item, id: '8', content: JSON.stringify(other) }]
        } });
        page.click('.stickerpp-user-oln');
        page.ui.click('.sticker-item');
        page.ui.accept('detail');
        assert.deepEqual(page.config().olimglists, [8]);
        assert.deepEqual(JSON.parse(page.local.onlineraws).map(raw => raw.id), [8]);
    });

    test(`${filename} 手动修改 ID 获取到无效分组时保留原有选择`, async t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-oln');
        page.ui.click('.sticker-item');
        page.ui.accept('detail');
        page.ui.close();
        page.click('.stickerpp-user-cfg');
        page.click('#writeable0');
        page.$.ajax = () => page.$.Deferred().resolve({ ret: 200, data: { content: '{}' } });
        page.$('#olimglists0').val('2').trigger('blur');
        await new Promise(setImmediate);
        assert.deepEqual(page.config().olimglists, [7]);
        assert.equal(page.$('#olimglists0').val(), '7');
        assert.equal(page.$('a[data-key="_Example"]').length, 1);
    });

    test(`${filename} 另一页的设置即时同步，当前输入和编辑中的帖子不被覆盖`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-cfg');
        const size = page.$('#kanbansize0');
        size[0].focus();
        size.val('45');
        page.$('textarea').val('已有草稿');
        otherTab(page, { kanbansize:'38', kbopacity:'77', markdown:true, lcimglists:[1], realedit:true });
        assert.equal(size.val(), '45');
        assert.equal(page.$('#kbopacity0').val(), '77');
        assert.equal(page.$('#markdown0').prop('checked'), true);
        assert.equal(page.$('.locbt:checked').length, 1);
        assert.equal(page.$('a[data-key="_Acfun"]').length, 0);
        assert.equal(page.$('a[data-key="_S1"]').length, 1);
        assert.equal(page.$('#realedit0').prop('checked'), false);
        size[0].blur();
        assert.equal(page.config().kanbansize, '45');
        assert.equal(page.config().kbopacity, '77');
        assert.equal(page.config().realedit, true);
        page.click('a[data-key="KfSmile"]');
        page.$('.stickerpp-smile')[0].dispatchEvent(new page.window.Event('load'));
        page.click('.stickerpp-smile');
        assert.match(page.$('textarea').val(), /^已有草稿!\[\]\(/);
    });

    test(`${filename} 外页事件尚未送达时合并字段，保留未知设置和外页最新本地分组`, t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-cfg');
        otherTab(page, { kanbansize:'38', markdown:true, extension:42, lcimglists:[1] }, false);
        page.$('#kanbansize0').trigger('blur');
        assert.equal(page.config().kanbansize, '38');
        otherTab(page, { kbopacity:'34', lcimglists:[1,2] }, false);
        page.$('#kanbansize0').val('51').trigger('blur');
        assert.equal(page.config().extension, 42);
        assert.equal(page.config().markdown, true);
        assert.equal(page.config().kbopacity, '34');
        assert.equal(page.config().kanbansize, '51');
        otherTab(page, { lcimglists:[1,2,3] }, false);
        page.click('.locbt[value="1"]');
        assert.deepEqual(page.config().lcimglists, [2,3]);
        otherTab(page, { lcimglists:[5] }, false);
        page.click('.stickerpp-res-all');
        page.ui.accept('confirm');
        assert.deepEqual(page.config().lcimglists, [5]);
        assert.equal(page.config().kanbansize, '64');
        assert.equal(page.config().markdown, false);
        assert.equal(page.config().extension, undefined);
    });

    test(`${filename} 未变或重排 ID 不重复请求，只补新组，手动刷新会重新获取全部`, async t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-oln');
        page.ui.click('.sticker-item');
        page.ui.accept('detail');
        page.ui.close();
        page.click('.stickerpp-user-cfg');
        page.click('#writeable0');
        const field = page.$('#olimglists0'), requests = [];
        page.$.ajax = ({url}) => {
            const id = Number(new URL(url).searchParams.get('id'));
            requests.push(id);
            return page.$.Deferred().resolve(groupResult(id, '更新' + id));
        };
        field.trigger('blur');
        field.val('7,7').trigger('blur');
        assert.equal(field.val(), '7');
        assert.deepEqual(requests, []);
        field.val('2,7').trigger('blur');
        await new Promise(setImmediate);
        assert.deepEqual(requests, [2]);
        field.val('7,2').trigger('blur');
        assert.deepEqual(page.config().olimglists, [7,2]);
        assert.deepEqual(requests, [2]);
        page.click('.stickerpp-refresh-olimglists');
        await new Promise(setImmediate);
        assert.deepEqual(requests, [2,7,2]);
        assert.equal(page.$('a[data-key="_Example7"]').text(), '更新7');
        assert.equal(page.$('.stickerpp-refresh-olimglists').prop('disabled'), false);
    });

    test(`${filename} 缓存缺失或失效的 ID 会补查，限制同时四个请求且整批成功才更新`, async t => {
        const page = forum(t, source);
        page.local.onlineraws = JSON.stringify([group, { ...group, id:1, name:'_Invalid', numend:['错误'] }]);
        otherTab(page, { olimglists:[7,1,2] });
        page.click('.stickerpp-user-cfg');
        page.click('#writeable0');
        const field = page.$('#olimglists0'), pending = [];
        page.$.ajax = ({url}) => {
            const id = Number(new URL(url).searchParams.get('id'));
            const request = page.$.Deferred();
            pending.push({ id, resolve: () => request.resolve(groupResult(id)) });
            return request;
        };
        field.trigger('blur');
        assert.deepEqual(pending.map(x => x.id), [1,2]);
        pending.splice(0).forEach(x => x.resolve());
        await new Promise(setImmediate);
        field.val('7,1,2,3,4,5,6,8,9').trigger('blur');
        assert.deepEqual(pending.map(x => x.id), [3,4,5,6]);
        pending.pop().resolve();
        await new Promise(setImmediate);
        assert.deepEqual(pending.map(x => x.id), [3,4,5,8]);
        assert.deepEqual(page.config().olimglists, [7,1,2]);
        while (pending.length) {
            pending.pop().resolve();
            await new Promise(setImmediate);
        }
        assert.deepEqual(page.config().olimglists, [7,1,2,3,4,5,6,8,9]);
    });

    test(`${filename} 异步结果不会撤销外页清空，也不会被无关的设置更新打断`, async t => {
        const page = forum(t, source);
        page.click('.stickerpp-user-cfg');
        page.click('#writeable0');
        const field = page.$('#olimglists0');
        let pending;
        page.$.ajax = () => (pending = page.$.Deferred());
        field.val('7').trigger('blur');
        otherTab(page, { kbopacity:'60' });
        pending.resolve(groupResult(7));
        await new Promise(setImmediate);
        assert.deepEqual(page.config().olimglists, [7]);
        assert.equal(page.config().kbopacity, '60');
        field.val('7,8').trigger('blur');
        page.local.removeItem('onlineraws');
        otherTab(page, { olimglists:[] }, false);
        pending.resolve(groupResult(8));
        await new Promise(setImmediate);
        assert.deepEqual(page.config().olimglists, []);
        assert.equal(page.local.getItem('onlineraws'), null);
        assert.equal(field.val(), '');
    });

    test(`${filename} 刷新中部分查询失败仍保留全部原始数据，切换仓库后撤销未完成请求`, async t => {
        const page = forum(t, source);
        const raw = JSON.stringify([group, { ...group, id:8, name:'_Other' }]);
        page.local.onlineraws = raw;
        otherTab(page, { olimglists:[7,8] });
        page.click('.stickerpp-user-cfg');
        const pending = new Map(), aborted = [];
        page.$.ajax = ({url}) => {
            const id = Number(new URL(url).searchParams.get('id'));
            const request = page.$.Deferred();
            request.abort = () => { aborted.push(id); request.reject(); };
            pending.set(id, request);
            return request;
        };
        page.click('.stickerpp-refresh-olimglists');
        pending.get(8).resolve(groupResult(8, '未提交的更新'));
        pending.get(7).reject(new Error('模拟离线'));
        await new Promise(setImmediate);
        assert.equal(page.local.onlineraws, raw);
        assert.deepEqual(page.config().olimglists, [7,8]);
        assert.equal(page.$('.stickerpp-refresh-olimglists').prop('disabled'), false);

        aborted.length = 0;
        page.click('.stickerpp-refresh-olimglists');
        otherTab(page, { onlineraw:'https://new.example/?s=App.Sticker.' });
        await new Promise(setImmediate);
        assert.deepEqual(aborted, [7,8]);
        assert.equal(page.local.onlineraws, raw);
        assert.equal(page.$('#olimglists0').val(), '7,8');
        assert.equal(page.$('.stickerpp-refresh-olimglists').prop('disabled'), false);
    });

    for (const reset of ['olimglists', 'all']) {
        test(`${filename} 重置 ${reset} 后在线组不再出现，保留本地选择和自定义贴纸`, t => {
            const page = forum(t, source);
            const stickers = ['https://images.example/personal.png'];
            page.local.userimgst = JSON.stringify(stickers);
            page.click('.stickerpp-user-loc');
            page.click('.locbt[value="0"]');
            const selected = page.config().lcimglists;
            page.click('.stickerpp-user-oln');
            page.ui.click('.sticker-item img');
            page.ui.accept('detail');
            const enabled = page.reload();
            assert.equal(enabled.$('a[data-key="_Example"]').length, 1);
            enabled.click('.stickerpp-user-cfg');
            enabled.click('.stickerpp-res-' + reset);
            enabled.ui.accept('confirm');
            assert.equal(enabled.$('a[data-key="_Example"]').length, 0);
            assert.equal(enabled.$('#olimglists0').val(), '');
            assert.equal(enabled.window.sessionStorage.getItem('OnlineSmile'), null);
            const next = enabled.reload();
            assert.deepEqual(next.config().olimglists, []);
            assert.equal(next.$('a[data-key="_Example"]').length, 0);
            assert.deepEqual(next.config().lcimglists, selected);
            assert.equal(next.$('.stickerpp-sub-menu[data-key^="_"]').length, selected.length);
            assert.deepEqual(JSON.parse(next.local.userimgst), stickers);
        });
    }
}
