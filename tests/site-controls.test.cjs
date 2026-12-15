// 用两份实际发行脚本模拟脚本管理器的菜单、跨页存储及无菜单的手机环境。
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {Script} = require('node:vm');
const {JSDOM, VirtualConsole} = require('jsdom');
const jquery = require('jquery');
const {dialogs} = require('./dialog-helpers.cjs');
const key = 'StickersPP:site-policy:v1';

function forum(t, script, url, gm, {silent = false, menu = true, storage = {}} = {}) {
    const errors = [], traffic = [], commands = new Map(), listeners = new Map();
    const virtualConsole = new VirtualConsole().on('jsdomError', e=>errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form><textarea name="message">回帖草稿</textarea></form>', {
        url, runScripts:'outside-only', virtualConsole
    });
    const w = dom.window, doc = w.document, ui = dialogs(w);
    t.after(()=>{w.close(); assert.deepEqual(errors,[]);});
    Object.defineProperty(w.navigator,'languages',{value:['zh-CN']});
    const $ = jquery(w);
    $.ajax = opts=>{ traffic.push(opts); return $.Deferred(); };
    Object.assign(w.localStorage,storage);
    if (!silent) w.localStorage.StickerConf = JSON.stringify({cacheImages:false,preloadImages:false,language:'zh-CN'});
    if (gm) {
        w.GM_getValue = (name,fallback)=>gm.has(name) ? structuredClone(gm.get(name)) : fallback;
        w.GM_setValue = (name,value)=>gm.set(name, structuredClone(value));
        w.GM_listValues = ()=>[...gm.keys()];
        w.GM_addValueChangeListener = (name,callback)=>listeners.set(name,callback);
    }
    let id = 0;
    if (menu) {
        w.GM_registerMenuCommand = (title,open)=>{commands.set(++id, {title,open}); return id;};
        w.GM_unregisterMenuCommand = id=>commands.delete(id);
    }
    const before = {...w.localStorage};
    script.runInContext(dom.getInternalVMContext());
    function open() {
        assert.equal(commands.size,1);
        [...commands.values()][0].open();
        assert.equal(ui.top().dataset.kind,'sites');
    }
    function choose(control,value) {
        const field = ui.top().querySelector('.site-'+control);
        field.value = value;
        field.dispatchEvent(new w.Event('change', {bubbles:true}));
    }
    return {w,doc,ui,open,choose,commands,traffic,listeners,before, find:s=>doc.querySelector(s)};
}

for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname,'..',file),'utf8'),{filename:file});
    const url = 'https://stage1st.com/2b/thread';
    test(file+' 默认关闭后仅启用指定网站，停用页不碰草稿与登录态，能从管理器恢复', t=>{
        const gm = new Map();
        const first = forum(t,script,url,gm);
        first.open();
        assert.equal(first.ui.find('.site-mode').value,'inherit');
        assert.equal(first.ui.find('.site-base').value,'full');
        first.choose('base','off');
        assert.match(first.ui.find('.site-info').textContent,/刷新/);
        first.choose('mode','compact');
        first.ui.accept('sites');
        assert.deepEqual(gm.get(key), {base:'off',sites:{'stage1st.com':'compact'}});
        assert.ok(first.find('.spp-compact'));
        assert.equal(first.find('[name=message]').value,'回帖草稿');
        const reload = forum(t,script,url+'?tid=3',gm);
        assert.ok(reload.find('.spp-compact'));
        const disabled = forum(t,script,'https://kf.example/thread',gm,{silent:true, storage:{
            logindata:JSON.stringify([23,'test-session']), userimgst:'[]'
        }});
        assert.deepEqual({...disabled.w.localStorage}, disabled.before);
        assert.deepEqual(disabled.traffic,[]);
        assert.equal(disabled.find('.stickerpp-container, #spp-preferences, #stickerppkanban, #stickerpp-ui'),null);
        disabled.open();
        assert.equal(disabled.ui.find('bdi').textContent,'kf.example');
        disabled.choose('mode','full');
        assert.match(disabled.ui.find('.site-info').textContent,/刷新/);
        disabled.ui.accept('sites');
        assert.equal(disabled.find('.stickerpp-container'),null);
        assert.deepEqual({...disabled.w.localStorage},disabled.before);
        const enabled = forum(t,script,'https://kf.example/',gm);
        assert.ok(enabled.find('.stickerpp-container'));
        assert.equal(enabled.find('.spp-compact'),null);
        assert.equal(gm.get(key).sites['stage1st.com'],'compact');
        enabled.open();
        enabled.choose('mode','inherit');
        enabled.ui.accept('sites');
        assert.equal(Object.hasOwn(gm.get(key).sites,'kf.example'),false);
        enabled.find('.spp-compact-toggle').click();
        assert.equal(Object.hasOwn(gm.get(key).sites,'kf.example'),false);
        assert.equal(enabled.find('[name=message]').value,'回帖草稿');
    });

    test(file+' 设置入口、跨页模式切换与写入失败不丢失其他站点的规则', t=>{
        const gm = new Map([[key,{base:'compact',sites:{'old.example':'off'}}]]);
        const f = forum(t,script,url,gm);
        assert.ok(f.find('.spp-compact'));
        f.find('.stickerpp-user-cfg').click();
        f.find('.spp-site-settings').click();
        assert.equal(f.ui.top().dataset.kind,'sites');
        f.choose('mode','full');
        gm.get(key).sites['elsewhere.example']='compact';
        f.ui.accept('sites');
        assert.equal(f.ui.top().dataset.kind,'settings');
        f.ui.close();
        assert.deepEqual(gm.get(key).sites,{'stage1st.com':'full','old.example':'off','elsewhere.example':'compact'});
        assert.equal(f.find('.spp-compact'),null);
        f.open();
        delete gm.get(key).sites['stage1st.com'];
        f.listeners.get(key)(key,null,gm.get(key),true);
        assert.ok(f.find('.spp-compact'));
        assert.equal(f.ui.find('.site-mode').value,'inherit');
        f.choose('mode','off');
        gm.get(key).base = 'full';
        f.listeners.get(key)(key,null,gm.get(key),true);
        assert.equal(f.ui.find('.site-base').value,'full');
        assert.equal(f.ui.find('.site-mode').value,'off');
        gm.get(key).base = 'compact';
        f.listeners.get(key)(key,null,gm.get(key),true);
        f.w.GM_setValue = ()=>{throw new Error('storage');};
        f.ui.accept('sites');
        assert.equal(f.ui.top().dataset.kind,'sites');
        assert.match(f.ui.find('.error-box').textContent,/设置未保存/);
        f.ui.cancel('sites');
        assert.ok(f.find('.spp-compact'));
        assert.equal(f.find('[name=message]').value,'回帖草稿');
        const lang = f.find('.stickerpp-language');
        lang.value='ja';
        lang.dispatchEvent(new f.w.Event('change',{bubbles:true}));
        assert.equal(f.commands.size,1);
        assert.match([...f.commands.values()][0].title,/サイト/);
    });

    test(file+' 无脚本菜单时可用键盘或手机网址片段恢复，不展示无法跨站保存的默认选项', t=>{
        const f = forum(t,script,url,null,{menu:false,storage:{[key]:'{damaged'}});
        f.w.dispatchEvent(new f.w.KeyboardEvent('keydown',{altKey:true, shiftKey:true, code:'KeyS',cancelable:true}));
        assert.equal(f.ui.top().dataset.kind,'sites');
        assert.equal(f.ui.find('.site-base'),null);
        f.choose('mode','off');
        f.ui.accept('sites');
        const next = forum(t,script,url+'#stickerspp-settings',null,{menu:false,storage:{...f.w.localStorage}});
        assert.equal(next.find('.stickerpp-container'),null);
        assert.equal(next.ui.top().dataset.kind,'sites');
        assert.equal(next.ui.find('.site-mode').value,'off');
        next.choose('mode','compact');
        next.ui.accept('sites');
        const enabled = forum(t,script,url,null,{menu:false,storage:{...next.w.localStorage}});
        assert.ok(enabled.find('.spp-compact'));
    });
}
