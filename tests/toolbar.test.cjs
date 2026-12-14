'use strict';
// 在两个独立的论坛回复表单上验证实际打包的脚本，剪贴板和商店均使用本地替身。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const { pack } = require('../scripts/fixtures/shop.cjs');

function forum(t, script, groups = []) {
    const errors = [], copied = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', e => errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form id="a"><textarea name="message">甲</textarea></form>' +
        '<form id="b"><textarea name="message">乙</textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom, doc = window.document;
    t.after(() => { window.close(); assert.deepEqual(errors, []); });
    const $ = jquery(window);
    $.ajax = () => { throw Error('不应联网'); };
    window.localStorage.StickerConf = JSON.stringify({ language: 'zh-CN', olimglists: groups.map(g => g.id) });
    window.localStorage.onlineraws = JSON.stringify(groups);
    window.navigator.clipboard = { writeText: async value => { copied.push(value); } };
    script.runInContext(dom.getInternalVMContext());
    const find = s => doc.querySelector(s);
    const click = s => find(s).click();
    const press = (el, key) => !el.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }));
    return { window, doc, find, click, press, copied, ui: dialogs(window), config: () => JSON.parse(window.localStorage.StickerConf) };
}
for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', file), 'utf8'));

    test(file + ' 每个编辑框只有一个展开面板，搜索支持全角、回车跳转和分级退出', t => {
        const { doc, find, click, press, ui } = forum(t, script);
        click('#a .stickerpp-user-i');
        click('#b .stickerpp-user-y');
        click('#a .stickerpp-user-g');
        assert.equal(find('#a .stickerpp-diy-panel').hidden, true);
        assert.equal(find('#b .stickerpp-acc-panel').hidden, false);
        const search = find('#a .spp-find input');
        assert.equal(search.form, null);
        search.focus();
        ui.input(search, '找不到这个组');
        assert.equal(find('#a .spp-no-groups').hidden, false);
        assert.equal(press(search, 'Enter'), true);
        assert.equal(press(search, 'Escape'), true);
        assert.equal(search.value, '');
        assert.equal(find('#a .spp-drawer').hidden, false);
        ui.input(search, 'ＢＢＣｏｄｅ');
        assert.equal(press(search, 'Enter'), true);
        const shortcut = find('#a a[data-key=Shortcut]');
        assert.equal(doc.activeElement, shortcut);
        assert.equal(shortcut.getAttribute('aria-expanded'), 'true');
        press(shortcut, 'Home');
        assert.equal(doc.activeElement.dataset.key, 'Userimg');
        press(doc.activeElement, 'Escape');
        assert.equal(doc.activeElement, shortcut);
        assert.equal(find('#a .spp-drawer').hidden, true);
        assert.equal(find('#b .spp-drawer').hidden, false);
        find('#b textarea').focus();
        assert.equal(find('#b .spp-drawer').hidden, true);
        shortcut.click();
        shortcut.click();
        assert.equal(find('#a .spp-drawer').hidden, true);
    });

    test(file + ' 空贴纸组直接添加，两个已打开的个人面板同步显示真实条目', t => {
        const { doc, find, click, ui } = forum(t, script);
        for (const id of ['a','b']) click('#' + id + ' a[data-key=Userimg]');
        assert.equal(doc.querySelectorAll('.spp-empty').length, 2);
        assert.equal(doc.querySelectorAll('.stickerpp-smile-panel img').length, 0);
        click('#b .spp-add-empty');
        ui.input(ui.top().querySelector('textarea'), 'https://images.example/77.png');
        ui.accept('add');
        assert.equal(doc.querySelectorAll('.spp-empty').length, 0);
        for (const id of ['a','b']) {
            const panel = find('#' + id + ' .stickerpp-smile-panel');
            assert.equal(panel.style.display, 'block');
            assert.match(panel.querySelector('img').dataset.src, /77\.png/);
            assert.equal(find('#' + id + ' .spp-drawer-count').textContent, '1 张');
        }
        assert.equal(find('#a textarea').value, '甲');
        assert.equal(find('#b textarea').value, '乙');
    });

    test(file + ' 同名在线组不覆盖内置工具。停用某一组保留其余打开的图片和滚动位置', t => {
        const groups = [{ ...pack(1), name: 'Userimg', title: '<em>同名</em>' }, { ...pack(2), name: 'Userimg' }];
        const { find, click, doc, ui } = forum(t, script, groups);
        assert.equal(find('#a a[data-key=Userimg]').textContent, '我的贴纸');
        assert.equal(find('#a a[data-key="Userimg-1"]').textContent, groups[0].title);
        assert.equal(find('#a a[data-key="Userimg-1"] em'), null);
        assert.ok(find('#a a[data-key="Userimg-2"]'));
        click('#a a[data-key="Userimg-1"]');
        click('#b a[data-key="_S1"]');
        const tile = find('#a .stickerpp-tile'), panel = tile.parentElement;
        panel.scrollTop = 90;
        click('#a .stickerpp-user-cfg');
        assert.equal(doc.querySelectorAll('#spp-preferences').length, 1);
        assert.equal(find('#spp-preferences').closest('form'), null);
        click('#spp-tab-packs');
        click('.locbt[value="1"]');
        ui.accept('settings');
        assert.equal(tile, find('#a .stickerpp-tile'));
        assert.equal(panel.scrollTop, 90);
        assert.equal(find('#a a[data-key="Userimg-1"]').getAttribute('aria-expanded'), 'true');
        assert.equal(find('#b .spp-drawer').hidden, true);
        assert.equal(find('#b a[data-key="_S1"]'), null);
        click('#a a[data-key="Userimg-1"]');
        assert.equal(find('#a .spp-drawer').hidden, true);
    });

    test(file + ' 设置校验、日志脱敏、键盘撤销和完成按钮回到错误字段', async t => {
        const { doc, find, click, press, copied, ui, config, window } = forum(t, script);
        click('#a .stickerpp-user-cfg');
        click('#spp-tab-advanced');
        const endpoint = find('#imgapi0'), saved = endpoint.value, before = config();
        const secret = 'private-token-test';
        endpoint.focus();
        ui.input(endpoint, 'invalid:' + secret);
        press(endpoint, 'Enter');
        assert.equal(endpoint.getAttribute('aria-invalid'), 'true');
        assert.deepEqual(config(), before);
        assert.equal(endpoint.defaultValue, saved);
        click('#spp-preferences .stickerpp-copy-log');
        assert.doesNotMatch(copied[0], new RegExp(secret));
        const diagnostic = JSON.parse(copied[0]);
        assert.equal(diagnostic.source, 'settings');
        assert.equal(diagnostic.event, 'error.invalidEndpoint');
        click('#spp-tab-general');
        ui.accept('settings');
        assert.equal(doc.activeElement, endpoint);
        assert.equal(find('#spp-pref-advanced').hidden, false);
        assert.equal(press(endpoint, 'Escape'), true);
        assert.equal(endpoint.value, saved);
        assert.equal(find('#spp-preferences .stickerpp-copy-log').hidden, true);
        ui.accept('settings');
        assert.equal(ui.top(), undefined);
        assert.deepEqual(Array.from(new window.FormData(find('#a')).entries()), [['message','甲']]);
        await new Promise(setImmediate);
    });

    test(file + ' 预览复制当前提交源码，剪贴板拒绝时选中对应文字，空稿禁用复制', async t => {
        const { find, click, copied, window, ui, config } = forum(t, script);
        click('#a .realeditclick');
        click('#a .stickerpp-md-mode');
        assert.equal(config().realedit, false);
        const source = find('#a .stickerpp-md-source'), copy = find('#a .spp-copy-source');
        ui.input(source, '**最新**');
        copy.click();
        assert.deepEqual(copied, ['[b]最新[/b]']);
        window.navigator.clipboard.writeText = async () => { throw Error('permission'); };
        ui.input(source, '*选中*');
        copy.click();
        await new Promise(setImmediate);
        assert.equal(String(window.getSelection()), '[i]选中[/i]');
        ui.input(source, '');
        assert.equal(copy.disabled, true);
        ui.input(source, '代码中的 \x60[/code]\x60');
        assert.equal(copy.disabled, true);
        assert.equal(find('#b textarea').value, '乙');
    });

    test(file + ' 清空在线 ID 前确认，取消时恢复，其他标签页有改动时拒绝覆盖', t => {
        const { find, click, ui, config, window } = forum(t, script, [pack(1)]);
        click('#a .stickerpp-user-cfg');
        click('#spp-tab-advanced');
        click('#writeable0');
        const ids = find('#olimglists0');
        ids.focus();
        ui.input(ids, '');
        ids.blur();
        assert.deepEqual(config().olimglists, [1]);
        ui.cancel('confirm');
        assert.equal(ids.value, '1');
        click('.stickerpp-res-olimglists');
        window.localStorage.onlineraws = JSON.stringify([pack(2)]);
        window.localStorage.StickerConf = JSON.stringify({ ...config(), olimglists: [2] });
        ui.accept('confirm');
        assert.deepEqual(config().olimglists, [2]);
        assert.equal(ids.value, '2');
        click('.stickerpp-res-olimglists');
        ui.accept('confirm');
        assert.deepEqual(config().olimglists, []);
        assert.equal(window.localStorage.getItem('onlineraws'), null);
    });
}
