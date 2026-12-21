// 用真实用户脚本和离线论坛表单检查动态挂载、内容隔离及迟到的上传回调。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const {photoFixture} = require('./photo-helpers.cjs');
const tick = () => new Promise(setImmediate);

function forum(t, script, html) {
    const errors = [], uploads = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', err => errors.push(err.message));
    const dom = new JSDOM('<!doctype html><main>' + html + '</main>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom;
    const doc = window.document;
    const $ = jquery(window);
    $.ajax = () => {
        const pending = $.Deferred();
        uploads.push(url => pending.resolve({ status: true, data: { links: { url } } }));
        return pending;
    };
    window.alert = () => {};
    window.localStorage.StickerConf = JSON.stringify({ cacheImages: false, preloadImages: false });
    script.runInContext(dom.getInternalVMContext());
    t.after(() => { window.close(); assert.deepEqual(errors, []); });
    const count = () => doc.querySelectorAll('.stickerpp-container').length;
    function bold(area) {
        const toolbar = area.previousElementSibling;
        toolbar.querySelector('a[data-key="Shortcut"]').click();
        area.setSelectionRange(0, area.value.length);
        toolbar.querySelector('a[data-code="[b][/b]"]').click();
    }
    const photo = photoFixture(window);
    async function paste(area) {
        const before = uploads.length;
        const event = new window.Event('paste', { bubbles: true, cancelable: true });
        event.clipboardData = { files: [new window.File(['image'], 'paste.png', { type: 'image/png' })] };
        area.dispatchEvent(event);
        assert.equal(uploads.length,before);
        if (event.defaultPrevented) await photo.finish();
        return event.defaultPrevented;
    }
    return { doc, count, window, uploads, bold, paste };
}

for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', file), 'utf8'), { filename: file });

    test(file + ' 页面最初没有文本框，打开弹窗、原地替换及反复复用都只有一栏', async t => {
        const { doc, count, bold, paste, uploads } = forum(t, script, '<form></form>');
        const form = doc.querySelector('form');
        form.innerHTML = '<section><textarea>甲</textarea></section>';
        await tick();
        assert.equal(count(), 1);
        const old = form.querySelector('textarea');
        const css = doc.querySelectorAll('style').length;
        bold(old);
        const area = doc.createElement('textarea');
        area.value = '乙';
        old.replaceWith(area);
        await tick();
        assert.equal(count(), 1);
        assert.equal(doc.querySelectorAll('.stickerpp-output').length, 1);
        bold(area);
        assert.equal(area.value, '[b]乙[/b]');
        assert.equal(old.value, '[b]甲[/b]');
        assert.equal(await paste(old), false);
        for (let n = 0; n < 3; n++) {
            area.remove();
            await tick();
            assert.equal(count(), 0);
            assert.equal(form.querySelector('.stickerpp-output'), null);
            form.appendChild(area);
            await tick();
            assert.equal(count(), 1);
        }
        assert.equal(doc.querySelectorAll('style').length, css);
        assert.equal(await paste(area), true);
        assert.equal(uploads.length, 1);
    });

    test(file + ' 快速回复框无论是否已初始化，都不会跟随其他编辑器写入', async t => {
        const { doc, count, bold } = forum(t, script, '<textarea>正文</textarea>');
        const first = doc.querySelector('textarea');
        const reply = doc.createElement('textarea');
        reply.id = 'spp-reply-textarea';
        reply.value = '引用';
        doc.querySelector('main').appendChild(reply);
        bold(first); // 新框已出现，MutationObserver 还未执行。
        assert.equal(reply.value, '引用');
        await tick();
        assert.equal(count(), 2);
        bold(reply);
        assert.equal(first.value, '[b]正文[/b]');
        assert.equal(reply.value, '[b]引用[/b]');
    });

    test(file + ' 只读、禁用和隐藏的字段不接收贴纸，状态变更时重新判断', async t => {
        const { doc, count, paste } = forum(t, script,
            '<textarea readonly></textarea><fieldset disabled><textarea></textarea></fieldset>' +
            '<textarea hidden></textarea><textarea style="display:none"></textarea>' +
            '<textarea disabled></textarea><textarea class="stickerpp-md-source"></textarea>' +
            '<textarea style="visibility:hidden"></textarea>');
        assert.equal(count(), 0);
        const fields = doc.querySelectorAll('textarea');
        fields[0].readOnly = false;
        doc.querySelector('fieldset').disabled = false;
        fields[2].hidden = false;
        fields[3].style.display = 'block';
        fields[4].disabled = false;
        await tick();
        assert.equal(count(), 5);
        fields[0].readOnly = true;
        fields[1].disabled = true;
        fields[2].hidden = true;
        fields[3].style.display = 'none';
        assert.equal(await paste(fields[1]), false);
        await tick();
        assert.equal(count(), 1);
        assert.equal(fields[4].previousElementSibling.className, 'stickerpp-container');
    });

    test(file + ' Markdown 源稿、富文本和预览随原字段移动，重置只处理当前表单', async t => {
        const { doc, window, count } = forum(t, script, '<form id="a"><textarea>原稿</textarea></form><form id="b"><textarea>备注</textarea></form>');
        const [a,b] = doc.forms;
        const area = a.querySelector('textarea');
        a.querySelector('.stickerpp-md-mode').click();
        const source = a.querySelector('.stickerpp-md-source');
        source.value = '**粗体**';
        source.dispatchEvent(new window.Event('input', { bubbles: true }));
        b.querySelector('.realeditclick').click();
        const rich = b.querySelector('.StickerPPHtmlEditer');
        rich.innerHTML = '<i>斜体</i>';
        rich.dispatchEvent(new window.Event('input', { bubbles: true }));
        await tick();
        assert.equal(count(), 2);
        b.appendChild(area);
        await tick();
        assert.equal(a.children.length, 0);
        assert.equal(b.querySelector('.stickerpp-md-source'), source);
        assert.equal(source.value, '**粗体**');
        assert.equal(area.value, '[b]粗体[/b]');
        assert.equal(b.querySelector('.stickerpp-md-mode:checked').closest('.stickerpp-container'), area.previousElementSibling);
        a.reset();
        await tick();
        assert.equal(area.value, '[b]粗体[/b]');
        assert.equal(b.querySelector('textarea').value, '[i]斜体[/i]');
        b.reset();
        await tick();
        assert.equal(area.value, '原稿');
        assert.equal(rich.textContent, '备注');
        assert.equal(count(), 2);
    });

    test(file + ' 上传倒序完成仍回到发起的编辑器，关闭弹窗后不写入替代字段', async t => {
        const { doc, uploads, paste } = forum(t, script, '<textarea></textarea><textarea></textarea>');
        const [a,b] = doc.querySelectorAll('textarea');
        const one = 'https://images.example/one.png', two = 'https://images.example/two.png';
        await paste(a);
        await paste(b);
        b.focus();
        uploads[1](two);
        uploads[0](one);
        assert.equal(a.value, '[img]' + one + '[/img]');
        assert.equal(b.value, '[img]' + two + '[/img]');
        await paste(b);
        const replacement = doc.createElement('textarea');
        b.replaceWith(replacement);
        await tick();
        uploads[2](one);
        assert.equal(replacement.value, '');
        assert.equal(b.value, '[img]' + two + '[/img]');
    });

    test(file + ' 复制整份表单不会留下重复的工具栏、控件编号和绑定', async t => {
        const { doc, count, bold } = forum(t, script, '<form><textarea>原文</textarea></form>');
        const first = doc.forms[0];
        const clone = first.cloneNode(true);
        first.after(clone);
        await tick();
        assert.equal(count(), 2);
        const ids = Array.from(doc.querySelectorAll('.stickerpp-container [id]'), node => node.id);
        assert.equal(ids.length, new Set(ids).size);
        bold(clone.querySelector('textarea'));
        assert.equal(clone.querySelector('textarea').value, '[b]原文[/b]');
        assert.equal(first.querySelector('textarea').value, '原文');
    });

    test(file + ' 富文本上传完成时在原选区插图，不夺走另一个框的光标', async t => {
        const { doc, paste, uploads } = forum(t, script, '<textarea>甲乙</textarea><textarea>丙丁</textarea>');
        for (const toggle of doc.querySelectorAll('.realeditclick')) toggle.click();
        const [first, second] = doc.querySelectorAll('.StickerPPHtmlEditer');
        const selection = doc.getSelection();
        first.focus();
        selection.collapse(first.firstChild, 1);
        await paste(first);
        second.focus();
        selection.collapse(second.firstChild, 1);
        uploads[0]('https://images.example/one.png');
        assert.equal(doc.querySelector('textarea').value, '甲[img]https://images.example/one.png[/img]乙');
        assert.equal(second.textContent, '丙丁');
        assert.equal(selection.anchorNode, second.firstChild);
        assert.equal(selection.anchorOffset, 1);
    });

    test(file + ' 原生编辑器稍后出现时只关联同表单正文，移除后还原其他编辑器', async t => {
        const { doc, count, paste, uploads } = forum(t, script, '<form><textarea>备注</textarea></form>');
        const form = doc.forms[0], note = form.querySelector('textarea');
        const frame = doc.createElement('iframe');
        frame.id = 'e_iframe';
        form.appendChild(frame);
        await tick();
        const field = doc.createElement('textarea');
        field.name = 'message';
        field.hidden = true;
        form.appendChild(field);
        await tick();
        assert.equal(count(), 2);
        note.setSelectionRange(2, 2);
        await paste(note);
        uploads[0]('https://images.example/note.png');
        assert.equal(note.value, '备注[img]https://images.example/note.png[/img]');
        assert.equal(frame.contentDocument.images.length, 0);
        await paste(field);
        uploads[1]('https://images.example/post.png');
        assert.equal(frame.contentDocument.images[0].src, 'https://images.example/post.png');
        frame.remove();
        await tick();
        assert.equal(count(), 1);
        assert.equal(await paste(field), false);
    });

    test(file + ' 移除编辑器只释放本栏的图片加载名额', async t => {
        const { doc, count } = forum(t, script, '<form><textarea></textarea></form><form><textarea></textarea></form>');
        const [first, second] = doc.forms;
        for (const form of [first, second]) form.querySelector('a[data-key="_S1"]').click();
        const loading = form => form.querySelectorAll('.stickerpp-tile[data-state="loading"] img[src]').length;
        assert.equal(loading(first), 6);
        assert.equal(loading(second), 0);
        first.remove();
        await tick();
        assert.equal(count(), 1);
        assert.equal(loading(second), 6);
    });
}
