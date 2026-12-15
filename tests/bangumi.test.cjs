'use strict';
// 本地模拟 Bangumi 静态表单和动态楼中楼，不登录、下载图片或发布内容。
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {Script} = require('node:vm');
const {JSDOM, VirtualConsole} = require('jsdom');
const jquery = require('jquery');
const tick = () => new Promise(setImmediate);
const main = '<form id="ReplyForm" name="new_comment"><textarea name="content" id="content" class="reply"></textarea></form>';
const sub = '<div class="subreply_textarea"><form id="ReplysForm" name="new_comment">' +
    '<textarea id="content_42" name="content" class="reply sub_reply"></textarea></form></div>';

function page(t, script, path = 'bgm.tv/group/topic/42', body = main, initial) {
    const errors = [], console = new VirtualConsole();
    console.on('jsdomError', e => errors.push(e.message));
    const dom = new JSDOM('<!doctype html>' + body, { url:'https://' + path, runScripts:'outside-only', virtualConsole:console });
    const { window:w } = dom, doc = w.document;
    t.after(() => { w.close(); assert.deepEqual(errors, []); });
    const $ = jquery(w);
    $.ajax = () => { throw Error('意外联网'); };
    w.localStorage.StickerConf = JSON.stringify({cacheImages:false, preloadImages:false, showMascot:false});
    w.localStorage.userimgst = JSON.stringify(['https://images.example/mine.png', 'https://images.example/2.gif?size=1#num=8']);
    initial?.(w);
    script.runInContext(dom.getInternalVMContext());
    const find = s => doc.querySelector(s);
    const click = s => find(s).click();
    const type = (area, text) => {
        area.value = text;
        area.dispatchEvent(new w.Event('input',{bubbles:true}));
    };
    return {w, doc, find, click, type};
}

for (const name of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const source = readFileSync(join(__dirname,'..',name),'utf8');
    const script = new Script(source,{filename:name});
    test(name + ' Bangumi 仅匹配三个主站并识别发帖、编辑、话题与单集表单', t => {
        for (const [domain, route, form] of [
            ['bgm.tv','group/topic/1','ReplyForm'],
            ['bangumi.tv','subject/42/topic/new','newTopicForm'],
            ['chii.in','group/topic/42/edit','editTopicForm']
        ]) {
            assert.ok(source.includes('https://' + domain + '/*'));
            const {find} = page(t,script,domain + '/' + route,main.replace('ReplyForm', form));
            assert.ok(find('a[data-key=Bangumi]'));
        }
        const html = main.replace('ReplyForm','ModifyReplyForm') +
            '<form name="EpTsukkomiFrom" action="/subject/ep/10/new_reply"><textarea name="content"></textarea></form>';
        const {doc} = page(t,script,'bgm.tv/ep/10',html);
        assert.equal(doc.querySelectorAll('.stickerpp-container').length, 2);
        const fallback = main.replace(' id="ReplyForm"','') +
            '<form name="EpTsukkomiFrom" action="https://other.invalid/subject/ep/10/new_reply"><textarea name="content"></textarea></form>';
        assert.equal(page(t,script,'bangumi.tv/subject/topic/1',fallback).doc.querySelectorAll('.stickerpp-container').length,1);
        assert.equal(page(t,script,'bangumi.tv/settings',fallback).find('.stickerpp-container'),null);
        const foreign = main.replace('<form ', '<form action="https://other.invalid/send" ');
        assert.equal(page(t,script,'bgm.tv/group/topic/12',foreign).find('.stickerpp-container'),null);
    });

    test(name + ' Bangumi 未出现回复框时不读写账号与旧缓存，移除最后一个回复框后收起看板', async t => {
        const {w,doc,find} = page(t, script,'bgm.tv/subject/93','<main></main>',w=>{
            w.localStorage.clear();
            w.localStorage.Alertless='keep';
            w.localStorage.onlineraws='[]';
            w.sessionStorage.localSmile='keep';
            w.sessionStorage.OnlineSmile='keep';
        });
        assert.deepEqual({...w.localStorage},{Alertless:'keep',onlineraws:'[]'});
        assert.equal(find('#stickerpp-ui'),null);
        doc.body.insertAdjacentHTML('beforeend',main);
        await tick();
        assert.ok(find('a[data-key=Bangumi]'));
        assert.equal(find('#stickerppkanban').hidden,false);
        assert.ok(w.localStorage.StickerConf);
        assert.equal(w.localStorage.Alertless,'keep');
        assert.equal(w.localStorage.onlineraws,'[]');
        assert.deepEqual({...w.sessionStorage},{localSmile:'keep',OnlineSmile:'keep'});
        find('#ReplyForm').remove();
        await tick();
        assert.equal(find('#stickerppkanban').hidden,true);
        doc.body.insertAdjacentHTML('beforeend',main);
        await tick();
        assert.equal(find('#stickerppkanban').hidden,false);
    });

    test(name + ' Bangumi 跳过签名、私信、收藏、时间线及普通文本框，楼中楼动态加入与移除', async t => {
        const other = '<form><textarea name="signature"></textarea><textarea name="content"></textarea></form>' +
            '<form id="pmReplyForm"><textarea name="msg_body"></textarea></form>' +
            '<form id="collectBoxForm"><textarea id="comment" name="comment"></textarea></form>' +
            '<form id="tml_reply_form_1"><textarea name="content" id="content_1"></textarea></form>' +
            '<form id="ReplyForm"><textarea name="content" disabled></textarea></form>';
        const {doc, find, click} = page(t,script,'chii.in/rakuen/topic/group/2',other);
        assert.equal(find('.stickerpp-container'),null);
        assert.equal(find('#stickerppkanban'),null);
        doc.body.insertAdjacentHTML('beforeend',main + sub);
        await tick();
        assert.equal(doc.querySelectorAll('.stickerpp-container').length, 2);
        click('#ReplysForm a[data-key=Shortcut]');
        click('#ReplysForm [data-code="[s][/s]"]');
        assert.equal(find('#content_42').value,'[s][/s]');
        assert.equal(find('#content').value,'');
        find('.subreply_textarea').remove();
        await tick();
        assert.equal(doc.querySelectorAll('.stickerpp-container').length,1);
    });

    test(name + ' Bangumi 保留原生表情代码与普通图片直链，个人贴纸内部顺序号不会发帖', t => {
        const {w,find,click,doc} = page(t,script);
        click('a[data-key=Userimg]');
        const images = doc.querySelectorAll('[data-key="Userimg"] .stickerpp-smile');
        assert.equal(images[0].dataset.src,'https://images.example/mine.png');
        assert.equal(images[1].dataset.src,'https://images.example/2.gif?size=1#num=8');
        images[0].dispatchEvent(new w.Event('load'));
        images[0].click();
        assert.equal(find('#content').value,'[img]https://images.example/mine.png[/img]');
        assert.equal(JSON.parse(w.localStorage.userimgst)[0],'https://images.example/mine.png');
        click('a[data-key=Bangumi]');
        assert.equal(doc.querySelectorAll('[data-key=Bangumi] .stickerpp-smile').length,102);
        const first = find('[data-code="(bgm24)"]');
        assert.equal(first.dataset.src,'/img/smiles/tv/01.gif');
        first.dispatchEvent(new w.Event('load'));
        first.click();
        assert.equal(find('#content').value,'[img]https://images.example/mine.png[/img](bgm24)');
    });

    test(name + ' Bangumi 分次输入的表情能更新预览，富文本点击末项仍写回站内代码', t => {
        const {w,find,click,type} = page(t,script);
        type(find('#content'),'继续(bgm12');
        click('.stickerpp-preview-toggle');
        assert.equal(find('.stickerpp-rendered img'),null);
        type(find('#content'),'继续(bgm125)');
        click('.stickerpp-preview-toggle');
        click('.stickerpp-preview-toggle');
        assert.equal(find('.stickerpp-rendered img').getAttribute('src'),'/img/smiles/tv/102.gif');
        type(find('#content'),'');
        click('.realeditclick');
        click('a[data-key=Bangumi]');
        const last = find('[data-code="(bgm125)"]');
        const panel = last.closest('.stickerpp-image-panel');
        panel.scrollTop = 1200;
        panel.dispatchEvent(new w.Event('scroll'));
        for (const img of panel.querySelectorAll('img')) img.dispatchEvent(new w.Event('load'));
        last.click();
        assert.equal(find('.StickerPPHtmlEditer img').dataset.bgmCode,'(bgm125)');
        assert.equal(find('#content').value,'(bgm125)');
    });

    test(name + ' Bangumi 预览、富文本和 Markdown 之间往返保留表情、删除线、字号和遮罩', t => {
        const {w,find,click,type} = page(t,script);
        const text='[s]划掉[/s][mask]剧透[/mask][size=14]字号[/size](bgm38)';
        type(find('#content'),text);
        click('.stickerpp-preview-toggle');
        assert.equal(find('.stickerpp-rendered s').textContent,'划掉');
        assert.equal(find('.stickerpp-rendered [data-bb-tag=mask]').textContent,'剧透');
        assert.equal(find('.stickerpp-rendered [data-bb-tag=size]').style.fontSize,'14px');
        assert.equal(find('.stickerpp-rendered img').getAttribute('src'),'/img/smiles/tv/15.gif');
        click('.realeditclick');
        const root=find('.StickerPPHtmlEditer');
        root.append('继续');
        root.dispatchEvent(new w.Event('input',{bubbles:true}));
        assert.equal(find('#content').value,text+'继续');
        click('.spp-plain');
        type(find('#content'),'~~删除~~ (bgm38)');
        click('.stickerpp-md-mode');
        assert.equal(find('#content').value,'[s]删除[/s] (bgm38)');
        type(find('.stickerpp-md-source'),'# 标题');
        assert.equal(find('#content').value,'[size=32][b]标题[/b][/size]');
    });

    test(name + ' 非法编号、代码块、图片地址中的表情文本以及伪造标签不会被额外转换', t => {
        const {w} = page(t,script);
        const source='(bgm126) (bgm024) [code](bgm38)[/code] [img]https://images.example/(bgm38).gif[/img]';
        assert.equal(w.html2bb(w.bb2html(source)),source);
        assert.equal(w.html2bb('<img data-bgm-code="(bgm38)" src="https://images.example/not-smile.gif">'),
            '[img]https://images.example/not-smile.gif[/img]');
        assert.equal(w.html2bb('<img src="/img/smiles/tv/01.gif" data-bgm-code="(bgm24)[img]">'),
            '[img]/img/smiles/tv/01.gif[/img]');
        assert.equal(w.html2bb(w.bb2html('[size=0]x[/size][size=1000000]y[/size]')),'[size=0]x[/size][size=1000000]y[/size]');
    });

    test(name + ' 其他网站保留原有字号、删除线和用户图片编号，域名后缀不能误匹配',t=>{
        const {w,click,find} = page(t,script,'bgm.tv.example/group/topic/42');
        assert.equal(find('a[data-key=Bangumi]'),null);
        assert.equal(w.markdownToBBCode('~~划掉~~'),'[strike]划掉[/strike]');
        assert.equal(w.bb2html('(bgm38)[s]文字[/s]'),'(bgm38)[s]文字[/s]');
        assert.equal(w.html2bb('<s>x</s>'),'[strike]x[/strike]');
        click('a[data-key=Userimg]');
        assert.equal(find('.stickerpp-smile').dataset.src,'https://images.example/mine.png#num=1');
    });
}
