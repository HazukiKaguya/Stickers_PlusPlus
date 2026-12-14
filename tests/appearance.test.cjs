'use strict';
// 校验发布脚本中的实际配色和两个独立 UI 树，所有颜色、站点与交互都在本机模拟。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Script } = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const tick = () => new Promise(setImmediate);
const systemDefault = { mode:'auto',accent:'#6745D7' };
function fixture(t, script, settings = {}) {
    const errors = [], virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError',e=>errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form><textarea name="message">**文字**</textarea></form>' +
        '<button id="external">论坛按钮</button>', {url:'https://forum.example/thread-123-1-1.html',
        runScripts:'outside-only',virtualConsole});
    const {window:w}=dom, doc=w.document;
    t.after(()=>{w.close();assert.deepEqual(errors,[])});
    const media=new w.EventTarget();
    media.matches=false;
    w.matchMedia=query=>query==='(prefers-color-scheme: dark)'?media:{matches:false};
    const $=jquery(w);
    $.ajax=()=>{throw Error('意外联网')};
    const closed=[];
    const attach=w.Element.prototype.attachShadow;
    w.Element.prototype.attachShadow=function(opts) {
        const root=attach.call(this,opts);
        if(opts.mode==='closed')closed.push(root);
        return root;
    };
    const ui=dialogs(w);
    w.localStorage.StickerConf=JSON.stringify({language:'zh-CN',...settings});
    script.runInContext(dom.getInternalVMContext());
    const el=s=>doc.querySelector(s);
    const click=s=>el(s).click();
    function select(name,value){click('input[name="spp-'+name+'"][value="'+value+'"]')}
    const press=(input,key)=>input.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,composed:true,cancelable:true}));
    const config=()=>JSON.parse(w.localStorage.StickerConf);
    const stored=data=>{
        w.localStorage.StickerConf=JSON.stringify(data);
        w.dispatchEvent(new w.StorageEvent('storage',{storageArea:w.localStorage,key:'StickerConf'}));
    };
    const dark=matches=>{ media.matches=matches;media.dispatchEvent(new w.Event('change')); };
    const settingsPanel=()=>{click('.stickerpp-user-cfg');click('#spp-tab-appearance')};
    return {w,doc,el,click,config,ui,press,select,stored,dark,settingsPanel,closed};
}
const tone=(n,key='main')=>n.style.getPropertyValue('--spp-'+key).toUpperCase();
function luminance(hex){
    assert.match(hex,/^#[0-9A-F]{6}$/i);
    const channels=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
    const [r,g,b]=channels.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){
    const x=luminance(a),y=luminance(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

for (const file of ['Stickerspp.user.js','Stickersppg.user.js']){
    const script=new Script(readFileSync(join(__dirname,'..',file),'utf8'),{filename:file});

    test(file+' 当前站点的设置优先，改通用外观只更新继承它的域名，恢复后重新跟随系统',t=>{
        const {click,config,select,settingsPanel,el,dark,ui}=fixture(t,script);
        const bar=el('.stickerpp-container');
        settingsPanel();
        assert.equal(el('input[name=spp-scope]:checked').value,'site');
        assert.equal(el('.spp-theme-reset').disabled,true);
        assert.equal(tone(bar),'#6745D7');
        dark(true);
        assert.equal(bar.dataset.sppTheme,'dark');
        select('mode','light');
        select('accent','#33489B');
        assert.deepEqual(config().siteThemes,{'forum.example':{mode:'light',accent:'#33489B'}});
        assert.equal(el('.spp-theme-reset').disabled,false);
        select('scope','default');
        select('accent','#C13765');
        assert.deepEqual(config().appearance,{mode:'auto',accent:'#C13765'});
        assert.equal(tone(bar),'#33489B');
        assert.equal(bar.dataset.sppTheme,'light');
        assert.equal(tone(ui.root().host),'#33489B');
        select('scope','site');
        click('.spp-theme-reset');
        assert.deepEqual(config().siteThemes,{});
        assert.equal(tone(bar),'#C13765');
        assert.equal(bar.dataset.sppTheme,'dark');
        select('scope','default');
        click('.spp-theme-reset');
        assert.deepEqual(config().appearance,systemDefault);
        dark(false);
        assert.equal(bar.dataset.sppTheme,'light');
        assert.equal(el('#external').getAttribute('style'),null);
    });

    test(file+' 自定义十六进制输入可预览、校验、撤回、失焦保存和用取色器修改',t=>{
        const {el,config,click,w,ui,select,settingsPanel,press}=fixture(t,script);
        settingsPanel();
        const hex=el('#spp-accent-hex'),bar=el('.stickerpp-container'),picker=el('#spp-accent-picker');
        const old=config();
        hex.focus();
        ui.input(hex,'#x99999');
        press(hex,'Enter');
        assert.deepEqual(config(),old);
        assert.ok(hex.matches('[aria-invalid=true]'));
        assert.equal(el('#spp-error-theme').hidden,false);
        ui.accept('settings');
        assert.ok(ui.top());
        press(hex,'Escape');
        assert.equal(hex.value,systemDefault.accent);
        assert.equal(hex.hasAttribute('aria-invalid'),false);
        ui.input(hex,'fa0');
        assert.equal(el('#spp-pref-appearance').style.getPropertyValue('--spp-sample'),'#FFAA00');
        assert.equal(tone(bar),systemDefault.accent);
        press(hex,'Enter');
        assert.equal(config().siteThemes['forum.example'].accent,'#FFAA00');
        ui.input(hex,'1A2b3c');
        hex.blur();
        assert.equal(tone(bar),'#1A2B3C');
        assert.equal(hex.value,'#1A2B3C');
        picker.value='#f0eedc';
        picker.dispatchEvent(new w.Event('input',{bubbles:true}));
        assert.equal(tone(bar),'#1A2B3C');
        picker.dispatchEvent(new w.Event('change',{bubbles:true}));
        assert.equal(tone(bar),'#F0EEDC');
        select('accent','#008174');
        assert.equal(picker.value,'#008174');
        click('#spp-tab-general');
        el('.stickerpp-language').value='en';
        el('.stickerpp-language').dispatchEvent(new w.Event('change',{bubbles:true}));
        assert.equal(el('.spp-accent-name').textContent,'Teal');
        assert.match(el('.spp-scope-help').textContent,/forum\.example/);
        assert.doesNotMatch(el('.spp-scope-help').textContent,/thread-123/);
    });

    test(file+' 系统深浅变化同步到预览、现有提示和封闭登录窗口，不丢失草稿或重建图片',async t=>{
        const {el,click,doc,w,dark,closed,stored,config}=fixture(t,script);
        click('.stickerpp-md-mode');
        const source=el('.stickerpp-md-source');
        assert.equal(el('[name=message]').value,'[b]文字[/b]');
        click('a[data-key=KfSmile]');
        const image=el('.stickerpp-tile');
        dark(true);
        assert.equal(el('.stickerpp-output').dataset.sppTheme,'dark');
        assert.equal(el('.stickerpp-tile'),image);
        click('.stickerpp-user-y');
        click('.stickerpp-user-log');
        const host=closed.at(-1)?.host;
        assert.ok(host);
        assert.equal(host.shadowRoot,null);
        assert.equal(host.dataset.sppTheme,'dark');
        dark(false);
        assert.equal(host.dataset.sppTheme,'light');
        stored({...config(),appearance:{mode:'dark',accent:'#008174'}});
        assert.equal(host.dataset.sppTheme,'dark');
        assert.equal(tone(host),'#008174');
        assert.equal(el('.stickerpp-md-source'),source);
        assert.equal(source.value,'**文字**');
        const second=doc.createElement('textarea');
        doc.body.append(second);
        await tick();
        assert.equal(tone(second.previousElementSibling),'#008174');
        assert.equal(second.nextElementSibling.dataset.sppTheme,'dark');
        assert.deepEqual(Array.from(new w.FormData(el('form')).keys()),['message']);
    });

    test(file+' 外观异常数据不会进入 CSS，未知域名键、格式错误和写入失败会安全回退',t=>{
        const {el,click,settingsPanel,w,config,select,ui}=fixture(t,script,{
            appearance:{mode:'inverted',accent:'url(https://example.org)'},
            siteThemes:{'forum.example':{mode:'none',accent:'var(--foo)'},'bad/key':{accent:'#123'},constructor:{mode:'light'}},
            markdown:true
        });
        settingsPanel();
        const bar=el('.stickerpp-container');
        assert.equal(tone(bar),systemDefault.accent);
        assert.equal(bar.dataset.sppTheme,'light');
        const before=config(),write=w.Storage.prototype.setItem;
        w.Storage.prototype.setItem=()=>{throw new Error('quota')};
        select('mode','dark');
        assert.deepEqual(config(),before);
        assert.equal(bar.dataset.sppTheme,'light');
        assert.equal(el('input[name=spp-mode]:checked').value,'auto');
        assert.equal(ui.top().querySelector('.spp-save-indicator span:last-child').dataset.sppText,'prefs.failed');
        w.Storage.prototype.setItem=write;
        select('mode','dark');
        assert.equal(config().markdown,true);
        assert.deepEqual(Object.keys(config().siteThemes),['forum.example']);
        assert.deepEqual(config().appearance,systemDefault);
        click('#spp-tab-advanced');
        click('.stickerpp-res-all');
        ui.cancel('confirm');
        assert.equal(bar.dataset.sppTheme,'dark');
        click('.stickerpp-res-all');
        ui.accept('confirm');
        assert.deepEqual(config().siteThemes,{});
        assert.deepEqual(config().appearance,systemDefault);
    });

    test(file+' 浅色、深色和极端自定义颜色均能读清操作文字、选中态和开关',t=>{
        const {el,stored}=fixture(t,script);
        const bar=el('.stickerpp-container');
        const choices=['#000000','#FFFFFF','#FFFF00','#777777','#FFEE33','#EEFFFF','#17232E','#0000FF','#FF0000',
            ...Array.from(el('.spp-swatches').querySelectorAll('input'),input=>input.value)];
        for (const mode of ['light','dark'])for(const accent of choices){
            stored({appearance:{mode,accent}});
            const ink=tone(bar,'on-main');
            assert.equal(tone(bar),accent);
            for(const k of ['main','hover'])assert.ok(contrast(ink,tone(bar,k))>=4.5,k+' '+accent);
            for(const bg of [mode==='light'?'#FFFFFF':'#222332',tone(bar,'wash')]){
                assert.ok(contrast(tone(bar,'accent'),bg)>=4.5,mode+' '+accent+' '+bg);
                assert.ok(contrast(tone(bar,'focus'),bg)>=3);
            }
            assert.ok(contrast(tone(bar,'control'),tone(bar,'on-control'))>=4.5);
        }
    });
}
