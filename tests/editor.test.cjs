// 在仓库根目录安装开发依赖后运行 node tests/editor.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const {photoFixture} = require('./photo-helpers.cjs');

const url = 'https://images.example/preview.png';
const bbcode = `[img]${url}[/img]`;

function forum(t, source, html, { realedit = false, mobile = false, login, pageUrl = 'https://forum.example/', beforeInit } = {}) {
    const errors = [], uploads = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const { window } = new JSDOM('<!doctype html>' + html, {
        url: pageUrl, runScripts: 'outside-only', virtualConsole
    });
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    const $ = jquery(window);
    window.localStorage.StickerConf = JSON.stringify({ realedit });
    window.localStorage.userimgst = JSON.stringify([url]);
    if (login) window.localStorage.logindata = JSON.stringify(login);
    if (mobile) window.Info = { imgPath: 'images' };
    window.alert = () => {};
    $.ajax = options => {
        uploads.push(options);
        return $.Deferred().resolve({ status: true, data: { links: { url, bbcode } } });
    };
    if (beforeInit) beforeInit(window);
    window.eval(source);

    function selectFile(input, file = new window.File(['png'], 'p.png', { type: 'image/png' })) {
        Object.defineProperty(input, 'files', { value: [file] });
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
    }
    function sticker() {
        $('a[data-key="Userimg"]')[0].click();
        const image = $('.stickerpp-smile')[0];
        image.dispatchEvent(new window.Event('load'));
        image.click();
        return `[img]${image.src}[/img]`;
    }
    return { window, $, uploads, selectFile, sticker };
}

for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const source = readFileSync(join(__dirname, '..', filename), 'utf8');

    test(`${filename} 聚焦时提交回写当前表单的可视化草稿，其他表单和纯文本不受影响`, t => {
        const html = '<form id="post"><textarea name="message">旧稿</textarea><textarea name="note">备注</textarea></form>'
            + '<form id="other"><textarea>独立草稿</textarea></form>';
        const { window, $ } = forum(t, source, html);
        $('#realedit0')[0].click();
        $('#realedit2')[0].click();
        $('#Htmleditarea2').text('另一份修改');
        const editor = $('#Htmleditarea0')[0], form = $('#post')[0];
        editor.focus();
        editor.innerHTML = '新稿<b>粗体</b>';
        editor.dispatchEvent(new window.Event('input', { bubbles: true }));
        // 论坛有时绕过 submit，直接读取表单或发起 AJAX 请求。
        assert.equal($('#post textarea').val(), '新稿[b]粗体[/b]');
        assert.equal(new window.FormData(form).get('message'), '新稿[b]粗体[/b]');
        let submitted;
        form.addEventListener('submit', event => {
            event.preventDefault();
            submitted = new window.FormData(form);
        });
        form.requestSubmit();
        assert.equal(window.document.activeElement, editor);
        assert.equal(submitted.get('message'), '新稿[b]粗体[/b]');
        assert.equal(submitted.get('note'), '备注');
        assert.equal($('#other textarea').val(), '独立草稿');
    });

    test(`${filename} 长段落和对齐标记均能保留文字与格式`, t => {
        const { $ } = forum(t, source, '<textarea></textarea>', { realedit: true });
        const text = '长文本'.repeat(4000);
        $('#Htmleditarea0').html(`<div>${text}</div><div style="text-align: center;">居中</div><span>前[ALIGN=left]后[/ALIGN]</span>`);
        $('#realedit0')[0].click();
        assert.equal($('textarea').val(), text + '\n[align=center]居中[/align]\n前[ALIGN=left]后[/ALIGN]');
    });

    test(`${filename} KF 仅改写旧图源一次，保留无关、相对地址和懒加载图片`, t => {
        const legacy = [
            ['https://mistake.tech/emote/a.gif', 'https://sticker.inari.site/a.gif'],
            ['http://mistake.tech/emote/b.jpg', 'http://sticker.inari.site/b.jpg'],
            ['http://o6smnd6uw.bkt.clouddn.com/xds3/akari1.gif', 'https://sticker.inari.site/akarin/akarin1.gif'],
            ['http://o6smnd6uw.bkt.clouddn.com/xds/2233.png', 'https://sticker.inari.site/bili/2233.png'],
            ['http://o6smnd6uw.bkt.clouddn.com/lovelive/Lovelive2nd/1.png', 'https://sticker.inari.site/lovelive/Lovelive2nd/1.png'],
            ['http://smilell2.eclosionstudio.com/Small/Lovelive2nd.jpg', 'https://sticker.inari.site/lovelive/Lovelive2nd.jpg']
        ];
        const unchanged = ['/local.png', 'https://images.example/?url=https://mistake.tech/emote/1.gif', url];
        const html = '<section>' + [...legacy.map(([src]) => src), ...unchanged].map(src => `<img src="${src}">`).join('')
            + '<img data-src="/lazy.gif"></section>';
        let observer;
        const { $ } = forum(t, source, html, {
            pageUrl: 'https://kf.example/',
            beforeInit(window) {
                observer = new window.MutationObserver(() => {});
                observer.observe(window.document.querySelector('section'), { subtree: true, attributeFilter: ['src'] });
            }
        });
        assert.equal(observer.takeRecords().length, legacy.length);
        observer.disconnect();
        assert.deepEqual($('section img').get().map(img => img.getAttribute('src')), [...legacy.map(([, src]) => src), ...unchanged, null]);
    });

    test(`${filename} 缺少论坛接口时保留草稿标记，工具栏仍可用`, t => {
        const draft = '[attachment=17][upload=1][s:21]';
        const { $, sticker } = forum(t, source, `<textarea>${draft}</textarea>`);
        $('#realedit0')[0].click();
        $('#realedit0')[0].click();
        assert.equal($('textarea').val(), draft);
        $('textarea')[0].setSelectionRange(draft.length, draft.length);
        const code = sticker();
        assert.equal($('textarea').val(), draft + code);
    });

    test(`${filename} 两个文本框分别粘贴时只上传一次且只写入对应文本框`, async t => {
        const { window, $, uploads } = forum(t, source, '<textarea></textarea><textarea id="spp-reply-textarea"></textarea>');
        const photo = photoFixture(window);
        for (const [index, area] of $('textarea').get().entries()) {
            const file = new window.File(['png'], 'p.png', { type: 'image/png' });
            const event = new window.Event('paste', { bubbles: true, cancelable: true });
            event.clipboardData = { files: [file], items: [{ type: file.type, getAsFile: () => file }] };
            area.dispatchEvent(event);
            assert.equal(uploads.length,index);
            assert.equal(photo.encoded.length,index);
            await photo.finish();
            assert.deepEqual(photo.encoded[index],[2560,1280,'image/webp',.88]);
            assert.equal(uploads[index].data.get('file').type,'image/webp');
            assert.equal(uploads.length, index + 1);
            assert.deepEqual($('textarea').get().map(el => el.value), [bbcode, index ? bbcode : '']);
        }
    });

    test(`${filename} 原生 iframe 没有选区时仍能插入上传图片并保留原稿`, t => {
        for (const login of [null, [1, 'token'], [1, 'token', 'image-token']]) {
            for (const realedit of [false, true]) {
                const html = '<iframe id="e_iframe"></iframe><textarea></textarea>';
                const { $, uploads, selectFile } = forum(t, source, html, { login, realedit });
                const doc = $('iframe')[0].contentDocument;
                doc.body.textContent = '草稿';
                doc.getSelection().removeAllRanges();
                selectFile($('.stickerpp-user-p')[0]);
                assert.equal(uploads.length, 1);
                assert.deepEqual(Array.from(doc.images, image => image.src), [url]);
                assert.equal(doc.body.textContent, '草稿');
            }
        }
    });

    test(`${filename} 同一表单的辅助输入框与原生编辑器分别接收上传结果`, t => {
        const { $, selectFile } = forum(t, source, '<form><textarea>备注</textarea><iframe id="e_iframe"></iframe><textarea id="e_textarea"></textarea></form>');
        const doc = $('iframe')[0].contentDocument;
        $('textarea')[0].setSelectionRange(2, 2);
        selectFile($('.stickerpp-user-p')[0]);
        assert.equal($('textarea')[0].value, '备注' + bbcode);
        assert.equal(doc.images.length, 0);
        selectFile($('.stickerpp-user-p')[1]);
        assert.equal(doc.images[0].src, url);
        assert.equal($('#e_textarea').val(), '');
    });

    test(`${filename} 两个原生 iframe 分别接收贴纸和上传，普通回复框保持独立`, t => {
        const native = '<iframe name="iframe"></iframe><textarea name="message" hidden>提交字段</textarea>';
        const html = '<form>' + native + '</form><form>' + native + '</form><form><textarea>独立草稿</textarea></form>';
        const { $, uploads, selectFile, sticker } = forum(t, source, html);
        const [first, second] = $('iframe').get().map(frame => frame.contentDocument);
        assert.equal($('.stickerpp-container').length, 3);
        selectFile($('.stickerpp-user-p')[1]);
        assert.equal(uploads.length, 1);
        assert.equal(first.images.length, 0);
        assert.equal(second.images[0].src, url);
        sticker();
        assert.deepEqual(Array.from(first.images, el => el.src), [url + '#num=1']);
        assert.equal(second.images.length, 1);
        assert.deepEqual($('textarea').get().map(el => el.value), ['提交字段', '提交字段', '独立草稿']);
    });

    test(`${filename} KF 多个表单各自的上传按钮只打开本表单的文件选择器`, t => {
        for (const mobile of [false, true]) {
            const anchor = mobile ? '<button id="smileDropdownBtn" type="button"></button>'
                : '<input name="Submit" value="全站搜索"><input type="submit" name="Submit" value="发表">';
            const form = '<form><textarea></textarea>' + anchor + '</form>';
            const { $, selectFile, uploads } = forum(t, source, form + form, { mobile, pageUrl: 'https://kf.example/' });
            assert.equal($('.stickerpp-upload-extra').length, 2);
            $('.stickerpp-user-p').on('click', function (event) {
                event.preventDefault();
                selectFile(this);
            });
            for (const index of [1, 0]) {
                const current = $('form').eq(index);
                const button = current.find('.stickerpp-upload-extra');
                assert.equal(button.length, 1);
                assert.ok(button.prev().is(mobile ? '[id="smileDropdownBtn"]' : '[value="发表"]'));
                assert.equal(current.find('.stickerpp-user-t').css('display'), 'none');
                button[0].click();
                assert.deepEqual($('textarea').get().map(el => el.value), [index ? '' : bbcode, bbcode]);
            }
            assert.equal(uploads.length, 2);
        }
    });

    test(`${filename} KF 同一表单有两个回复框时保留各自的菜单上传入口`, t => {
        const html = '<form><textarea></textarea><textarea></textarea><input name="Submit" type="submit"></form>';
        const { $, selectFile, uploads } = forum(t, source, html, { pageUrl: 'https://kf.example/' });
        assert.equal($('.stickerpp-upload-extra').length, 0);
        const buttons = $('.stickerpp-user-t').get();
        assert.equal(buttons.length, 2);
        $('.stickerpp-user-p').on('click', function (event) {
            event.preventDefault();
            selectFile(this);
        });
        for (const [index, button] of buttons.entries()) {
            assert.notEqual($(button).css('display'), 'none');
            button.click();
            assert.deepEqual($('textarea').get().map(el => el.value), [bbcode, index ? bbcode : '']);
        }
        assert.equal(uploads.length, 2);
    });

    test(`${filename} 编辑模式各自独立，粘贴只更新当前可视化编辑器`, async t => {
        const { $, window, uploads } = forum(t, source, '<textarea>正文</textarea><textarea>备注</textarea>');
        const photo = photoFixture(window);
        $('#realedit0')[0].click();
        const editor = $('#Htmleditarea0')[0];
        const event = new window.Event('paste', { bubbles: true, cancelable: true });
        event.clipboardData = { files: [new window.File(['png'], 'p.png', { type: 'image/png' })] };
        editor.dispatchEvent(event);
        assert.equal(uploads.length,0);
        await photo.finish();
        assert.equal(uploads.length, 1);
        assert.equal(editor.querySelector('img').src, url);
        assert.equal($('textarea')[0].value, '正文' + bbcode);
        assert.equal($('textarea')[1].value, '备注');
        assert.notEqual($('textarea')[1].style.display, 'none');
    });

    test(`${filename} 同编号附件在各表单独立预览，无对应附件时不借用其他表单的图片`, t => {
        const html = ['a', 'b', ''].map(name => '<form><textarea>[attachment=1]</textarea>' +
            (name ? `<span id="atturl_1">https://images.example/${name}.png</span>` : '') + '</form>').join('');
        const { $ } = forum(t, source, html, {
            beforeInit(w) { w.getObj = id => w.document.getElementById(id); }
        });
        for (const button of $('.stickerpp-preview-toggle')) button.click();
        const previews = $('.stickerpp-rendered').get();
        assert.deepEqual(previews.map(el => el.querySelector('img')?.src),
            ['https://images.example/a.png', 'https://images.example/b.png', undefined]);
        assert.equal(previews[2].textContent, '[attachment=1]');
    });

    test(`${filename} 同编号本地上传只插入当前表单的文件，缺少上传控件时不跨表单`, t => {
        const field = '<input type="file" name="attachment_2">';
        const post = '<textarea></textarea><span id="att_span2"><button type="button" class="abtn">插入</button></span>';
        const html = [field, field, ''].map(input => '<form>' + post + input + '</form>').join('');
        const { $, window, selectFile } = forum(t, source, html, { realedit: true });
        window.URL.createObjectURL = file => 'blob:https://forum.example/' + file.name;
        for (const [index, input] of $('[name="attachment_2"]').get().entries()) {
            selectFile(input, new window.File(['png'], index + '.png', { type: 'image/png' }));
        }
        $('.StickerPPHtmlEditer')[0].focus();
        for (const button of $('.abtn').get().reverse()) button.click();
        assert.deepEqual($('textarea').get().map(el => el.value), ['[upload=2]', '[upload=2]', '']);
        assert.deepEqual($('.StickerPPHtmlEditer').get().map(el => el.querySelector('img')?.src),
            ['blob:https://forum.example/0.png', 'blob:https://forum.example/1.png', undefined]);
    });

    test(`${filename} 第二个附件插入当前编辑器并保留真实编号`, t => {
        for (const mobile of [false, true]) {
            const html = (mobile ? '<form><textarea>另一份草稿</textarea></form>' : '')
                + `<form id="post"><textarea></textarea><input type="file" ${mobile ? 'name' : 'id'}="attachment_2">
                    <span id="att_span2"><button type="button" class="abtn">插入</button></span></form>`;
            const { $, window, selectFile } = forum(t, source, html, { realedit: true, mobile });
            const editor = $('#post .StickerPPHtmlEditer')[0];
            editor.focus();
            const file = new window.File(['zip'], 'a.zip', { type: 'application/zip' });
            selectFile($('#attachment_2, [name="attachment_2"]')[0], file);
            $('.abtn')[0].click();
            editor.blur();
            assert.equal($('#post textarea').val(), '[upload=2]');
            if (mobile) assert.equal($('.StickerPPHtmlEditer')[0].textContent, '另一份草稿');
        }
    });

    test(`${filename} 目标就是回复框时贴纸只插入一次`, t => {
        const { $, sticker } = forum(t, source, '<textarea id="spp-reply-textarea"></textarea>');
        const code = sticker();
        assert.equal($('textarea').val(), code);
    });

    test(`${filename} 多重回复保留论坛内容，切回纯文本后可重新开启可视化编辑`, t => {
        for (const mobile of [false, true]) {
            const tag = mobile ? 'button' : 'a';
            const html = `<textarea>原稿</textarea><${tag} title="多重回复">回复</${tag}>`;
            const { $, window, sticker } = forum(t, source, html, { realedit: true, mobile });
            const toggle = $('#realedit0')[0], reply = $('[title="多重回复"]')[0];
            const area = $('textarea')[0], draft = '论坛插入的引用';
            reply.onclick = () => { area.value = draft; };
            reply.click();
            assert.equal(toggle.checked, false);
            assert.notEqual(area.style.display, 'none');
            assert.equal(area.value, draft);
            const code = sticker();
            assert.equal(area.value, draft + code);
            toggle.click();
            assert.equal(toggle.checked, true);
            assert.notEqual($('.StickerPPHtmlEditerP').css('display'), 'none');
            assert.equal($('.StickerPPHtmlEditer').text(), draft);
            assert.equal($('.StickerPPHtmlEditer img').length, 1);
            toggle.click();
            assert.equal(JSON.parse(window.localStorage.StickerConf).realedit, false);
            sticker();
            assert.equal(area.value, draft + code + code);
        }
    });

    test(`${filename} 更新地址与当前发行文件一致`, () => {
        const update = source.match(/^\/\/\s+@updateURL\s+(\S+)/m);
        assert.equal(update?.[1], `https://raw.githubusercontent.com/HazukiKaguya/Stickers_PlusPlus/master/${filename}`);
    });
}
