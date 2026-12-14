// 在仓库根目录运行 node tests/language.test.cjs。所有站点和浏览器偏好均为本地模拟。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const locales = ['zh-CN', 'zh-TW', 'ja', 'en'];
const messages = Object.fromEntries(locales.map(tag => [tag, JSON.parse(read('locales/' + tag + '.json'))]));

function forum(t, source, languages, saved = {}, html = '<textarea></textarea>') {
    const errors = [], virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const { window } = new JSDOM('<!doctype html>' + html, {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    Object.defineProperties(window.navigator, {
        languages: { value: languages }, language: { value: languages[0] }
    });
    const $ = jquery(window), local = window.localStorage;
    Object.assign(local, saved);
    const ui = dialogs(window);
    $.ajax = () => { throw new Error('语言切换不应发出网络请求'); };
    window.eval(source);
    function choose(tag) {
        $('.stickerpp-user-i')[0].click();
        $('.stickerpp-user-cfg')[0].click();
        const select = $('select.stickerpp-language')[0];
        assert.ok(select, '个性设置应提供语言选择器');
        select.value = tag;
        select.dispatchEvent(new window.Event('change', { bubbles: true }));
        assert.equal(JSON.parse(local.StickerConf).language, tag);
    }
    return { $, window, local, ui, choose };
}

for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const source = read(filename);

    test(`${filename} 按浏览器首选语言自动匹配，未匹配时回退到简体中文`, t => {
        const cases = [
            [['zh-TW'], 'zh-TW'], [['zh-HK'], 'zh-TW'], [['zh-MO'], 'zh-TW'], [['zh-Hant'], 'zh-TW'],
            [['ja-JP', 'en'], 'ja'], [['fr-FR', 'en-GB'], 'en'], [['zh-Hans', 'ja'], 'zh-CN'], [['fr-FR'], 'zh-CN']
        ];
        for (const [languages, tag] of cases) {
            const { $, ui } = forum(t, source, languages);
            assert.equal($('.stickerpp-user-y').val(), messages[tag]['toolbar.cloud'], languages.join(','));
            assert.equal(ui.find('.notice-text').textContent, messages[tag]['dialog.firstUse'] + '\n' + messages[tag]['dialog.firstPacks']);
        }
    });

    test(`${filename} 切换界面语言会同时更新多个工具栏并保留两种编辑模式的草稿`, t => {
        const { $, local, choose } = forum(t, source, ['ja'], {}, '<textarea>旧稿</textarea><textarea></textarea>');
        $('#realedit0')[0].click();
        $('#Htmleditarea0').html('草稿<b>未提交</b>');
        $('textarea')[1].value = '另一段 [b]BBCode[/b]';
        choose('en');
        assert.deepEqual($('.stickerpp-user-t').get().map(el => el.value), Array(2).fill(messages.en['toolbar.upload']));
        assert.deepEqual($('[data-edit="bold"]').get().map(el => el.title), Array(2).fill(messages.en['editor.bold']));
        assert.equal($('select.stickerpp-language').length, 1, '同一页面只需要一套共享设置');
        assert.equal($('select.stickerpp-language').val(), 'en');
        assert.deepEqual($('.stickerpp-container').get().map(el => el.lang), ['en','en']);
        assert.equal($('#realedit0').prop('checked'), true);
        assert.equal($('#Htmleditarea0').html(), '草稿<b>未提交</b>');
        assert.equal($('textarea')[1].value, '另一段 [b]BBCode[/b]');
        $('#realedit0')[0].click();
        assert.equal($('textarea')[0].value, '草稿[b]未提交[/b]');

        const reopened = forum(t, source, ['ja'], { ...local });
        assert.equal(reopened.$('.stickerpp-user-y').val(), messages.en['toolbar.cloud']);
        reopened.choose('auto');
        assert.equal(reopened.$('.stickerpp-user-y').val(), messages.ja['toolbar.cloud']);
    });

    test(`${filename} 手动切换后确认框显示当前语言和实际贴纸数`, t => {
        const { $, ui, choose } = forum(t, source, ['en'], {
            logindata: JSON.stringify([1, 'mock']),
            userimgst: JSON.stringify(['https://images.example/a.png', 'https://images.example/b.png'])
        });
        for (const tag of locales) {
            choose(tag);
            $('.stickerpp-user-y')[0].click();
            $('.stickerpp-user-ltc')[0].click();
            assert.equal(ui.top().querySelector('.message').textContent, messages[tag]['dialog.confirmUpload'].replace('{count}', '2'));
            ui.cancel('upload');
        }
    });

    test(`${filename} 切换语言不重建投稿表单，不清空已选文件或编辑区`, t => {
        const { $, window, ui, choose } = forum(t, source, ['zh-TW'], {
            logindata: JSON.stringify([1, 'mock'])
        });
        let requests = 0;
        $.ajax = () => {
            ++requests;
            return $.Deferred().resolve({ ret: 200, data: { is_login: true } });
        };
        $('.stickerpp-user-raw')[0].click();
        const archive = ui.find('input[type="file"]');
        const file = new window.File(['zip'], '猫.zip');
        Object.defineProperty(archive, 'files', { value: [file] });
        archive.dispatchEvent(new window.Event('change', { bubbles: true }));
        for (const tag of locales) {
            choose(tag);
            assert.equal(ui.find('input[type="file"]'), archive);
            assert.equal(archive.files[0], file);
            assert.equal(ui.find('.stickerpp-archive-name').textContent, file.name);
            assert.equal(ui.find('.stickerpp-choose-archive').textContent, messages[tag]['shop.chooseFile']);
            assert.equal(ui.find('.stickerpp-submission-guide h3').textContent, messages[tag]['shop.format']);
        }
        assert.equal(requests, 1);
    });

    test(`${filename} 语言改变只更新插件控件，不更改论坛内置标记及影音 BBCode`, t => {
        const draft = '[audio]https://example.test/t.ogg[/audio][video]https://example.test/v.mp4[/video]';
        const { $, choose } = forum(t, source, ['zh-CN'], {},
            '<a title="多重回复">多重回复</a><textarea>' + draft + '</textarea>');
        $('.stickerpp-preview-toggle')[0].click();
        const previewAudio = $('.stickerpp-rendered audio')[0];
        for (const tag of locales) {
            choose(tag);
            assert.equal($('.stickerpp-rendered audio')[0], previewAudio);
            assert.equal(previewAudio.textContent, messages[tag]['editor.audioFallback']);
            assert.equal($('.stickerpp-rendered video').text(), messages[tag]['editor.videoFallback']);
            assert.equal($('[data-edit="fontSize:7"]').attr('aria-label'), messages[tag]['editor.sizeXL']);
            $('#realedit0')[0].click();
            assert.equal($('#Htmleditarea0 audio').text(), messages[tag]['editor.audioFallback']);
            assert.equal($('#Htmleditarea0 video').text(), messages[tag]['editor.videoFallback']);
            $('a[title="多重回复"]')[0].click();
            assert.equal($('#realedit0')[0].checked, false);
            assert.equal($('textarea').val(), draft);
        }
    });

    test(`${filename} BBCode 标签只翻译显示文字，在线贴纸组和原始数据保持不变`, t => {
        const pack = {
            id: 7, name: '_Remote', title: '云同步', desc: '自定义贴图',
            cover: 'https://images.example/1.png', addr: '_RemoteList',
            numstart: [1], numend: [3], url1: ['https://images.example/'], url2: ['.png']
        };
        const onlineraws = JSON.stringify([pack]);
        const { $, local, choose } = forum(t, source, ['zh-CN'], {
            onlineraws, StickerConf: JSON.stringify({ olimglists: [7] })
        });
        for (const tag of locales) {
            choose(tag);
            const menu = $('a[data-key="_Remote"]');
            assert.equal(menu.text(), pack.title);
            assert.equal(menu.attr('title'), pack.desc);
            assert.equal(local.onlineraws, onlineraws);
            $('a[data-key="Shortcut"]')[0].click();
            const bold = $('.stickerpp-smile-text[data-code="[b][/b]"]');
            assert.equal(bold.text(), messages[tag]['menu.bold']);
            $('textarea').val('');
            bold[0].click();
            assert.equal($('textarea').val(), '[b][/b]');
        }
    });
}
