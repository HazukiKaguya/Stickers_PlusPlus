'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const tick = () => new Promise(setImmediate);

function forum(t, script, previous) {
    const errors = [], virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', e => errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form id="one"><textarea name="message">**草稿**</textarea></form>' +
        '<form id="two"><textarea name="message">另一份</textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom, doc = window.document;
    t.after(() => { window.close(); assert.deepEqual(errors, []); });
    jquery(window);
    Object.assign(window.localStorage, previous || {
        StickerConf: JSON.stringify({ language: 'zh-CN', cacheImages: false, preloadImages: false }),
        userimgst: JSON.stringify(['https://images.example/test.png'])
    });
    doc.addEventListener('submit', e => { e.preventDefault(); errors.push('意外提交'); });
    script.runInContext(dom.getInternalVMContext());
    const find = s => doc.querySelector(s), click = s => find(s).click();
    const press = (el,key) => el.dispatchEvent(new window.KeyboardEvent('keydown',{key,cancelable:true,bubbles:true}));
    const ui = dialogs(window);
    return { window, doc, find, click, press, ui };
}

for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', file), 'utf8'), {filename:file});

    test(file + ' 折叠工具栏在本站同时生效，保持 Markdown、富文本、选区和提交字段', t => {
        const { window, find, click } = forum(t, script);
        const toggle = find('#one .spp-compact-toggle');
        const rail = find('#one .spp-rail');
        assert.equal(toggle.type, 'button');
        assert.equal(toggle.getAttribute('aria-expanded'), 'true');
        assert.equal(toggle.getAttribute('aria-controls'),find('#one .stickerpp-convert-controls').id);
        click('#two .realeditclick');
        click('#one .stickerpp-md-mode');
        const source = find('#one .stickerpp-md-source'), editor = find('#two .StickerPPHtmlEditer');
        source.setSelectionRange(2,4);
        click('#one .stickerpp-user-i');
        toggle.click();
        for (const id of ['#one','#two']) {
            assert.ok(find(id + ' .stickerpp-menu.spp-compact'));
            assert.equal(find(id + ' .spp-compact-toggle').getAttribute('aria-expanded'), 'false');
            assert.ok(find(id + ' .spp-drawer').hidden);
        }
        assert.equal(rail,find('#one .spp-head .spp-rail'));
        assert.equal(find('#one .stickerpp-md-mode').checked,true);
        assert.equal(find('#two .realeditclick').checked,true);
        assert.equal(source,find('#one .stickerpp-md-source'));
        assert.equal(editor,find('#two .StickerPPHtmlEditer'));
        assert.deepEqual([source.value,source.selectionStart,source.selectionEnd],['**草稿**',2,4]);
        assert.deepEqual(Array.from(new window.FormData(find('#one')).entries()),[['message','[b]草稿[/b]']]);
        assert.deepEqual(Array.from(new window.FormData(find('#two')).entries()),[['message','另一份']]);
        click('#two .spp-compact-toggle');
        assert.equal(toggle.getAttribute('aria-expanded'), 'true');
        assert.equal(rail,find('#one .stickerpp-menu > .spp-rail'));
    });

    test(file + ' 紧凑栏可连续插入、打开上传和设置、从目录跳转与按键收起', t => {
        const { window, doc, find, click, press, ui } = forum(t, script);
        click('#two .spp-compact-toggle');
        const target = find('#two [name=message]');
        target.setSelectionRange(3,3);
        click('#two a[data-key=Userimg]');
        const tile = find('#two .stickerpp-tile');
        tile.querySelector('img').dispatchEvent(new window.Event('load'));
        tile.click();
        tile.click();
        assert.equal(target.value,'另一份'+'[img]https://images.example/test.png#num=1[/img]'.repeat(2));
        assert.equal(find('#one [name=message]').value,'**草稿**');
        assert.equal(find('#two .spp-drawer').hidden,false);
        let uploads = 0;
        find('#two .stickerpp-user-p').addEventListener('click', e => { e.preventDefault(); uploads++; });
        click('#two .stickerpp-user-t');
        assert.equal(uploads,1);
        click('#two .stickerpp-user-g');
        const search = find('#two .spp-find input');
        ui.input(search,'ＢＢＣｏｄｅ');
        assert.equal(press(search,'Enter'),false);
        assert.equal(doc.activeElement,find('#two a[data-key=Shortcut]'));
        assert.equal(press(doc.activeElement,'Escape'),false);
        assert.ok(find('#two .spp-drawer').hidden);
        find('#two .stickerpp-user-cfg').focus();
        click('#two .stickerpp-user-cfg');
        const language = find('.stickerpp-language');
        language.value = 'en';
        language.dispatchEvent(new window.Event('change',{bubbles:true}));
        assert.equal(find('#two .spp-compact-toggle').getAttribute('aria-label'),require('../locales/en.json')['toolbar.expandToolbar']);
        assert.equal(find('#two .spp-compact-toggle').closest('[lang]').lang,'en');
        ui.accept('settings');
        assert.equal(doc.activeElement,find('#two .stickerpp-user-cfg'));
    });

    test(file + ' 折叠后插入、移除、重新挂载表单和刷新页面都不重复注册按钮', async t => {
        const { window, doc, find, click } = forum(t, script);
        click('#one .spp-compact-toggle');
        const area = doc.createElement('textarea');
        doc.body.append(area);
        await tick();
        assert.ok(area.previousElementSibling.querySelector('.stickerpp-menu.spp-compact'));
        area.hidden = true;
        await tick();
        click('#two .spp-compact-toggle');
        area.hidden = false;
        await tick();
        assert.equal(doc.querySelectorAll('.spp-compact-toggle').length,3);
        assert.equal(doc.querySelectorAll('.spp-compact').length,0);
        assert.equal(find('#one .spp-compact-toggle').getAttribute('aria-expanded'),'true');
        area.previousElementSibling.querySelector('.spp-compact-toggle').click();
        const next = forum(t,script,{...window.localStorage});
        assert.equal(next.doc.querySelectorAll('.stickerpp-menu.spp-compact').length,2);
        assert.equal(next.doc.querySelectorAll('.spp-rail').length,2);
    });

    test(file + ' 折叠设置保存失败时保留原有布局和展开面板', t => {
        const { window, find, click } = forum(t, script);
        click('#one .stickerpp-user-i');
        window.Storage.prototype.setItem = () => { throw new Error('quota'); };
        click('#one .spp-compact-toggle');
        assert.equal(find('.spp-compact'),null);
        assert.equal(find('#one .spp-drawer').hidden,false);
        assert.equal(find('#one .spp-compact-toggle').getAttribute('aria-expanded'),'true');
    });
}
