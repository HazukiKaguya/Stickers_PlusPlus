// 使用实际发布的脚本及其内置 Markdown 解析器，所有表单均在本地拦截。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');

function createPage(t, script, settings = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM('<!doctype html><form><textarea name="message" required></textarea><textarea name="other">备注</textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom;
    const $ = jquery(window);
    window.alert = () => {};
    window.localStorage.StickerConf = JSON.stringify(settings);
    window.localStorage.userimgst = JSON.stringify(['https://example.org/图 (2).png']);
    script.runInContext(dom.getInternalVMContext());
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    const first = selector => window.document.querySelector(selector);
    const form = first('form'), message = first('[name="message"]');
    const submitted = [];
    form.addEventListener('submit', e => {
        e.preventDefault();
        submitted.push(Array.from(new window.FormData(form).entries()));
    });
    function input(el, value) {
        el.value = value;
        el.dispatchEvent(new window.Event('input', { bubbles: true }));
    }
    return { window, $, first, message, form, submitted, input };
}

for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname, '..', file), 'utf8'), { filename: file });
    test(file + ' Markdown 到 BBCode 的样例经预览和回写后保持一致', t => {
        const { window } = createPage(t, script);
        for (const [md, bb] of [
            ['# 标题\n\n**粗体**、*斜体*、~~删除~~、<u>下划线</u>', '[size=6][b]标题[/b][/size]\n\n[b]粗体[/b]、[i]斜体[/i]、[strike]删除[/strike]、[u]下划线[/u]'],
            ['**a *b* c**  \n次行\n\n---\n尾', '[b]a [i]b[/i] c[/b]\n次行\n\n[hr]\n尾'],
            ['> 甲\n> > 乙\n\n正文', '[quote]甲\n[quote]乙[/quote][/quote]\n\n正文'],
            ['- 父\n  - 子\n- 末', '[list][*]父\n[list][*]子[/list][*]末[/list]'],
            ['1. 甲\n2. 乙', '[list=1][*]甲[*]乙[/list]'],
            ['- [x] 已选\n- [ ] 待办', '[list][*]☑ 已选[*]☐ 待办[/list]'],
            ['[**说明**](https://a.example/x_(1)?w=2&v=3#p)', '[url=https://a.example/x_(1)?w=2&v=3#p][b]说明[/b][/url]'],
            ['[![图](https://img.example/a.png?x=1&y=2)](https://a.example/)', '[url=https://a.example/][img]https://img.example/a.png?x=1&y=2[/img][/url]'],
            ['![图](<https://img.example/a b(1).png>)', '[img]https://img.example/a%20b(1).png[/img]'],
            ['图 ![](https://a.example/akarin (1).gif#num=5)', '图 [img]https://a.example/akarin%20(1).gif#num=5[/img]'],
            ['~~~\n![](https://a.example/akarin (1).gif)\n~~~', '[code]![](https://a.example/akarin (1).gif)[/code]'],
            ['[**索引**](https://a.example/?q[]=一)', '[url=https://a.example/?q%5B%5D=一][b]索引[/b][/url]'],
            ['a@example.org', '[email]a@example.org[/email]'],
            ['|头|项|\n|---|---|\n|甲|*乙*|', '[table][tr][td][b]头[/b][/td][td][b]项[/b][/td][/tr][tr][td]甲[/td][td][i]乙[/i][/td][/tr][/table]'],
            ['~~~js\n  **literal**\n<b>[b]A[/b]</b> &amp;\n~~~', '[code]  **literal**\n<b>[b]A[/b]</b> &amp;[/code]'],
            ['\x60**文字** <b>\x60', '[code]**文字** <b>[/code]'],
            ['\\*literal\\*', '*literal*'],
            ['[list][*]A[*]B[/list] **新** [upload=2][s:21]', '[list][*]A[*]B[/list] [b]新[/b] [upload=2][s:21]'],
            ['[code]\n**字面量**\n[/code]\n\n[img]https://a.example/p.png[/img]', '[code]\n**字面量**\n[/code]\n\n[img]https://a.example/p.png[/img]'],
            ['<div>A</div>\n\nB', 'A\n\nB'],
            ['文 <a href="https://a.example/">**链接**</a> <img src="https://i.example/a.png">', '文 [url=https://a.example/][b]链接[/b][/url] [img]https://i.example/a.png[/img]'],
            ['[可见文字](file:///tmp/note)', '可见文字'],
            ['[帮助](docs/help.html) ![封面](images/cover.png)', '[url=./docs/help.html]帮助[/url] [img]./images/cover.png[/img]'],
            ['[quote]https://example.org/[/quote]', '[quote]https://example.org/[/quote]'],
            ['日本語😺\n\n繁體中文\r\nEnglish', '日本語😺\n\n繁體中文\nEnglish']
        ]) {
            const result = window.markdownToBBCode(md);
            assert.equal(result, bb, md);
            const html = window.bb2html(result);
            assert.equal(window.html2bb(html), bb, '预览往返 ' + md);
        }
    });

    test(file + ' 可见 Markdown 原文与唯一提交字段分离，快捷提交与直接序列化一致', t => {
        const { window, first, form, message, submitted, input } = createPage(t, script);
        const toggle = first('.stickerpp-md-mode');
        const original = '原有 **文字**';
        message.value = original;
        toggle.click();
        const source = first('.stickerpp-md-source');
        assert.equal(source.value, original);
        assert.equal(message.value, '原有 [b]文字[/b]');
        assert.equal(first('.stickerpp-rendered b').textContent, '文字');
        source.focus();
        input(source, '**内容**\n> 引用');
        const expected = '[b]内容[/b]\n[quote]引用[/quote]';
        assert.equal(first('.stickerpp-bb-source').textContent, expected);
        assert.deepEqual(Array.from(new window.FormData(form).entries()), [['message', expected], ['other', '备注']]);
        form.requestSubmit();
        assert.equal(submitted.length, 1);
        assert.deepEqual(submitted[0], [['message', expected], ['other', '备注']]);
        assert.equal(source.value, '**内容**\n> 引用');
        toggle.click();
        assert.equal(message.value, expected);
        toggle.click();
        assert.equal(source.value, '**内容**\n> 引用');
        first('.stickerpp-md-restore').click();
        assert.equal(message.value, '**内容**\n> 引用');
        assert.equal(toggle.checked, false);
    });

    test(file + ' 普通 BBCode 稿件无修改不重写，开启 Markdown 后可转入富文本并编辑', t => {
        const { first, form, message, submitted } = createPage(t, script);
        const bb = '[B]原样[/B]\n  [unknown=7]字[/unknown] &amp;\n[code]**不转换**[/code]';
        message.value = bb;
        const visual = first('#realedit0');
        visual.click();
        visual.click();
        assert.equal(message.value, bb);
        message.value = '**文本**';
        first('.stickerpp-md-mode').click();
        visual.click();
        assert.equal(first('.stickerpp-md-mode').checked, false);
        first('#Htmleditarea0 b').textContent = '更新';
        form.requestSubmit();
        assert.equal(submitted[0][0][1], '[b]更新[/b]');
        visual.click();
        assert.equal(message.value, '[b]更新[/b]');
    });

    test(file + ' 转换失败不发送旧结果，用户可恢复并修正原文', t => {
        const { first, form, message, submitted, input } = createPage(t, script);
        message.value = '**old**';
        first('.stickerpp-md-mode').click();
        const source = first('.stickerpp-md-source'), draft = '~~~\n[/code]\n~~~';
        input(source, draft);
        form.requestSubmit();
        assert.equal(submitted.length, 0);
        assert.equal(message.value, '');
        assert.equal(source.value, draft);
        assert.equal(first('.stickerpp-warning').hidden, false);
        first('.stickerpp-md-restore').click();
        assert.equal(message.value, draft);
        first('.stickerpp-md-mode').click();
        input(source, '**fixed**');
        form.requestSubmit();
        assert.equal(submitted[0][0][1], '[b]fixed[/b]');
    });

    test(file + ' 原生 Markdown 保持原样，转换模式里的贴纸生成 BBCode，关闭后不改变站点偏好', t => {
        const { first, message, form, submitted, window } = createPage(t, script, { markdown: true });
        first('a[data-key="Userimg"]').click();
        first('img.stickerpp-smile').dispatchEvent(new window.Event('load'));
        first('img.stickerpp-smile').click();
        const image = 'https://example.org/图%20%282%29.png#num=1';
        form.requestSubmit();
        assert.equal(submitted[0][0][1], '![](' + image + ')');
        first('.stickerpp-md-mode').click();
        form.requestSubmit();
        assert.equal(submitted[1][0][1], '[img]' + image + '[/img]');
        assert.equal(JSON.parse(window.localStorage.StickerConf).markdown, true);
        assert.equal(message.value, submitted[1][0][1]);
    });

    test(file + ' 多重回复只切换正在使用的 Markdown 输入框', t => {
        const { window, first, form, message, input } = createPage(t, script);
        const reply = window.document.createElement('button');
        reply.type = 'button';
        reply.title = '多重回复';
        form.appendChild(reply);
        const note = first('[name="other"]');
        reply.addEventListener('click', () => { note.value += '[quote]论坛引用[/quote]'; });
        first('#realedit0').click();
        first('#spp-md-mode1').click();
        input(first('.stickerpp-md-source'), '**备注**');
        reply.click();
        assert.equal(first('#realedit0').checked, true);
        assert.equal(first('#spp-md-mode1').checked, false);
        assert.equal(message.value, '');
        assert.equal(note.value, '[b]备注[/b][quote]论坛引用[/quote]');
    });

    test(file + ' 快捷按钮保留已选文字', t => {
        const { first, message } = createPage(t, script);
        message.value = 'A文字B';
        message.setSelectionRange(1, 3);
        first('a[data-key="Shortcut"]').click();
        first('a[data-code="[b][/b]"]').click();
        assert.equal(message.value, 'A[b]文字[/b]B');
        message.value = 'A文字B';
        first('.stickerpp-md-mode').click();
        const source = first('.stickerpp-md-source');
        source.setSelectionRange(1, 3);
        first('a[data-key="Markdown"]').click();
        first('a[data-code="****"]').click();
        assert.equal(source.value, 'A**文字**B');
        assert.equal(message.value, 'A[b]文字[/b]B');
        for (const code of ['[]()', '![]()', '> ', '# ', '---']) {
            source.value = '文字';
            source.setSelectionRange(0, 2);
            const buttons = first('.stickerpp-smile-panel[data-key="Markdown"]').querySelectorAll('a');
            Array.from(buttons).find(button => button.dataset.code === code).click();
            assert.ok(message.value.includes('文字'), code);
        }
    });

    test(file + ' 原站追加引用、附件或清空表单时不会被旧稿覆盖', t => {
        const { window, first, message, form, submitted } = createPage(t, script);
        message.value = '初稿 **a**';
        first('.stickerpp-md-mode').click();
        message.value += '[quote]原站追加[/quote]';
        message.dispatchEvent(new window.Event('input', { bubbles: true }));
        form.requestSubmit();
        assert.equal(submitted[0][0][1], '初稿 [b]a[/b][quote]原站追加[/quote]');
        assert.equal(first('.stickerpp-previous pre').textContent, '初稿 **a**');
        assert.equal(first('.stickerpp-md-mode').checked, false);
        first('#realedit0').click();
        message.value += '[attachment=17]';
        first('#Htmleditarea0').dispatchEvent(new window.Event('input', { bubbles: true }));
        assert.match(message.value, /\[attachment=17\]$/);
        assert.equal(first('#realedit0').checked, false);
        first('.stickerpp-md-mode').click();
        message.value = '';
        message.dispatchEvent(new window.Event('change', { bubbles: true }));
        form.requestSubmit();
        assert.equal(submitted.length, 1);
        assert.equal(message.value, '');
    });

    test(file + ' 文末续写复用预览节点，换行、闭合标签和中段修改与完整解析一致', t => {
        const { window, first, message, form, input } = createPage(t, script);
        const toggle = first('.stickerpp-preview-toggle'), rendered = first('.stickerpp-rendered');
        let draft = '[b]标题[/b][url=https://example.org/?a=1&b=2]链接[/url][img]/a.png[/img]';
        message.value = draft;
        toggle.click();
        const image = rendered.querySelector('img');
        assert.ok(image);
        for (const suffix of ['<i>文字</i> & "引号"', ' 追加', '\n\n[quote]引用', '[/quote]', '\n']) {
            toggle.click();
            draft += suffix;
            input(message, draft);
            assert.equal(new window.FormData(form).get('message'), draft);
            toggle.click();
            const expected = window.document.createElement('div');
            expected.innerHTML = window.bb2html(draft, message);
            expected.querySelector('a').target = '_blank';
            expected.querySelector('a').rel = 'noopener noreferrer';
            assert.equal(rendered.innerHTML, expected.innerHTML);
            assert.equal(first('.stickerpp-bb-source').textContent, draft);
            if (!draft.includes('\n')) assert.equal(rendered.querySelector('img'), image);
        }
        toggle.click();
        input(message, draft.replace('标题', '新标题'));
        toggle.click();
        assert.equal(rendered.querySelector('b').textContent, '新标题');
    });

    test(file + ' 预览重新打开时重新读取论坛附件的当前地址', t => {
        const { window, first, message, input } = createPage(t, script);
        const toggle = first('.stickerpp-preview-toggle');
        const attachment = window.document.createElement('span');
        attachment.id = 'atturl_4';
        window.document.body.appendChild(attachment);
        message.value = '[attachment=4]';
        for (const [path, caption] of [['a.png', ''], ['b.png', '图注'], ['c.png', '图注']]) {
            attachment.textContent = 'https://images.example/' + path;
            input(message, '[attachment=4]' + caption);
            toggle.click();
            assert.equal(first('.stickerpp-rendered img').src, attachment.textContent);
            toggle.click();
        }
    });

    test(file + ' Markdown 与富文本一次输入仅写一次源码，提交无需等待预览', t => {
        const { window, first, input, form, submitted } = createPage(t, script);
        first('.stickerpp-md-mode').click();
        const output = first('.stickerpp-bb-source');
        const observer = new window.MutationObserver(() => {});
        observer.observe(output, { childList: true, characterData: true, subtree: true });
        input(first('.stickerpp-md-source'), '**更新**');
        assert.equal(observer.takeRecords().length, 1);
        assert.equal(output.textContent, '[b]更新[/b]');
        first('#realedit0').click();
        const editor = first('#Htmleditarea0');
        editor.innerHTML = '<b>标题</b><i style="color:rgb(1,2,3)">正文</i>';
        editor.dispatchEvent(new window.Event('input', { bubbles: true }));
        assert.equal(observer.takeRecords().length, 1);
        const expected = '[b]标题[/b][color=#010203][i]正文[/i][/color]';
        assert.equal(output.textContent, expected);
        form.requestSubmit();
        assert.equal(submitted[0][0][1], expected);
        const toggle = first('.stickerpp-preview-toggle');
        toggle.click();
        toggle.click();
        assert.equal(observer.takeRecords().length, 0);
        observer.disconnect();
    });
}
