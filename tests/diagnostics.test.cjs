// 在隔离页面里操作真实按钮，剪贴板和所有请求都仅写入测试内存。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const tick = () => new Promise(setImmediate);
const marker = 'DO-NOT-COPY';
const read = path => readFileSync(join(__dirname,'..',path),'utf8');
const languages = ['zh-CN','zh-TW','ja','en'];
const words = Object.fromEntries(languages.map(tag=>[tag,JSON.parse(read('locales/'+tag+'.json'))]));

function fixture(t, script, {login=false,manager=false,clip=true}={}) {
    const errors = [], requests = [], copies = [], credentials = [], storageChanges = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', e=>errors.push(e.message));
    const dom = new JSDOM('<!DOCTYPE html><form><textarea name="message">DO-NOT-COPY draft</textarea></form>',{
        url:'https://private-forum.example/post?user=DO-NOT-COPY#secret',runScripts:'outside-only',virtualConsole
    });
    const {window:w}=dom, doc=w.document, local=w.localStorage, $=jquery(w);
    const ui=dialogs(w);
    const cf={language:'zh-CN',cacheImages:false,preloadImages:false,notauthed:true,
        onlineraw:'https://private-service.example/?key=DO-NOT-COPY&s=App.Sticker.'};
    local.StickerConf=JSON.stringify(cf);
    local.userimgst=JSON.stringify(['https://private-image.example/'+marker+'.png?secret=hidden']);
    if(login) local.logindata=JSON.stringify([78101513,marker+' session',marker+' bearer']);
    if(manager) {
        w.GM_getValue=(_,fallback)=>fallback;
        w.GM_setValue=()=>{};
        w.GM_listValues=()=>[];
    }
    w.GM_info={scriptHandler:'Tampermonkey',script:{name:marker},version:marker};
    Object.defineProperty(w.navigator,'userAgent',{value:marker+' Windows Chrome/120.0.0.3'});
    const clipboard = {writeText: async text=>{copies.push(text);}};
    if(clip) Object.defineProperty(w.navigator,'clipboard',{value:clipboard});
    const attach=w.Element.prototype.attachShadow;
    w.Element.prototype.attachShadow=function(options) {
        const root=attach.call(this,options);
        if(options.mode==='closed') credentials.push(root);
        return root;
    };
    $.ajax=options=>{
        const job=$.Deferred();
        job.abort=()=>job.reject({status:0},'abort');
        requests.push({job,options});
        return job;
    };
    t.after(()=>{w.close();assert.deepEqual(errors,[]);});
    script.runInContext(dom.getInternalVMContext());
    const write=w.Storage.prototype.setItem;
    w.Storage.prototype.setItem=function(k,v){storageChanges.push(k);return write.call(this,k,v);};
    const next=()=>requests.shift().job;
    const click=name=>doc.querySelector('.stickerpp-user-'+name).click();
    function language(tag){
        const selector=doc.querySelector('.stickerpp-language');
        selector.value=tag;
        selector.dispatchEvent(new w.Event('change',{bubbles:true}));
    }
    async function copy(element) {
        assert.ok(element && !element.hidden,'应有可用的复制按钮');
        const before=copies.length;
        element.click();
        await tick();
        assert.equal(copies.length, before+1);
        return parse(copies.at(-1));
    }
    function upload() {
        const picker=doc.querySelector('.stickerpp-user-p');
        Object.defineProperty(picker,'files',{configurable:true,value:[
            new w.File([marker+' bytes'],marker+'.png',{type:'image/png'})
        ]});
        picker.dispatchEvent(new w.Event('change',{bubbles:true}));
        return next();
    }
    return {w,doc,local,ui,requests,copies,credentials,clipboard,storageChanges,click,next,language,copy,upload};
}

function parse(text) {
    assert.doesNotMatch(text,/DO-NOT-COPY|78101513|private-forum|private-image|private-service|private-stack|private-token|authorization|https?:\/\//i);
    const log=JSON.parse(text);
    assert.equal(log.app,'Stickers PlusPlus');
    assert.equal(log.timeUTC,new Date(log.timeUTC).toISOString());
    return log;
}

for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const source=read(file), script=new Script(source,{filename:file});
    const version=source.match(/^\/\/ @version\s+(\S+)/m)[1];

    test(file+' 注册 400 区分重名、字段、限流和未知原因，日志不带服务端原文', async t=>{
        const f = fixture(t,script);
        f.click('reg');
        const dialog = f.credentials.at(-1).querySelector('dialog');
        const [user, password, repeat] = dialog.querySelectorAll('input');
        user.value = marker;
        password.value = repeat.value = marker;
        for (const [payload, reason] of [
            [{ret:400,msg:'非法请求：'+marker+'账号已注册'},'error.nameTaken'],
            [{ret:400,msg:marker+'帳號已存在'},'error.nameTaken'],
            [{ret:400,msg:'invalid parameter username '+marker},'error.registerUsername'],
            [{ret:400,msg:'非法请求：参数password长度不符合要求 '+marker},'error.registerPassword'],
            [{ret:400,msg:'暂时关闭注册 '+marker},'error.registrationClosed'],
            [{ret:400,msg:'请求过于频繁 '+marker},'error.rateLimit'],
            [{ret:200,data:{code:400,message:'username already taken '+marker}},'error.nameTaken'],
            [{ret:400,msg:marker},'error.registrationRejected']
        ]) {
            dialog.querySelector('[data-action=accept]').click();
            f.next().resolve(payload,'success',{status:200});
            const log = await f.copy(dialog.querySelector('.error-feedback .copy-log'));
            assert.equal(log.reason,reason);
            assert.equal(log.event,'dialog.registerError');
            assert.equal(log.source,'register');
            assert.equal(log.operation,'Register');
            assert.equal(log.httpStatus,200);
            assert.equal(log.apiCode,'400');
            assert.equal(log.failure,'api');
            assert.ok(log.summary.includes(words['zh-CN'][reason]));
            assert.doesNotMatch(dialog.querySelector('.error-box').textContent,/DO-NOT-COPY/);
        }
        assert.equal(f.local.logindata,undefined);
    });

    test(file+' 直接复制本次商店错误，脚本版本准确且重绘不改变事件快照',async t=>{
        const f=fixture(t,script), {click,ui,next,copy,copies,language}=f;
        click('oln');
        next().reject({status:429, responseJSON:{ret:7602, msg:marker},responseText:marker,headers:{token:marker}},'error');
        assert.deepEqual(copies,[]);
        assert.deepEqual(f.storageChanges,[]);
        const log=await copy(ui.find('.empty .copy-log'));
        assert.equal(log.version,version);
        assert.equal(log.event,'shop.loadError');
        assert.equal(log.reason,'error.rateLimit');
        assert.equal(log.operation,'GetListR');
        assert.equal(log.page,1);
        assert.equal(log.httpStatus,429);
        assert.equal(log.apiCode,'7602');
        assert.equal(log.transportStatus,'error');
        assert.equal(log.failure,'http');
        assert.equal(log.method,'POST');
        assert.equal(log.environment.browser,'Chrome 120');
        assert.equal(log.environment.manager,'Tampermonkey');
        assert.equal(log.environment.platform,'Windows');
        assert.equal(log.locale,'zh-CN');
        assert.ok(log.elapsedMs>=0);
        assert.equal(log.summary,ui.find('.empty p').textContent);
        for(const tag of [...languages.slice(1),languages[0]]){
            language(tag);
            const button=ui.find('.empty .copy-log');
            assert.equal(button.textContent,words[tag]['diagnostics.copy']);
            assert.deepEqual(await copy(button),log);
            assert.equal(button.textContent,words[tag]['diagnostics.copied']);
        }
        ui.close();
        click('diagnostics');
        assert.equal(ui.find('.log-picker').options.length,1);
        assert.equal(ui.find('.log-preview').value,copies[0]);
        assert.equal(f.requests.length,0);
    });

    test(file+' 上传和恢复失败分别复制，不能从输入框或响应中带出私密数据',async t=>{
        const f=fixture(t,script,{login:true});
        const {ui,click,copy,doc}=f;
        f.upload().reject({status:413, responseJSON:{ret:413, message:marker}},'error');
        f.upload().resolve({status:false, message:marker,code:marker},'success',{status:200});
        const buttons=ui.root().querySelectorAll('.notice .copy-log');
        assert.equal(buttons.length,2);
        const old=await copy(buttons[0]), latest=await copy(buttons[1]);
        assert.equal(old.source,'upload');
        assert.equal(old.operation,'upload');
        assert.equal(old.httpStatus,413);
        assert.equal(old.editor,'text');
        assert.equal(latest.httpStatus,200);
        assert.equal(latest.apiCode,undefined);
        assert.equal(latest.reason,'error.retry');
        click('ctl');
        f.next().resolve({ret:4007,msg:marker,data:{password:marker}},'success',{status:200});
        const restore=await copy(ui.find('.error-feedback .copy-log'));
        assert.equal(restore.event,'error.restore');
        assert.equal(restore.apiCode,'4007');
        assert.equal(restore.httpStatus,200);
        assert.equal(restore.failure,'api');
        assert.equal(restore.operation,'picsdata');
        assert.equal(doc.querySelector('textarea').value,marker+' draft');
        assert.equal(f.requests.length,0);
        assert.deepEqual(f.storageChanges,[]);
    });

    test(file+' 认证失败日志不包含密码、用户名、请求地址和会话参数',async t=>{
        const f=fixture(t,script);
        f.click('log');
        const dialog=f.credentials.at(-1).querySelector('dialog');
        const [name,password]=dialog.querySelectorAll('input');
        name.value=marker+'@example.org';
        password.value=marker;
        dialog.querySelector('[data-action="accept"]').click();
        assert.equal(f.requests[0].options.url.includes(marker),false);
        const fields=new URLSearchParams(f.requests[0].options.data);
        assert.equal(fields.get('username'),name.value);
        assert.equal(fields.get('password'),marker);
        f.next().reject({status:401,responseText:marker,responseJSON:{password:marker, msg:marker}},'error');
        assert.deepEqual(f.copies,[]);
        const result=await f.copy(dialog.querySelector('.error-feedback .copy-log'));
        assert.equal(result.event,'dialog.loginError');
        assert.equal(result.reason,'error.credentials');
        assert.equal(result.operation,'Login');
        assert.equal(result.source,'login');
        assert.equal(password.value,marker);
        dialog.querySelector('[data-action=cancel]').click();
        f.click('diagnostics');
        parse(f.ui.find('.log-preview').value);
        assert.deepEqual(f.storageChanges,[]);
    });

    test(file+' 无剪贴板或权限被拒绝时手动复制同一条，关闭后保留上层编辑',async t=>{
        for (const clip of [false,true]) {
            const f=fixture(t,script,{clip});
            const {ui,click,clipboard,doc}=f;
            let denied;
            clipboard.writeText=async text=>{denied=text;throw new Error(marker);};
            click('c');
            const input=ui.top().querySelector('textarea');
            ui.input(input,marker+' unknown input');
            ui.accept('add');
            ui.click('.error-feedback .copy-log');
            await tick();
            const manual=ui.top();
            assert.equal(manual.dataset.kind,'diagnostics');
            const output=manual.querySelector('.log-preview');
            assert.ok(output.readOnly);
            assert.equal(manual.querySelector('.log-manual').hidden,false);
            assert.deepEqual([output.selectionStart,output.selectionEnd],[0,output.value.length]);
            assert.equal(parse(output.value).event,'library.invalidAt');
            if (clip) assert.equal(output.value,denied);
            ui.click('.actions .copy-log');
            await tick();
            assert.equal(ui.top(),manual);
            ui.close();
            assert.equal(ui.top().dataset.kind,'add');
            assert.equal(input.value,marker+' unknown input');
            assert.equal(doc.querySelectorAll('.stickerpp-container').length,1);
        }
    });

    test(file+' 最近十条记录可选、可清空，取消和成功不写日志，刷新后无记录',async t=>{
        const f=fixture(t,script);
        const {ui,click,next}=f;
        click('oln');
        const request=next();
        ui.close();
        request.resolve({ret:400,msg:marker});
        click('diagnostics');
        assert.ok(ui.top().querySelector('[data-spp-text="diagnostics.empty"]'));
        ui.close();
        click('oln');
        for (let index=1;index<=13;index++) {
            next().resolve({ret:3000+index,msg:marker});
            ui.click('.empty .retry');
        }
        next().resolve({ret:200,data:{page:1,total:0,items:[]}});
        assert.equal(ui.find('.empty .copy-log'),null);
        ui.close();
        click('diagnostics');
        const picker=ui.find('.log-picker');
        assert.equal(picker.options.length,10);
        assert.equal(parse(ui.find('.log-preview').value).apiCode,'3013');
        picker.selectedIndex=9;
        picker.dispatchEvent(new f.w.Event('change'));
        const selected=parse(ui.find('.log-preview').value);
        assert.equal(selected.apiCode,'3004');
        assert.deepEqual(await f.copy(ui.top().querySelector('.actions .copy-log')),selected);
        ui.click('.danger-link');
        click('diagnostics');
        assert.equal(ui.find('.log-preview'),null);
        assert.deepEqual(f.storageChanges,[]);
        const fresh=fixture(t,script);
        fresh.click('diagnostics');
        assert.equal(fresh.ui.find('.log-preview'),null);
    });

    test(file+' Markdown 报错连续输入不重复记录且不会复制草稿，修复后复制入口消失',async t=>{
        const {ui,doc,click,copy}=fixture(t,script);
        doc.querySelector('.stickerpp-md-mode').click();
        const md=doc.querySelector('.stickerpp-md-source');
        for(let i=0;i<5;i++) ui.input(md,'~~~\n[/code] '+marker+' '+i+'\n~~~');
        const button=doc.querySelector('.stickerpp-warning + .stickerpp-copy-log');
        const data=await copy(button);
        assert.equal(data.event,'convert.codeEnd');
        assert.equal(data.editor,'markdown');
        assert.equal(data.source,'editor');
        assert.equal(data.exception,'Error');
        assert.equal(md.value,'~~~\n[/code] '+marker+' 4\n~~~');
        ui.input(md,'**'+marker+'**');
        assert.equal(doc.querySelector('.stickerpp-warning').hidden,true);
        assert.equal(doc.querySelector('textarea').value,'[b]'+marker+'[/b]');
        click('diagnostics');
        assert.equal(ui.find('.log-picker').options.length,1);
    });

    test(file+' 多张贴纸失败只生成一组摘要，不包含单张链接，原重试动作保持有效',async t=>{
        const f=fixture(t,script);
        const {doc,w,ui,copy}=f;
        doc.querySelector('a[data-key="KfSmile"]').click();
        const panel=doc.querySelector('.stickerpp-image-panel');
        for(let i=0;i<5;i++){
            const image=panel.querySelector('[data-state="loading"] img');
            image.dispatchEvent(new w.Event('error'));
        }
        const button=panel.nextElementSibling;
        assert.ok(button.matches('.stickerpp-copy-log'));
        const log=await copy(button);
        assert.equal(log.repeats,5);
        assert.equal(log.event,'diagnostics.imageFailed');
        assert.equal(log.group,'builtin');
        assert.equal(log.tile,5);
        assert.equal(log.cacheFallback,false);
        assert.ok(log.elapsedMs>=0);
        assert.equal(panel.querySelectorAll('[data-state=error]').length,5);
        doc.querySelector('a[data-key="Shortcut"]').click();
        assert.ok(!button.isConnected);
        doc.querySelector('a[data-key="KfSmile"]').click();
        assert.equal(panel.nextElementSibling,button);
        for(const tile of panel.querySelectorAll('[data-state="error"]')) tile.click();
        assert.ok(!button.isConnected);
        f.click('diagnostics');
        assert.equal(ui.find('.log-picker').options.length,1);
    });

    test(file+' 账号验证与分组失败可定位操作，重新打开菜单不产生额外记录',async t=>{
        const f=fixture(t,script,{login:true,manager:true});
        const {doc,ui,click,next,copy}=f;
        next().reject({status:0,responseText:marker},'timeout');
        const status=doc.querySelector('.stickerpp-account-status');
        const entry=await copy(status.nextElementSibling);
        assert.equal(entry.operation,'CheckSession');
        assert.equal(entry.transportStatus,'timeout');
        assert.equal(entry.failure,'network');
        assert.equal(entry.reason,'error.timeout');
        assert.equal(entry.httpStatus,0);
        click('ltc');
        assert.deepEqual(await copy(ui.find('.notice .copy-log')),entry);
        click('cfg');
        doc.querySelector('#writeable0').click();
        const field=doc.querySelector('#olimglists0');
        field.value='７３';
        field.dispatchEvent(new f.w.Event('blur'));
        next().reject({status:404,responseText:marker},'error');
        await tick();
        const pack=await copy(ui.find('.notice:last-child .copy-log'));
        assert.equal(pack.operation,'Get');
        assert.equal(pack.packId,73);
        click('diagnostics');
        assert.equal(ui.find('.log-picker').options.length,2);
    });

    test(file+' 存储异常只记录异常类型，不记录异常原文、堆栈和表单输入',async t=>{
        const f=fixture(t,script);
        const { w, ui, doc, copy }=f;
        const setter=w.Storage.prototype.setItem;
        let exception;
        w.Storage.prototype.setItem=function(key,value){
            if (key==='StickerConf') throw exception;
            return setter.call(this,key,value);
        };
        const select=doc.querySelector('.stickerpp-language');
        function change() {
            select.value='en';
            select.dispatchEvent(new w.Event('change',{bubbles:true}));
        }
        exception=new w.DOMException(marker,'QuotaExceededError');
        change();
        const first=await copy(ui.find('.notice .copy-log'));
        assert.equal(first.event,'error.configWrite');
        assert.equal(first.source,'settings');
        assert.equal(first.exception,'QuotaExceededError');
        exception={ name:marker, stack:'private-stack', message:marker };
        change();
        const second=await copy(ui.find('.notice .copy-log'));
        assert.equal(second.exception,undefined);
        assert.equal(select.value,'zh-CN');
        assert.equal(ui.root().querySelectorAll('.notice').length,1);
    });

    test(file+' 切换历史条目后，旧复制请求迟到不会覆盖新选择',async t=>{
        const f=fixture(t,script);
        const { clipboard, ui, click }=f;
        f.upload().reject({status:503},'error');
        f.upload().reject({status:415},'error');
        click('diagnostics');
        const picker=ui.find('.log-picker');
        let reject;
        clipboard.writeText=()=>new Promise((_,fail)=>{ reject=fail; });
        ui.click('.actions .copy-log');
        picker.selectedIndex=1;
        picker.dispatchEvent(new f.w.Event('change'));
        reject(new Error(marker));
        await tick();
        assert.ok(ui.find('.log-manual').hidden);
        assert.equal(parse(ui.find('.log-preview').value).httpStatus,503);
        clipboard.writeText=async()=>{throw new Error(marker);};
        ui.click('.actions .copy-log');
        await tick();
        assert.equal(ui.find('.log-manual').hidden,false);
        clipboard.writeText=async text=>{f.copies.push(text);};
        const selected=await f.copy(ui.top().querySelector('.actions .copy-log'));
        assert.equal(selected.httpStatus,503);
        assert.ok(ui.find('.log-manual').hidden);
    });
}
