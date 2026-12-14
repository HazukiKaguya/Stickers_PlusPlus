'use strict';
// 只保留回帖控件所需的公开结构，测试不加载真实帖子和用户数据。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Script } = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const tick = () => new Promise(setImmediate);
const hint = '我也说一句';
const quick = '<form id="fastpostform"><ul class="fastpost"><li>' +
    '<input id="fastpostmessage" class="input grey" type="text" color="gray" name="message" value="' + hint + '"></li>' +
    '<li id="fastpostsubmitline" style="display:none"><input id="fastpostsubmit" type="button"></li></ul></form>';
const reply = '<button type="button" onclick="postreply(1)"><span id="floor">回复</span></button>' +
    '<form name="FORM"><input name="atc_title"><textarea name="atc_content" required>草稿</textarea></form>';
const picture = 'https://images.example/1.png';
function create(t, script, html, url = 'https://forum.example/simple/index.php?t1.html', config = {}) {
    const errors = [], virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM('<!doctype html>' + html, { url, runScripts: 'outside-only', virtualConsole });
    const { window } = dom, doc = window.document;
    t.after(() => { window.close(); assert.deepEqual(errors, []); });
    const $ = jquery(window);
    window.localStorage.StickerConf = JSON.stringify({ language: 'zh-CN', cacheImages: false, ...config });
    window.localStorage.userimgst = JSON.stringify([picture]);
    const find = selector => doc.querySelector(selector);
    const count = () => doc.querySelectorAll('.stickerpp-container').length;
    const click = selector => find(selector).click();
    doc.addEventListener('submit', e => { e.preventDefault(); errors.push('意外触发表单提交'); });
    script.runInContext(dom.getInternalVMContext());
    return { window, doc, $, find, count, click };
}
function enable(input) {
    input.addEventListener('focus', () => {
        if (input.getAttribute('color') !== 'gray') return;
        input.defaultValue = input.value = '';
        input.classList.remove('grey');
        input.setAttribute('color', 'black');
        input.form.querySelector('#fastpostsubmitline').style.display = 'block';
    });
    input.addEventListener('blur', () => {
        if (input.value) return;
        input.setAttribute('color', 'gray');
        input.classList.add('grey');
        input.value = input.defaultValue = hint;
    });
    input.focus();
}
for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const source = readFileSync(join(__dirname, '..', file), 'utf8');
    const script = new Script(source, { filename: file });

    test(file + ' 触屏快捷回复仅在原站开放后挂载，不改动游客提示、登录和搜索框', async t => {
        const { count, find, doc } = create(t, script, '<form><input type="search" name="message">' +
            '<input name="username"><input type="password"></form>' + quick);
        assert.equal(count(), 0);
        const input = find('#fastpostmessage');
        input.focus();
        input.blur();
        await tick();
        assert.equal(count(), 0);
        assert.equal(input.value, hint);
        assert.equal(find('#fastpostsubmitline').style.display, 'none');
        input.form.remove();
        doc.body.insertAdjacentHTML('beforeend', quick.replace('fastpostform','login').replace('display:none','display:block'));
        await tick();
        assert.equal(count(), 0);
    });

    test(file + ' 触屏版保留原生单行框、光标和序列化，连续插入不会把提示语发出去', async t => {
        const { doc, window, find, click, count } = create(t, script, quick,
            'https://stage1st.com/2b/forum.php?mobile=2&mod=viewthread', { realedit: true });
        const input = find('#fastpostmessage'), form = input.form;
        enable(input);
        await tick();
        assert.equal(count(), 1);
        assert.equal(find('.spp-modes').hidden, true);
        assert.equal(find('.realeditclick').checked, false);
        assert.equal(find('#fastpostmessage'), input);
        input.blur();
        await tick();
        assert.equal(input.value, hint);
        click('.stickerpp-preview-toggle');
        assert.equal(find('.stickerpp-bb-source').textContent, '');
        click('a[data-key="Userimg"]');
        const img = find('.stickerpp-smile');
        img.dispatchEvent(new window.Event('load'));
        img.click();
        const tag = '[img]' + picture + '#num=1[/img]';
        assert.equal(input.value, tag);
        input.value = '甲乙';
        input.setSelectionRange(1, 1);
        img.click();
        assert.equal(input.value, '甲' + tag + '乙');
        assert.equal(find('.stickerpp-bb-source').textContent, input.value);
        assert.deepEqual(Array.from(new window.FormData(form).entries()), [['message', input.value]]);
        assert.equal(doc.querySelectorAll('input[name=message]').length, 1);
        assert.match(source, /@include\s+https:\/\/stage1st\.com\/2b\/\*/);
    });

    test(file + ' 清空、禁用、重新开放和动态替换快捷回复后没有残留工具栏', async t => {
        const { find, doc, count } = create(t, script, quick + '<textarea name="note">备注</textarea>');
        const input = find('#fastpostmessage'), line = find('#fastpostsubmitline');
        assert.equal(count(), 1);
        enable(input);
        await tick();
        assert.equal(count(), 2);
        line.hidden = true;
        await tick();
        assert.equal(count(), 1);
        line.hidden = false;
        await tick();
        assert.equal(count(), 2);
        line.firstElementChild.disabled = true;
        await tick();
        assert.equal(count(), 1);
        line.firstElementChild.disabled = false;
        await tick();
        assert.equal(count(), 2);
        input.readOnly = true;
        await tick();
        assert.equal(count(), 1);
        input.readOnly = false;
        await tick();
        assert.equal(count(), 2);
        const clone = input.form.cloneNode(true);
        input.form.replaceWith(clone);
        await tick();
        assert.equal(count(), 2);
        assert.equal(clone.querySelectorAll('.stickerpp-menu').length, 1);
        assert.equal(doc.querySelector('[name=note]').value, '备注');
        clone.remove();
        await tick();
        assert.equal(count(), 1);
    });

    test(file + ' 原生单行框限制长度或模板产生换行时，保留原始草稿', async t => {
        const { window, find, click } = create(t, script, quick);
        const input = find('#fastpostmessage');
        enable(input);
        await tick();
        input.value = '现有正文';
        input.maxLength = 6;
        click('a[data-key="Userimg"]');
        const img = find('.stickerpp-smile');
        img.dispatchEvent(new window.Event('load'));
        img.click();
        assert.equal(input.value, '现有正文');
        input.removeAttribute('maxlength');
        input.setSelectionRange(0, input.value.length);
        click('a[data-key=Markdown]');
        click('a[data-code="---"]');
        assert.equal(input.value, '现有正文');
        assert.equal(find('#stickerpp-ui').shadowRoot.querySelectorAll('.notice').length, 2);
    });

    test(file + ' PHPWind 手机版点楼层回复由论坛改标题，焦点交还 Markdown 和富文本', t => {
        const { doc, find, click } = create(t, script, reply + '<form><textarea name="note">乙</textarea></form>');
        const raw = find('[name=atc_content]'), title = find('[name=atc_title]');
        find('#floor').parentElement.addEventListener('click', () => { title.value = '回复楼层'; raw.focus(); });
        for (const [control, visible] of [['.stickerpp-md-mode','.stickerpp-md-source'],['.realeditclick','.StickerPPHtmlEditer']]) {
            click(control);
            title.value = '';
            find('[name=note]').focus();
            click('#floor');
            assert.equal(doc.activeElement, find(visible));
            assert.equal(title.value, '回复楼层');
            assert.equal(raw.value, '草稿');
            assert.equal(find('[name=note]').value, '乙');
        }
    });

    test(file + ' 回帖按钮写入非引用内容时，保留原站结果和可复制的旧稿', t => {
        const { find, click, doc } = create(t, script, reply);
        const original = find('[name=atc_content]');
        click('.stickerpp-md-mode');
        find('#floor').parentElement.addEventListener('click', () => { original.value = '论坛恢复的内容'; });
        click('#floor');
        assert.equal(original.value, '论坛恢复的内容');
        assert.equal(doc.activeElement, original);
        assert.equal(find('.stickerpp-previous pre').textContent, '草稿');
    });

    test(file + ' 隐藏正文的必填校验能聚焦当前编辑区，补写后清除提示，原站校验保留', t => {
        const { find, click, doc, window } = create(t, script, reply.replace('草稿',''));
        const original = find('[name=atc_content]');
        for (const [toggle, field] of [['.stickerpp-md-mode','.stickerpp-md-source'],['.realeditclick','.StickerPPHtmlEditer']]) {
            original.value = '';
            click(toggle);
            const target = find(field);
            target.blur();
            const report = new window.Event('invalid', { cancelable: true });
            original.dispatchEvent(report);
            assert.ok(report.defaultPrevented && original.required);
            assert.equal(doc.activeElement, target);
            const ui = find('#stickerpp-ui').shadowRoot;
            assert.ok(ui.querySelector('.notice.error .copy-log'));
            if (target.localName === 'textarea') target.value = '正文';
            else target.textContent = '正文';
            target.dispatchEvent(new window.Event('input', { bubbles: true }));
            assert.equal(original.value, '正文');
            assert.equal(ui.querySelector('.notice.error'), null);
            click('.spp-plain');
            const plain = new window.Event('invalid', { cancelable: true });
            original.dispatchEvent(plain);
            assert.equal(plain.defaultPrevented, false);
        }
    });

    test(file + ' 绯月手机样式使用顶栏上传，不在快捷回复的提交按钮旁挤出第二行', t => {
        const { find, window } = create(t, script, '<link rel="stylesheet" href="/ys/phone_beautify.css">' +
            '<form class="k_fp"><textarea name="atc_content"></textarea><div class="k_fp_submit">' +
            '<input class="k_fp_btn" type="submit" name="Submit"></div></form>', 'https://www.99gal.com/read.php?tid=1');
        assert.equal(find('.stickerpp-upload-extra'), null);
        assert.notEqual(window.getComputedStyle(find('.stickerpp-user-t')).display, 'none');
        assert.equal(find('#stickerppkanban').style.width, '40.96px');
    });

    for (const mode of ['plain','markdown','visual']) {
        test(file + ' 绯月跨表单楼层回复保留 ' + mode + ' 草稿、编辑模式和引用，重复点击不叠加', t => {
            const html = '<form id="ratings"><a href="#" title="回复此楼" onclick="postreply(1)"><span id="floor">回复</span></a></form>' +
                '<form name="FORM"><textarea name="atc_content"></textarea></form><form><textarea name="note">其它</textarea></form>';
            const { find, doc, click, window } = create(t, script, html, 'https://www.365gal.com/read.php?tid=1');
            const raw = find('[name=atc_content]');
            const body = mode === 'plain' ? '论坛草稿' : '[b]论坛草稿[/b]';
            raw.value = mode === 'markdown' ? '**论坛草稿**' : body;
            const quote = '[quote]第 1 楼的 **字面星号** 和 [b]加粗[/b][/quote]\n';
            find('#floor').parentElement.addEventListener('click', event => {
                event.preventDefault();
                raw.value = quote;
                raw.dispatchEvent(new window.Event('input', { bubbles: true }));
                raw.focus();
            });
            if (mode === 'markdown') click('.stickerpp-md-mode');
            if (mode === 'visual') click('.realeditclick');
            const target = mode === 'visual' ? find('.StickerPPHtmlEditer') : mode === 'markdown' ? find('.stickerpp-md-source') : raw;
            if (mode !== 'visual') target.setSelectionRange(1, 2);
            find('[name=note]').focus();
            for (let i = 0; i < 2; i++) {
                click('#floor');
                assert.equal(raw.value, quote + body);
                assert.equal(doc.activeElement, target);
                assert.equal(find('.stickerpp-md-mode').checked, mode === 'markdown');
                assert.equal(find('.realeditclick').checked, mode === 'visual');
                if (mode !== 'visual') assert.deepEqual([target.selectionStart,target.selectionEnd], [quote.length+1,quote.length+2]);
                if (mode === 'markdown') assert.equal(target.value, quote + '**论坛草稿**');
                if (mode === 'visual') assert.equal(target.querySelectorAll('fieldset').length, 1);
            }
            if (mode === 'visual') target.append(doc.createTextNode('继续'));
            else target.value += mode === 'markdown' ? ' *继续*' : '继续';
            target.dispatchEvent(new window.Event('input', { bubbles: true }));
            assert.equal(raw.value, quote + body + (mode === 'markdown' ? ' [i]继续[/i]' : '继续'));
            assert.equal(new window.FormData(raw.form).get('atc_content'),raw.value);
            assert.equal(find('[name=note]').value, '其它');
        });
    }

    test(file + ' 站点已经合并草稿时仅保留一份，回复其它楼不会移除用户已有的引用', t => {
        const { find, click } = create(t, script, reply);
        const raw = find('[name=atc_content]');
        const a = '[quote]前一楼[/quote]\n', b = '[quote=楼层]后一楼[/quote]\n';
        let count = 0;
        find('#floor').parentElement.addEventListener('click', () => {
            raw.value = count++ ? b : a + raw.value;
        });
        click('#floor');
        assert.equal(raw.value,a+'草稿');
        click('#floor');
        assert.equal(raw.value,b+a+'草稿');
    });

    test(file + ' 转换失败时不让原站引用覆盖 Markdown 原文，也不改写标题', t => {
        const { find, click } = create(t, script, reply);
        let attempts = 0;
        const raw = find('[name=atc_content]');
        raw.value = '错误：' + String.fromCharCode(96) + '[/code]' + String.fromCharCode(96);
        const original = raw.value;
        click('.stickerpp-md-mode');
        find('#floor').parentElement.addEventListener('click', () => { attempts++; raw.value='[quote]新引用[/quote]'; });
        click('#floor');
        assert.equal(attempts,0);
        assert.equal(find('.stickerpp-md-source').value,original);
        assert.equal(find('.stickerpp-warning').hidden,false);
    });
}
