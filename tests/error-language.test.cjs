// 运行实际发行脚本，模拟四种语言下的接口响应、网络失败、热切换和存储失败。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const { pack } = require('../scripts/fixtures/shop.cjs');
const read = file => readFileSync(join(__dirname, '..',file),'utf8');
const tags = ['zh-CN','zh-TW','ja','en'];
const catalogs = Object.fromEntries(tags.map(tag => [tag,JSON.parse(read('locales/'+tag+'.json'))]));
const tick = () => new Promise(setImmediate);
const foreign = '<strong>服务器原文</strong> https://private.example/hidden?token=not-for-display';

function page(t,script,tag='zh-CN',{ login, manager, corrupt } = {}) {
    const errors=[], pending=[], roots=[];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError',e=>errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form><textarea name="message">原始草稿</textarea></form>',{
        url:'https://forum.example/', runScripts:'outside-only', virtualConsole
    });
    const {window:w}=dom, doc=w.document, local=w.localStorage, $=jquery(w), ui=dialogs(w);
    t.after(() => { w.close(); assert.deepEqual(errors,[]); });
    Object.defineProperty(w.navigator,'languages',{value:[tag]});
    local.StickerConf = corrupt || JSON.stringify({language:tag,preloadImages:false,cacheImages:false});
    local.userimgst = '["https://images.example/1/1.png"]';
    if(login) local.logindata = JSON.stringify([123,'test-session']);
    if(manager) {
        w.GM_getValue = (_,fallback)=>fallback;
        w.GM_setValue = () => {};
        w.GM_listValues = () => [];
    }
    const attach = w.Element.prototype.attachShadow;
    w.Element.prototype.attachShadow = function (options) {
        const root = attach.call(this,options);
        if (options.mode === 'closed') roots.push(root);
        return root;
    };
    $.ajax = options => {
        const request = $.Deferred();
        pending.push({ request, options });
        return request;
    };
    script.runInContext(dom.getInternalVMContext());
    function change(language) {
        // 另一个标签页切换界面语言时，当前窗口可能正显示着错误。
        const key=local.getItem('StickersPP:guest:StickerConf')===null?'StickerConf':'StickersPP:guest:StickerConf';
        const oldValue=local.getItem(key);
        const newValue=JSON.stringify({...JSON.parse(oldValue),language});
        local.setItem(key,newValue);
        w.dispatchEvent(new w.StorageEvent('storage',{key,oldValue,newValue,storageArea:local}));
    }
    function next() {
        const job=pending.shift();
        assert.ok(job,'expected request');
        return job.request;
    }
    function upload() {
        const picker=doc.querySelector('.stickerpp-user-p');
        Object.defineProperty(picker,'files',{ configurable:true, value:[new w.File(['png'],'test.png',{type:'image/png'})] });
        picker.dispatchEvent(new w.Event('change',{bubbles:true}));
        return next();
    }
    return { w, doc, local, ui, pending, next, change, upload, privateView:()=>roots.at(-1).querySelector('dialog'),
        click:key=>doc.querySelector('.stickerpp-user-'+key).click() };
}

function expectMessage(text,language,...keys) {
    for (const key of keys) {
        const translation=catalogs[language][key];
        assert.ok(translation,language+' has no '+key);
        assert.ok(text.includes(translation), language+' '+key+' missing in '+text);
    }
    assert.doesNotMatch(text,/服务器原文|not-for-display|\{\w+\}|undefined|\[object Object\]|(?:error|dialog|common|shop)\.\w+/);
}

for(const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const script = new Script(read(file),{filename:file});
    test(file+' 四种语言的全部元数据、界面词条和参数可从发行脚本正确读取', t=>{
        const { w, change }=page(t,script);
        const source=read(file);
        const {version}=require('../package.json');
        assert.equal(source.match(/^\/\/ @version\s+(\S+)/m)[1],version);
        for (const tag of tags) {
            change(tag);
            for (const [key,template] of Object.entries(catalogs[tag])) {
                if (key.startsWith('meta.')) {
                    const header='// @'+key.slice(5)+':'+tag;
                    assert.equal(source.split('\n').find(line=>line.startsWith(header)).slice(header.length).trim(),template);
                    continue;
                }
                const params={version,count:2,id:17,code:429,number:3,name:'Sample $&',page:2,pages:8,
                    limit:'50 MB',email:'test@example.org',size:'0.5',site:'forum.example',mode:'Compact'};
                const expected=template.replace(/\{(\w+)\}/g,(_,name)=>{
                    assert.ok(Object.hasOwn(params,name),tag+' '+key+' 未测试参数 '+name);
                    return params[name];
                });
                assert.equal(w.tr(key,params),expected,tag+' '+key);
            }
        }
    });
    for(const tag of tags) {
        test(file+' '+tag+' 使用本地操作名、失败原因和错误码，未知信息不泄露',t=>{
            const { w }=page(t,script,tag);
            for (const [input,reason] of [
                [{xhr:{status:0},status:'timeout'},'error.timeout'],
                [{xhr:{status:0},status:'error'},'error.network'],
                [{xhr:{status:200},status:'parsererror'},'error.invalidReply'],
                [{xhr:{status:401}},'error.session'],
                [{xhr:{status:403}},'error.forbidden'],
                [{xhr:{status:404}},'error.notFound'],
                [{xhr:{status:413}},'error.requestSize'],
                [{xhr:{status:414}},'error.requestSize'],
                [{xhr:{status:429}},'error.rateLimit'],
                [{xhr:{status:500}},'error.unavailable'],
                [{xhr:{status:503,responseJSON:{msg:foreign}}},'error.unavailable'],
                [{xhr:{status:504}},'error.timeout'],
                [{data:{ret:403,msg:foreign}},'error.retry'],
                [{data:{ret:1101,msg:'Token已失效，请重新登录！'}},'error.session'],
                [{data:{ret:'5005',msg:'request rate limit exceeded'}},'error.rateLimit'],
                [{data:{code:foreign,message:foreign}},'error.retry'],
                [{data:null},'error.invalidReply']
            ]) {
                const text=w.uiText(w.requestProblem('shop.loadError',input));
                expectMessage(text,tag,'shop.loadError',reason);
                const status=input.xhr?.status;
                if (status>=400) assert.ok(text.includes('HTTP '+status));
                else if (input.data?.ret) {
                    assert.ok(text.includes(catalogs[tag]['error.apiCode'].replace('{code}',input.data.ret)));
                    assert.ok(!text.includes('HTTP '));
                }
            }
            const both=w.uiText(w.requestProblem('error.imageUpload',{xhr:{status:415,responseJSON:{ret:2108,msg:foreign}}}));
            expectMessage(both,tag,'error.imageUpload','error.fileType');
            assert.ok(both.includes('HTTP 415') && both.includes('2108'));
            Object.defineProperty(w.navigator,'onLine',{value:false});
            expectMessage(w.uiText(w.requestProblem('shop.loadError',{xhr:{status:0}})),tag,'shop.loadError','error.offline');
        });

        test(file+' '+tag+' 图床失败、云端错误和单个分组失败均保留原文与数据',async t=>{
            const { doc, ui, click, upload, next, local }=page(t,script,tag,{ login:true });
            const saved=local.userimgst, config=local.StickerConf;
            upload().resolve({status:false,message:'文件过大 '+foreign});
            expectMessage(ui.find('.notice-text').textContent,tag,'error.imageUpload','error.tooLarge');
            upload().reject({status:401},'error');
            const last=()=>Array.from(ui.root().querySelectorAll('.notice-text')).at(-1).textContent;
            expectMessage(last(),tag,'error.imageUpload','error.imageSession');
            upload().resolve(null);
            expectMessage(last(),tag,'error.imageUpload','error.invalidReply');
            assert.equal(doc.querySelector('textarea').value,'原始草稿');
            click('ctl');
            next().resolve({ret:8102,msg:foreign});
            expectMessage(ui.find('.error-box').textContent,tag,'error.restore','error.retry');
            assert.match(ui.find('.error-box').textContent,/8102/);
            ui.cancel('restore');
            click('ltc');
            ui.accept('upload');
            next().reject({status:0},'timeout');
            expectMessage(ui.find('.error-box').textContent,tag,'dialog.syncError','error.timeout');
            ui.cancel('upload');
            assert.equal(local.userimgst,saved);
            assert.equal(local.userimgstBeforeRestore,undefined);
            click('cfg');
            doc.querySelector('#writeable0').click();
            const ids=doc.querySelector('#olimglists0');
            ids.value='73';
            ids.dispatchEvent(new doc.defaultView.Event('blur'));
            next().reject({status:404},'error');
            await tick();
            expectMessage(last(),tag,'error.notFound');
            assert.ok(last().includes(catalogs[tag]['error.packLoad'].replace('{id}','73')));
            assert.equal(local.StickerConf,config);
        });

        test(file+' '+tag+' 账号注册、登录、会话验证和图片服务登录错误',t=>{
            const { click, ui, next, privateView, local }=page(t,script,tag);
            function submit(name) {
                click(name);
                const panel=privateView();
                const [user,pass,again]=panel.querySelectorAll('input');
                user.value='test@example.org';
                pass.value='synthetic';
                if (again) again.value=pass.value;
                panel.querySelector('[data-action=accept]').click();
                return panel;
            }
            const reg=submit('reg');
            next().resolve({ret:507,msg:'用户名已存在'});
            expectMessage(reg.querySelector('.error-box').textContent,tag,'dialog.registerError','error.nameTaken');
            reg.querySelector('[data-action=cancel]').click();
            const login=submit('log');
            next().reject({status:401},'error');
            expectMessage(login.querySelector('.error-box').textContent,tag,'dialog.loginError','error.credentials');
            login.querySelector('[data-action=cancel]').click();
            local.logindata=JSON.stringify([123,'test-session']);
            click('img');
            next().resolve({ret:503,msg:foreign});
            expectMessage(ui.find('.notice-text').textContent,tag,'dialog.checkLinkError','error.retry');
            click('img');
            next().resolve({ret:200,data:{}});
            ui.accept('confirm');
            const host=privateView();
            const [email,password]=host.querySelectorAll('input');
            email.value='test@example.org';
            password.value='synthetic';
            host.querySelector('[data-action=accept]').click();
            next().resolve({status:false,message:'Invalid credentials'});
            expectMessage(host.querySelector('.error-box').textContent,tag,'error.imageLogin','error.credentials');
            assert.equal(local.logindata,JSON.stringify([123,'test-session']));
        });
    }
    test(file+' 商店已显示的失败和提示热切换语言，保留错误码、搜索及重试入口',t=>{
        const { ui, click, next, change, pending }=page(t,script);
        click('oln');
        next().reject({status:429},'error');
        for(const tag of tags) {
            change(tag);
            const message=ui.find('.empty p').textContent;
            expectMessage(message,tag,'shop.loadError','error.rateLimit');
            assert.match(message,/HTTP 429/);
            assert.equal(ui.find('.empty button').textContent,catalogs[tag]['ui.retry']);
            assert.equal(ui.find('.search input').placeholder,catalogs[tag]['shop.searchPage']);
        }
        ui.click('.empty button');
        const group=pack(1);
        group.numend=[2];
        group.title='スタンプ A';
        next().resolve({ret:200,data:{total:401,page:1,items:[{id:1,title:group.title,content:group}]}});
        const cover=ui.find('.sticker-item-img');
        cover.querySelector('img').dispatchEvent(new cover.ownerDocument.defaultView.Event('error'));
        for (const term of ['１','ｽﾀﾝﾌﾟ Ａ','スタンプ a']) {
            ui.input(ui.find('.search input'),term);
            assert.equal(ui.find('.sticker-item').hidden,false);
            assert.equal(ui.find('.sticker-item-name').textContent,group.title);
        }
        ui.input(ui.find('.search input'),group.title);
        for(const tag of tags) {
            change(tag);
            assert.equal(ui.find('.sticker-item-img'),cover);
            assert.equal(cover.title,catalogs[tag]['ui.imageUnavailable']);
            assert.equal(ui.find('.search input').value,group.title);
            assert.equal(ui.find('.pack-count').textContent,catalogs[tag]['shop.countOne'].replace('{count}','1'));
            assert.equal(ui.find('.sr-only').textContent,catalogs[tag]['shop.resultsOne'].replace('{count}','1'));
            assert.equal(ui.find('[aria-current=page]').getAttribute('aria-label'),
                catalogs[tag]['shop.page'].replace('{page}','1').replace('{pages}','21'));
        }
        assert.equal(ui.find('.pack-count').textContent,'1 sticker');
        assert.equal(ui.find('.sr-only').textContent,'1 pack');
        assert.equal(pending.length,0);
    });

    test(file+' 账号错误保留焦点和输入，已显示的轻提示随语言更新',t=>{
        const { click, next, privateView, change, ui, upload, pending }=page(t,script);
        upload().reject({status:413},'error');
        const notice=ui.find('.notice-text');
        for (const tag of tags) {
            change(tag);
            expectMessage(notice.textContent,tag,'error.imageUpload','error.tooLarge');
            assert.equal(notice.parentElement.lang,tag);
            assert.equal(notice.parentElement.querySelector('button').title,catalogs[tag]['shop.close']);
        }
        click('log');
        const panel=privateView();
        const [username,password]=panel.querySelectorAll('input');
        username.value='name';
        password.value='abc';
        panel.querySelector('[data-action=accept]').click();
        const box=panel.querySelector('.error-box');
        for (const tag of tags) {
            change(tag);
            assert.equal(box.textContent,catalogs[tag]['dialog.passwordLength']);
            assert.equal(password.value,'abc');
            assert.equal(password.getAttribute('aria-errormessage'),box.id);
            assert.equal(panel.getRootNode().activeElement,password);
        }
        password.value='new-password';
        panel.querySelector('[data-action=accept]').click();
        next().resolve({ ret:772, msg:foreign });
        for (const tag of tags) {
            change(tag);
            expectMessage(box.textContent,tag,'dialog.loginError','error.retry');
            assert.match(box.textContent,/772/);
            assert.equal(username.value,'name');
            assert.equal(password.value,'new-password');
        }
        assert.equal(pending.length,0);
    });

    test(file+' Markdown 行内错误和表单校验提示始终同步，切换语言保留源稿',t=>{
        const { doc, w, change }=page(t,script);
        doc.querySelector('.stickerpp-md-mode').click();
        const source=doc.querySelector('.stickerpp-md-source');
        source.value='~~~\n[/code]\n~~~';
        source.dispatchEvent(new w.Event('input',{bubbles:true}));
        for (const tag of tags) {
            change(tag);
            const error=catalogs[tag]['convert.codeEnd'];
            assert.equal(doc.querySelector('.stickerpp-warning').textContent,error);
            assert.equal(source.validationMessage,error);
            assert.equal(source.value,'~~~\n[/code]\n~~~');
            assert.equal(doc.querySelector('form').checkValidity(),false);
        }
        source.value='**原文**';
        source.dispatchEvent(new w.Event('input',{bubbles:true}));
        assert.equal(source.validationMessage,'');
        assert.equal(doc.querySelector('textarea').value,'[b]原文[/b]');
    });

    test(file+' 账号验证失败与本地模式的提示区分展示，切换语言不重复验证',t=>{
        const a=page(t,script,'zh-CN',{ login:true,manager:true });
        const b=page(t,script,'zh-CN',{ login:true });
        const status=p=>p.doc.querySelector('.stickerpp-account-status').textContent;
        assert.equal(status(a),catalogs['zh-CN']['account.unverified']);
        a.next().reject({status:503},'error');
        a.click('ltc');
        for(const tag of tags){
            a.change(tag); b.change(tag);
            expectMessage(status(a),tag,'error.verify','error.unavailable');
            assert.equal(a.ui.find('.notice-text').textContent,status(a));
            assert.equal(status(b),catalogs[tag]['account.localOnly']);
            assert.equal(a.pending.length+b.pending.length,0);
        }
    });

    test(file+' 设置格式异常或写入失败时保留原值并显示本地化错误',t=>{
        const broken=page(t,script,'ja',{corrupt:'{invalid'});
        assert.equal(broken.local.StickerConf,'{invalid');
        assert.equal(broken.ui.find('.notice-text').textContent,catalogs.ja['error.configRead']);
        const { doc,w,local,ui }=page(t,script,'zh-TW');
        const original=local.StickerConf;
        const write=w.Storage.prototype.setItem;
        w.Storage.prototype.setItem=function(key,value) {
            if (key==='StickerConf') throw new w.DOMException('test quota','QuotaExceededError');
            return write.call(this,key,value);
        };
        const select=doc.querySelector('.stickerpp-language');
        select.value='en';
        select.dispatchEvent(new w.Event('change',{bubbles:true}));
        assert.equal(ui.find('.notice-text').textContent,catalogs['zh-TW']['error.configWrite']);
        assert.equal(local.StickerConf,original);
        assert.equal(select.value,'zh-TW');
    });

    test(file+' 切换语言不改动选中的错误链接，全角序号和中日文分隔符均可输入',t=>{
        const { ui, click, local, change }=page(t,script);
        click('c');
        const input=ui.find('textarea');
        const draft='https://images.example/猫，犬.png，https://images.example/2.gif\nbad.url';
        ui.input(input,draft);
        ui.accept('add');
        for(const tag of tags) {
            change(tag);
            assert.equal(ui.find('.error-box').textContent,catalogs[tag]['library.invalidAt'].replace('{number}','3'));
            assert.equal(input.value,draft);
            assert.equal(input.value.slice(input.selectionStart,input.selectionEnd),'bad.url');
        }
        ui.input(input,draft.replace('\nbad.url','、https://images.example/3.png'));
        ui.accept('add');
        assert.deepEqual(JSON.parse(local.userimgst).slice(1),[
            'https://images.example/猫，犬.png','https://images.example/2.gif','https://images.example/3.png'
        ]);
        click('d');
        ui.input(ui.find('input'),'０２');
        assert.equal(ui.find('.choice[aria-pressed="true"] .index').textContent,'2');
        ui.cancel('library');
    });

    test(file+' 全角在线组编号可识别，错误编号不发送请求，保存失败不留下半份配置',async t=>{
        const { ui, click, local, next, pending, w, doc }=page(t,script,'ja');
        click('cfg');
        doc.querySelector('#writeable0').click();
        const field=doc.querySelector('#olimglists0');
        const edit=value=>{
            field.value=value;
            field.dispatchEvent(new w.Event('blur'));
        };
        edit('-1.2');
        assert.equal(pending.length,0);
        assert.equal(ui.find('.notice-text').textContent,catalogs.ja['error.packIds']);
        edit('１，２、３');
        for(const id of [1,2,3]) next().resolve({ret:200,data:{content:pack(id)}});
        await tick();
        const conf=local.StickerConf, groups=local.onlineraws;
        assert.deepEqual(JSON.parse(conf).olimglists,[1,2,3]);
        const write=w.Storage.prototype.setItem;
        w.Storage.prototype.setItem=function(key,value) {
            if (key==='StickerConf') throw new w.DOMException('test quota','QuotaExceededError');
            return write.call(this,key,value);
        };
        edit('２、３');
        await tick();
        assert.equal(local.onlineraws,groups);
        assert.equal(local.StickerConf,conf);
        assert.equal(field.value,'1,2,3');
        assert.equal(ui.root().querySelector('.notice:last-child .notice-text').textContent,catalogs.ja['error.configWrite']);
    });
}
