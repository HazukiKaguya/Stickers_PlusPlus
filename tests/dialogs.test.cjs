// 以公开入口操作两份完整脚本。测试同时覆盖 jsdom 没有 showModal 时的后备控件。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');
const { catalog, pack } = require('../scripts/fixtures/shop.cjs');

const stickers = Array.from({ length: 21 }, (_, i) => 'https://images.example/' + (i + 1) + '/1.png');
const account = [27, 'preset'];
const turn = () => new Promise(setImmediate);

function setup(t, script, signedIn = false) {
    const errors = [], pending = [], closed = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', e => errors.push(e.message));
    const dom = new JSDOM('<!doctype html><form><textarea>回复草稿</textarea></form>', {
        url: 'https://forum.example/', runScripts: 'outside-only', virtualConsole
    });
    const { window } = dom;
    const doc = window.document, local = window.localStorage;
    const ui = dialogs(window);
    const $ = jquery(window);
    const native = ['alert', 'confirm', 'prompt'];
    const functions = native.map(name => window[name] = () => { errors.push(name); });
    // 仅在离线测试中保留对测试环境生成的私密表单的引用。
    const attach = window.Element.prototype.attachShadow;
    window.Element.prototype.attachShadow = function (options) {
        const root = attach.call(this, options);
        if (options.mode === 'closed') closed.push(root);
        return root;
    };
    const credentials = () => closed.at(-1).querySelector('dialog');
    const gm = new Map([['pass', 'legacy-entry']]);
    window.GM_setValue = (key, value) => gm.set(key, value);
    window.GM_getValue = (key, fallback) => gm.has(key) ? gm.get(key) : fallback;
    window.GM_deleteValue = key => gm.delete(key);
    const draft = doc.querySelector('textarea');
    doc.querySelector('form').addEventListener('submit', e => { e.preventDefault(); errors.push('forum submit'); });
    local.StickerConf = JSON.stringify({ cacheImages: false, preloadImages: false, language: 'zh-CN' });
    local.userimgst = JSON.stringify(stickers);
    if (signedIn) local.logindata = JSON.stringify(account);
    $.ajax = options => {
        const request = $.Deferred();
        const call = { options, request, aborted: false };
        // abort 后仍允许模拟不可取消的迟到响应。
        request.abort = () => { call.aborted = true; };
        pending.push(call);
        return request;
    };
    script.runInContext(dom.getInternalVMContext());
    const click = name => doc.querySelector('.stickerpp-user-' + name).click();
    const key = (el, value, props) => el.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: value, bubbles: true, cancelable: true, ...props
    }));
    t.after(() => {
        assert.equal(doc.querySelectorAll('.stickerpp-container').length, 1);
        assert.equal(draft.value, '回复草稿');
        assert.deepEqual(native.map(name => window[name]), functions);
        window.close();
        assert.deepEqual(errors, []);
    });
    return { window, local, doc, ui, click, key, pending, credentials, gm };
}

for (const file of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const script = new Script(readFileSync(join(__dirname,'..',file),'utf8'), { filename:file });

    test(file+' 大页数分页按钮保持有界，搜索、查看预览与取消均不写入', t => {
        const { click, ui, local, pending } = setup(t,script);
        const before = local.StickerConf;
        click('oln');
        const payload = catalog(1, 500000);
        payload.data.items[0].title = '<em>测试</em>';
        payload.data.items.unshift({id:'bad', content:'{'});
        pending[0].request.resolve(payload);
        assert.equal(ui.top().querySelectorAll('.number').length, 5);
        assert.equal(ui.top().querySelectorAll('.sticker-item').length, 20);
        assert.equal(ui.find('.sticker-item-name').textContent, '<em>测试</em>');
        assert.equal(ui.find('.sticker-item-name em'), null);
        const search = ui.find('input[type=search]');
        const cover = ui.find('.sticker-item img');
        ui.input(search, '不存在的贴纸');
        assert.ok(ui.find('.empty'));
        ui.input(search, '测试');
        assert.equal(ui.top().querySelectorAll('.sticker-item:not([hidden])').length, 1);
        assert.equal(ui.find('.sticker-item img'),cover);
        ui.click('.sticker-item');
        assert.equal(ui.top().querySelectorAll('.examples img').length, 8);
        ui.cancel('detail');
        assert.equal(search.value, '测试');
        assert.equal(local.StickerConf, before);
        assert.equal(pending.length,1);
        ui.click('.StickerPP-pagination-item-button');
        assert.equal(new URL(pending[1].options.url).searchParams.get('page'),'2');
        pending[1].request.resolve(catalog(2,500000));
        assert.equal(ui.find('[aria-current="page"]').textContent,'2');
        assert.equal(ui.find('.sticker-item').dataset.id,'21');
    });

    test(file+' 关闭请求、迟到响应、空结果、失败重试和未审核仓库', t => {
        const { click, ui, pending, local } = setup(t,script);
        click('oln');
        ui.close();
        assert.ok(pending[0].aborted);
        click('oln');
        pending[1].request.reject();
        assert.ok(ui.find('.empty .button'));
        ui.click('.empty .button');
        pending[2].request.resolve(catalog(1,0));
        assert.ok(ui.find('.empty'));
        pending[0].request.resolve(catalog());
        assert.equal(ui.find('.sticker-item'), null);
        ui.close();
        local.StickerConf = JSON.stringify({ ...JSON.parse(local.StickerConf), notauthed: true });
        click('oln');
        assert.match(pending[3].options.url, /GetListR&/);
        pending[3].request.resolve({ret:400, msg:'<strong>未加载</strong>'});
        assert.match(ui.find('.empty p').textContent, /无法加载贴纸商店.*400/);
        assert.doesNotMatch(ui.find('.empty p').textContent, /<strong>|未加载/);
        assert.equal(ui.find('.empty strong'), null);
        ui.click('.empty .button');
        pending[4].request.resolve(catalog());
        assert.ok(ui.find('.sticker-item'));
    });

    test(file+' 启用前其他标签页同样选中该组时不反向停用，仓库变化时不混入旧组', t => {
        const { click, ui, local, pending } = setup(t,script);
        click('oln');
        pending[0].request.resolve(catalog());
        ui.click('.sticker-item');
        const conf = JSON.parse(local.StickerConf);
        local.StickerConf = JSON.stringify({ ...conf, olimglists: [3,1] });
        local.onlineraws = JSON.stringify([pack(3), pack(1)]);
        ui.accept('detail');
        assert.deepEqual(JSON.parse(local.StickerConf).olimglists,[3,1]);
        ui.click('.sticker-item[data-id="2"]');
        local.StickerConf = JSON.stringify({ ...conf, onlineraw:'https://another.example/?s=App.Sticker.', olimglists:[] });
        local.removeItem('onlineraws');
        ui.accept('detail');
        assert.deepEqual(JSON.parse(local.StickerConf).olimglists,[]);
        assert.equal(local.getItem('onlineraws'),null);
        assert.ok(pending[1].options.url.startsWith('https://another.example/'));
    });

    test(file+' 清空需明确选择，Esc、遮罩和关闭只取消当前层，滚动状态和焦点恢复', t => {
        const { doc, ui, click, key, local } = setup(t,script);
        doc.documentElement.style.setProperty('overflow','scroll','important');
        const trigger = doc.querySelector('.stickerpp-user-d');
        trigger.focus();
        click('d');
        ui.click('[data-action=clear]');
        key(ui.top(), 'Escape', {isComposing:true});
        assert.equal(ui.top().dataset.kind, 'confirm');
        key(ui.top(), 'Escape');
        assert.equal(ui.top().dataset.kind, 'library');
        ui.click('[data-action="clear"]');
        Array.from(ui.root().querySelectorAll('.shade')).at(-1).click();
        assert.equal(ui.top().dataset.kind, 'library');
        assert.equal(doc.documentElement.style.overflow, 'hidden');
        ui.close();
        assert.equal(doc.documentElement.style.overflow, 'scroll');
        assert.equal(doc.documentElement.style.getPropertyPriority('overflow'), 'important');
        assert.equal(doc.activeElement, trigger);
        assert.deepEqual(JSON.parse(local.userimgst), stickers);
        click('d');
        ui.click('[data-action="clear"]');
        ui.accept('confirm');
        assert.equal(local.getItem('userimgst'), null);
    });

    test(file+' 缩略图分页和手动序号互通，确认期间有变更就保留最新列表', t => {
        const { ui, click, local } = setup(t,script);
        click('u');
        assert.equal(ui.top().querySelectorAll('.choice').length,18);
        ui.click('.library-tools button:last-child');
        assert.equal(ui.top().querySelectorAll('.choice').length,3);
        ui.click('.choice:last-child');
        const [index,url] = ui.top().querySelectorAll('input');
        assert.equal(index.value, '21');
        assert.equal(url.value, stickers[20]);
        ui.input(index,'03');
        assert.equal(ui.find('.choice[aria-pressed=true] .index').textContent, '3');
        assert.equal(url.value,stickers[2]);
        ui.input(url,'https://images.example/9/8.png');
        ui.accept('library');
        ui.cancel('confirm');
        assert.equal(url.value,'https://images.example/9/8.png');
        ui.accept('library');
        local.userimgst = '[]';
        ui.accept('confirm');
        assert.equal(local.userimgst, '[]');
        assert.equal(ui.top().querySelector('.error-box').hidden, false);
    });

    test(file+' 批量添加支持换行、半角逗号和链接内的逗号，无效数据不部分保存', async t => {
        const { ui, click, local, doc, window } = setup(t,script);
        click('c');
        const area = ui.find('textarea');
        ui.input(area, 'https://images.example/a.jpg\ninvalid');
        ui.accept('add');
        assert.equal(area.getAttribute('aria-invalid'), 'true');
        assert.deepEqual(JSON.parse(local.userimgst), stickers);
        ui.input(area, 'https://images.example/a,b.png?size=80,60, https://img.example/b.jpg\nimages.example/c.webp\nTest/001.png');
        await turn();
        assert.equal(doc.querySelectorAll('textarea').length, 1);
        ui.accept('add');
        const expected = [...stickers, 'https://images.example/a,b.png?size=80,60', 'https://img.example/b.jpg',
            'https://images.example/c.webp', 'https://sticker.inari.site/usr/Test/001.png'];
        assert.deepEqual(JSON.parse(local.userimgst), expected);
        doc.querySelector('a[data-key=Userimg]').click();
        assert.equal(doc.querySelectorAll('.stickerpp-smile').length, expected.length);
        let copy, allow = false;
        Object.defineProperty(window.navigator, 'clipboard', {value: {
            async writeText(value) {
                if (!allow) throw new Error('denied');
                copy = value;
            }
        }});
        click('r');
        ui.accept('export');
        await turn();
        assert.equal(ui.top().querySelector('.error-box').hidden, false);
        const text = ui.find('textarea');
        assert.equal(text.selectionEnd,text.value.length);
        allow = true;
        ui.accept('export');
        await turn();
        assert.equal(copy,expected.join(','));
        assert.equal(ui.top(),undefined);
    });

    test(file+' 注册只返回 ID 时明确提示登录，密码不回填，请求地址不含账号与密码', t => {
        const { credentials, click, pending, local, gm } = setup(t,script);
        click('reg');
        const reg = credentials();
        const [user, pass, repeat] = reg.querySelectorAll('input');
        const value = '甲+& %=', secret = 'ab+&=%# 中';
        user.value = value;
        pass.value = repeat.value = secret;
        function check(index, method) {
            const {options} = pending[index];
            assert.equal(options.type, 'POST');
            assert.equal(options.global, false);
            assert.ok(options.url.endsWith('.' + method));
            assert.deepEqual([...new URLSearchParams(options.data)], [['username',value],['password',secret]]);
            assert.ok(!/[?&](?:username|password)=/.test(options.url));
        }
        reg.querySelector('[data-action=accept]').click();
        check(0, 'Register');
        reg.querySelector('.switch-login').click();
        assert.equal(credentials(), reg);
        pending[0].request.resolve({ret:'200', data:{user_id:'52'}}, 'success', {status:200});
        assert.equal(pass.value, '');
        assert.equal(repeat.value, '');
        assert.equal(pending.length, 1);
        assert.equal(local.logindata, undefined);
        assert.equal(gm.has('sppuid'), false);
        assert.equal(gm.has('spptoken'), false);
        const login = credentials();
        assert.equal(login.dataset.kind, 'login');
        assert.match(login.querySelector('.signup-success').textContent,/已创建/);
        const [username, password] = login.querySelectorAll('input');
        assert.equal(username.value, value);
        assert.equal(password.value, '');
        password.value = secret;
        login.querySelector('[data-action=accept]').click();
        check(1, 'Login');
        pending[1].request.resolve({ret:200, data:{is_login:true,user_id:52,token:'mock'}});
        assert.deepEqual(JSON.parse(local.logindata),[52,'mock']);
        assert.equal(gm.get('pass'),'legacy-entry');
    });

    test(file+' 不完整、异常或明确拒绝的注册响应不建立会话，转登录只带用户名', t => {
        const { credentials, click, pending, local, gm } = setup(t,script);
        click('reg');
        const reg = credentials();
        const [user, pass, repeat] = reg.querySelectorAll('input');
        user.value = 'participant';
        pass.value = repeat.value = 'example-23';
        const cases = [{}, {user_id:0}, {user_id:[2]}, {user_id:'invalid'}, {code:400,user_id:5},
            {code:400,user_id:5,token:'mock'}, {user_id:5,token:[]}, {user_id:5,token:'  '}];
        for (const data of cases) {
            reg.querySelector('[data-action=accept]').click();
            pending.at(-1).request.resolve({ret:200, data});
            assert.equal(credentials(), reg);
            assert.equal(reg.querySelector('.error-box').hidden, false);
            assert.equal(local.logindata, undefined);
            assert.equal(gm.has('sppuid'), false);
        }
        reg.querySelector('.switch-login').click();
        const login = credentials();
        assert.equal(login.dataset.kind,'login');
        assert.equal(login.querySelector('.signup-success'),null);
        assert.deepEqual([...login.querySelectorAll('input')].map(el=>el.value), ['participant','']);
        assert.equal(pass.value + repeat.value, '');
        assert.equal(pending.length, cases.length);
    });

    test(file+' 手动登录与注册使用密文输入，关闭后迟到结果无效，成功时仅更新令牌和用户名', t => {
        const { credentials, click, pending, local, doc, gm, ui } = setup(t,script);
        click('log');
        const login = credentials();
        const [name, pass] = login.querySelectorAll('input');
        assert.equal(pass.type,'password');
        assert.equal(pass.value,'');
        assert.equal(doc.querySelector('input[type=password]'),null);
        assert.equal(login.getRootNode().host.shadowRoot,null);
        name.value='demo';
        pass.value='x';
        login.querySelector('[data-action="accept"]').click();
        assert.equal(pending.length,0);
        pass.value='example-1';
        login.querySelector('[data-action="accept"]').click();
        login.querySelector('[data-action="cancel"]').click();
        assert.equal(pass.value,'');
        assert.ok(pending[0].aborted);
        pending[0].request.resolve({ret:200,data:{user_id:1,is_login:true,token:'late'}});
        assert.equal(local.logindata,undefined);
        click('reg');
        const register = credentials();
        const [user,password,repeat] = register.querySelectorAll('input');
        const send = register.querySelector('[data-action="accept"]');
        assert.equal(repeat.type,'password');
        user.value='test-user';
        password.value='example-2';
        repeat.value='mismatch';
        send.click();
        assert.equal(pending.length,1);
        assert.equal(repeat.getAttribute('aria-invalid'),'true');
        repeat.value=password.value;
        send.click();
        send.click();
        assert.equal(pending.length,2);
        pending[1].request.resolve({ret:200,data:{user_id:2,token:'mock'}});
        assert.equal(password.value,'');
        assert.deepEqual(JSON.parse(local.logindata),[2,'mock']);
        assert.equal(gm.get('pass'),'legacy-entry');
        assert.equal(gm.get('user'),'test-user');
        ui.cancel('confirm');
        click('out');
        ui.cancel('logout');
        assert.equal(gm.get('sppuid'),2);
        click('out');
        ui.click('input[type="checkbox"]');
        ui.accept('logout');
        assert.equal(gm.has('sppuid'),false);
        assert.equal(gm.has('pass'),false);
        assert.equal(local.logindata,undefined);
    });

    test(file+' 图床绑定表单保留会话检查，密码不放入 DOM 属性，重复点击只提交一次', t => {
        const { click, pending, ui, credentials, local } = setup(t,script,true);
        click('img');
        click('img');
        assert.equal(pending.length, 1);
        pending[0].request.resolve({ ret:200, data:{} });
        ui.accept('confirm');
        const panel = credentials();
        const [email,pass] = panel.querySelectorAll('input');
        const accept = panel.querySelector('[data-action="accept"]');
        email.value='a';
        accept.click();
        assert.equal(pending.length,1);
        email.value='test@example.org';
        pass.value='test password';
        assert.ok(!panel.innerHTML.includes('test password'));
        accept.click();
        accept.click();
        assert.equal(pending.length,2);
        assert.equal(JSON.parse(pending[1].options.data).email,'test@example.org');
        pending[1].request.resolve({status:true,data:{token:'cdn'}});
        assert.equal(pending.length,3);
        local.logindata=JSON.stringify([40,'different']);
        pending[2].request.resolve({ret:200});
        assert.deepEqual(JSON.parse(local.logindata),[40,'different']);
        assert.equal(panel.querySelector('.error-box').hidden,false);
    });

    test(file+' 云端确认期间修改本地列表或切换登录账号时阻止写入', t => {
        const { click, local, ui, pending } = setup(t,script,true);
        click('ltc');
        local.logindata = JSON.stringify([30,'another']);
        ui.accept('upload');
        assert.equal(pending.length,0);
        ui.cancel('upload');
        click('ctl');
        pending[0].request.resolve({ret:200,data:{picsdata:stickers[0]}});
        const latest = JSON.stringify([stickers[5]]);
        local.userimgst = latest;
        ui.accept('restore');
        assert.equal(local.userimgst,latest);
        assert.equal(local.userimgstBeforeRestore,undefined);
        ui.cancel('restore');
        local.userimgstBeforeRestore = JSON.stringify(stickers);
        click('undo-restore');
        local.userimgstBeforeRestore = '[]';
        ui.accept('confirm');
        assert.equal(local.userimgst,latest);
        assert.equal(local.userimgstBeforeRestore,'[]');
    });

    test(file+' 网络失败后可以重试，同步中不可重复提交；关闭读取窗口时取消请求', t => {
        const { click, pending, ui, local } = setup(t,script,true);
        click('ltc');
        ui.accept('upload');
        ui.click('[data-action=cancel]');
        assert.ok(pending[0].aborted);
        pending[0].request.resolve({ret:200});
        assert.equal(ui.top(),undefined);
        click('ltc');
        ui.accept('upload');
        pending[1].request.reject();
        assert.equal(ui.find('.error-box').hidden,false);
        ui.accept('upload');
        ui.find('[data-action=accept]').click();
        assert.equal(pending.length,3);
        pending[2].request.resolve({ret:200});
        click('ctl');
        ui.cancel('restore');
        assert.ok(pending[3].aborted);
        pending[3].request.resolve({ret:200,data:{picsdata:stickers[0]}});
        assert.equal(ui.top(),undefined);
        assert.deepEqual(JSON.parse(local.userimgst),stickers);
    });

    test(file+' 投稿压缩包限制为 50 MB，账号切换后阻止提交', t => {
        const { click, pending, ui, window, local } = setup(t,script,true);
        click('raw');
        pending[0].request.resolve({ret:200,data:{is_login:true}});
        const input = ui.find('input[type="file"]');
        const send = ui.find('button[type="submit"]');
        function choose(size) {
            Object.defineProperty(input,'files',{configurable:true, value:[{size,name:'test.zip'}]});
            input.dispatchEvent(new window.Event('change',{bubbles:true}));
        }
        assert.equal(send.disabled,true);
        choose(50*1024*1024+1);
        assert.equal(send.disabled,true);
        choose(50*1024*1024);
        assert.equal(send.disabled,false);
        local.removeItem('logindata');
        const event = new window.Event('submit',{bubbles:true,cancelable:true});
        ui.find('form').dispatchEvent(event);
        assert.equal(event.defaultPrevented,true);
        assert.equal(ui.find('iframe').hidden,true);
    });

    test(file+' 弹窗期间另一标签页切换账号或更新偏好，保留新的设置和登录记录', t => {
        const { click, ui, doc, gm, local } = setup(t,script,true);
        doc.querySelector('.stickerpp-res-all').click();
        const latest = JSON.stringify({ ...JSON.parse(local.StickerConf), kanbansize:'51' });
        local.StickerConf = latest;
        ui.accept('confirm');
        assert.equal(local.StickerConf, latest);
        gm.set('sppuid',account[0]);
        click('out');
        ui.click('input[type="checkbox"]');
        gm.set('sppuid',45);
        gm.set('user','another-account');
        ui.accept('logout');
        assert.equal(gm.get('sppuid'),45);
        assert.equal(gm.get('user'),'another-account');
        assert.equal(local.logindata,undefined);
    });

    test(file+' 封面损坏时显示占位，仍能查看详情，失败后筛选不会重复请求', t => {
        const { ui, window, click, pending } = setup(t,script);
        click('oln');
        pending[0].request.resolve(catalog(1,3));
        const cover = ui.find('.sticker-item-img');
        assert.ok(cover.classList.contains('loading'));
        cover.querySelector('img').dispatchEvent(new window.Event('error'));
        assert.ok(cover.classList.contains('unavailable'));
        assert.ok(!cover.classList.contains('loading'));
        ui.input(ui.find('input[type="search"]'),'missing');
        ui.input(ui.find('input[type="search"]'),'');
        assert.equal(ui.find('.sticker-item-img'),cover);
        ui.click('.sticker-item .unavailable');
        assert.equal(ui.top().dataset.kind,'detail');
        assert.equal(pending.length,1);
    });
}
