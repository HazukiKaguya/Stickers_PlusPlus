// 使用真实站内弹窗，显式操作确认与取消。存储可单独模拟写入失败。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');

function load(t, script, stickers) {
    const requests = [], errors = [], response = { ret: 200 };
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM('<!doctype html><form><textarea>原帖草稿</textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const page = dom.window;
    const $ = jquery(page);
    $.ajax = options => {
        requests.push(options);
        return $.Deferred().resolve(response);
    };
    const local = {
        StickerConf: JSON.stringify({ cacheImages: false, preloadImages: false }),
        logindata: JSON.stringify([1, 'test-token']),
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = String(value); },
        removeItem(key) { delete this[key]; }
    };
    if (stickers !== undefined) local.userimgst = JSON.stringify(stickers);
    Object.defineProperty(page, 'localStorage', { value: local });
    t.after(() => {
        assert.equal(page.document.querySelector('textarea').value, '原帖草稿');
        page.close();
        assert.deepEqual(errors, []);
    });
    script.runInContext(dom.getInternalVMContext());
    const ui = dialogs(page);
    function manage(action, index, replacement) {
        $('.stickerpp-user-' + action)[0].click();
        if (!ui.top()) return;
        if (index === null) { ui.cancel('library'); return; }
        const fields = ui.top().querySelectorAll('input');
        ui.input(fields[0], index);
        if (replacement) ui.input(fields[1], replacement);
        ui.accept('library');
        if (ui.top()?.dataset.kind === 'confirm') ui.accept('confirm');
        else {
            assert.equal(ui.top().querySelector('.error-box').hidden, false);
            ui.cancel('library');
        }
    }
    return { page, requests, response, local, ui, manage };
}

const stickers = ['a', 'b', 'c'].map(id => `https://images.example/${id}.png`);
for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', filename), 'utf8'), { filename });

    test(`${filename} 取消同步不发出请求`, t => {
        const { page, requests, ui } = load(t, script, stickers);
        page.ltcfunc();
        assert.equal(requests.length, 0);
        ui.cancel('upload');
        assert.equal(requests.length, 0);
    });

    test(`${filename} 删除最后一张后或本地数据无效时不上传`, t => {
        const { page, local, manage, requests, ui } = load(t, script, [stickers[0]]);
        manage('d', '1');
        assert.deepEqual(JSON.parse(local.getItem('userimgst') ?? '[]'), []);
        page.ltcfunc();
        assert.equal(requests.length, 0);
        local.removeItem('userimgst');
        page.ltcfunc();
        manage('u', '1');
        manage('d', '1');
        assert.equal(requests.length, 0);
        assert.equal(local.getItem('userimgst'), null);
        for (const raw of ['[]', '{}', 'null', '[null]', '[""]', '["  "]', '{']) {
            local.userimgst = raw;
            page.ltcfunc();
            assert.equal(requests.length, 0, raw);
            assert.equal(ui.top(), undefined);
        }
    });

    test(`${filename} 确认后只上传一次，完整保留链接及顺序`, t => {
        const links = [stickers[0] + '?w=80&v=a+b%20c#part', stickers[1]];
        const { page, requests, ui } = load(t, script, links);
        page.ltcfunc();
        assert.equal(requests.length, 0);
        ui.accept('upload');
        assert.equal(requests.length, 1);
        const params = new URL(requests[0].url).searchParams;
        assert.equal(params.get('picsdata'), links.join(','));
    });

    test(`${filename} 含逗号的链接能通过云端往返，退出登录后仍可在本地撤销`, t => {
        const links = [stickers[0] + '?size=120,160&name=a%2Cb', 'https://images.example/x,y.png'];
        const { page, local, requests, response, ui } = load(t, script, links);
        page.ltcfunc();
        ui.accept('upload');
        response.data = { picsdata: new URL(requests[0].url).searchParams.get('picsdata') };
        local.userimgst = JSON.stringify(stickers);
        page.ctlfunc();
        ui.accept('restore');
        assert.deepEqual(JSON.parse(local.userimgst), links);
        local.removeItem('logindata');
        page.undoStickerRestore();
        ui.cancel('confirm');
        assert.deepEqual(JSON.parse(local.userimgst), links);
        page.undoStickerRestore();
        ui.accept('confirm');
        assert.deepEqual(JSON.parse(local.userimgst), stickers);
        assert.equal(requests.length, 2);
        assert.equal(local.getItem('userimgstBeforeRestore'), null);
    });

    test(`${filename} 取消、空响应和无效链接均不覆盖现有列表及备份`, t => {
        const { page, local, response, ui } = load(t, script, stickers);
        const backup = JSON.stringify([stickers[2]]);
        local.userimgstBeforeRestore = backup;
        response.data = { picsdata: stickers[0] };
        page.ctlfunc();
        assert.ok(ui.find('[data-action="accept"]'));
        ui.cancel('restore');
        for (const picsdata of [null, [], '', '   ', 'bad', 'ftp://images.example/a.jpg',
            stickers[0] + ',bad', stickers[0] + ',,', stickers[0] + ',https://']) {
            response.data = { picsdata };
            page.ctlfunc();
            assert.equal(ui.find('[data-action="accept"]'), null);
            ui.cancel('restore');
            assert.deepEqual(JSON.parse(local.userimgst), stickers);
            assert.equal(local.userimgstBeforeRestore, backup);
        }
    });

    test(`${filename} 写入备份或新列表失败时保留原有本地数据`, t => {
        for (const failedKey of ['userimgstBeforeRestore', 'userimgst']) {
            const { page, local, response, ui } = load(t, script, stickers);
            const backup = JSON.stringify([stickers[1]]);
            local.userimgstBeforeRestore = backup;
            response.data = { picsdata: stickers[0] };
            const save = local.setItem.bind(local);
            local.setItem = (key, value) => {
                if (key === failedKey) throw new Error('QuotaExceededError');
                save(key, value);
            };
            page.ctlfunc();
            ui.accept('restore');
            assert.equal(ui.find('.error-box').hidden, false);
            assert.deepEqual(JSON.parse(local.userimgst), stickers);
            assert.equal(local.userimgstBeforeRestore, backup);
        }
    });

    test(`${filename} 序号 01 只删除或替换第一张贴纸`, t => {
        const del = load(t, script, stickers);
        del.manage('d', '01');
        assert.deepEqual(JSON.parse(del.local.userimgst), stickers.slice(1));
        const replacement = 'https://images.example/new.png';
        const edit = load(t, script, stickers);
        edit.manage('u', '01', replacement);
        assert.deepEqual(JSON.parse(edit.local.userimgst), [replacement, ...stickers.slice(1)]);
    });

    test(`${filename} 无效序号不能删除或替换贴纸`, t => {
        const { manage, local } = load(t, script, stickers);
        for (const index of ['-1', '1.5', '0', '4', '1e0', '0x1', null]) {
            manage('d', index);
            assert.deepEqual(JSON.parse(local.userimgst), stickers, String(index));
            manage('u', index, 'https://images.example/new.png');
            assert.deepEqual(JSON.parse(local.userimgst), stickers, String(index));
        }
    });

    test(`${filename} 字体格式和修改后的正文能转回 BBCode`, t => {
        const { page } = load(t, script, stickers);
        for (const [tag, value] of [['size', '3'], ['color', '#123456'], ['font', 'Arial'], ['backcolor', '#abcdef']]) {
            const original = `[${tag}=${value}]A[/${tag}]`;
            const edited = page.bb2html(original).replace('>A<', '>AB<');
            assert.equal(page.html2bb(edited), `[${tag}=${value}]AB[/${tag}]`);
        }
        assert.equal(page.html2bb('<font color="rgb(0, 128, 255)">AB</font>'), '[color=#0080ff]AB[/color]');
        const adjacent = '<span style="color: rgb(1, 2, 3);">A</span><span style="color: rgb(4, 5, 6);">B</span>';
        assert.equal(page.html2bb(adjacent), '[color=#010203]A[/color][color=#040506]B[/color]');
    });
}
