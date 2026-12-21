// 两个论坛拥有独立的站点存储，共用同一个脚本管理器。所有网络响应均为本地模拟。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const jquery = require('jquery');
const { dialogs } = require('./dialog-helpers.cjs');

const account = [101, 'verified-token'];
const other = [202, 'other-token'];
const pictures = ['a', 'b', 'c'].map(name => 'https://images.example/' + name + '.png');
const tick = () => new Promise(setImmediate);
const group = id => ({
    id, name: '_Test' + id, title: '测试组' + id, desc: '在线组', cover: pictures[0],
    numstart: [1], numend: [3], url1: ['https://images.example/'], url2: ['.png']
});

function manager(t, source) {
    const values = new Map([['sppuid', account[0]], ['spptoken', account[1]], ['pass', 'sample-password']]);
    const listeners = new Map(), errors = [];
    let nextId = 1;
    t.after(() => assert.deepEqual(errors, []));

    function change(sender, key, value) {
        const old = values.get(key);
        if (value === undefined) values.delete(key);
        else values.set(key, structuredClone(value));
        if (!['pass', 'spptoken'].includes(key)) {
            // 凭据只留在登录存储中，不能随设置或贴纸被复制到共享记录。
            if (/verified-token|other-token|sample-password/.test(JSON.stringify([key, value]))) errors.push('共享记录中含有登录凭据');
        }
        if (JSON.stringify(old) === JSON.stringify(value)) return;
        for (const [id, listener] of listeners) {
            if (listener.key !== key) continue;
            queueMicrotask(() => {
                if (listeners.has(id)) listener.fn(key, structuredClone(old), structuredClone(value), sender !== listener.window);
            });
        }
    }

    function open(host, login = account, saved = {}, respond) {
        const virtualConsole = new VirtualConsole();
        virtualConsole.on('jsdomError', error => errors.push(error.message));
        const { window } = new JSDOM('<!doctype html><textarea></textarea>', {
            url: 'https://' + host + '.example/', runScripts: 'outside-only', virtualConsole
        });
        const $ = jquery(window);
        Object.assign(window.localStorage, saved);
        if (login) window.localStorage.logindata = JSON.stringify(login);
        window.GM_listValues = () => [...values.keys()];
        window.GM_getValue = (key, fallback) => values.has(key) ? structuredClone(values.get(key)) : fallback;
        window.GM_setValue = (key, value) => change(window, key, value);
        window.GM_deleteValue = key => change(window, key, undefined);
        window.GM_addValueChangeListener = (key, fn) => {
            const id = nextId++;
            listeners.set(id, { window, key, fn });
            return id;
        };
        window.GM_removeValueChangeListener = id => listeners.delete(id);
        const ui = dialogs(window);
        $.ajax = ({ url }) => {
            const params = new URL(url).searchParams;
            const method = params.get('s')?.split('.').pop();
            const response = respond?.(method, params, $);
            if (response) return response;
            const item = group(Number(params.get('id')) || 7);
            const content = JSON.stringify(item);
            const data = params.has('id') ? { content } : {
                page: 1, total: 1, items: [{ id: item.id, title: item.title, content }]
            };
            return $.Deferred().resolve({ ret: 200, data });
        };
        let closed = false;
        function close() {
            if (closed) return;
            closed = true;
            for (const [id, listener] of listeners) if (listener.window === window) listeners.delete(id);
            window.close();
        }
        t.after(close);
        window.eval(source);
        const click = selector => $(selector)[0].click();
        return {
            $, click, ui,
            session: () => JSON.parse(window.localStorage.logindata || 'null'),
            reload() {
                const state = { ...window.localStorage };
                close();
                return open(host, null, state, respond);
            },
            add(url) {
                click('.stickerpp-user-c');
                ui.input(ui.top().querySelector('textarea'), url);
                ui.accept('add');
            },
            stickers() {
                click('a[data-key="Userimg"]');
                return $('.stickerpp-smile-panel[data-key="Userimg"] img').get()
                    .map(img => (img.dataset.src || img.src).replace(/#num=\d+$/, '')).sort();
            },
            groups() {
                return $('a.stickerpp-sub-menu[data-key^="_Test"]').get().map(el => el.dataset.key).sort();
            }
        };
    }
    return {
        open,
        profile: login => values.get('StickersPP:profile:v1:' + login[0]),
        switchAccount(login) {
            change(null, 'sppuid', login[0]);
            change(null, 'spptoken', login[1]);
        }
    };
}

for (const filename of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const source = readFileSync(join(__dirname, '..', filename), 'utf8');

    test(filename + ' 上传设置随账号跨站更新，单站只覆盖修改项，可恢复继承', async t=>{
        const {open,profile}=manager(t,source);
        const a=open('forum-a'), b=open('forum-b');
        for (const page of [a,b]) {
            page.click('.stickerpp-user-cfg');
            page.click('#spp-tab-upload');
        }
        const control=(page,name)=>page.$('[data-upload="'+name+'"]')[0];
        function change(page,name,value) {
            const el=control(page,name);
            el.value=value;
            el.dispatchEvent(new el.ownerDocument.defaultView.Event('change',{bubbles:true}));
        }
        a.click('[name="spp-upload-scope"][value="default"]');
        change(a,'preset','small');
        await tick();
        assert.equal(control(b,'preset').value,'small');
        change(b,'pick','edit');
        await tick();
        assert.equal(control(a,'pick').value,'direct');
        change(a,'preset','original');
        await tick();
        assert.equal(control(b,'preset').value,'original');
        assert.equal(control(b,'pick').value,'edit');
        const conf=()=>JSON.parse(profile(account).StickerConf);
        assert.deepEqual(conf().siteUploads,{'forum-b.example':{pick:'edit'}});
        assert.equal(conf().upload.limit,0);
        b.click('.spp-upload-reset');
        assert.equal(control(b,'pick').value,'direct');
        assert.deepEqual(conf().siteUploads,{});
    });

    test(filename + ' 同账号通用外观跨站生效，本站覆盖按域名隔离，取消后立即继承最新默认', async t => {
        const { open, profile } = manager(t, source);
        const a = open('forum-a'), b = open('forum-b'), secondA = open('forum-a');
        for (const page of [a, b, secondA]) {
            page.click('.stickerpp-user-cfg');
            page.click('#spp-tab-appearance');
        }
        const colors = page => [page.$('.stickerpp-container').attr('data-spp-theme'),
            page.$('.stickerpp-container')[0].style.getPropertyValue('--spp-main')];
        const theme = (p, field, value) => p.click('input[name="spp-' + field + '"][value="' + value + '"]');
        theme(a, 'scope', 'default');
        theme(a, 'mode', 'dark');
        theme(a, 'accent', '#33489B');
        await tick();
        for (const p of [a,b,secondA]) assert.deepEqual(colors(p), ['dark','#33489B']);
        theme(secondA, 'mode', 'light');
        theme(b, 'accent', '#008174');
        await tick();
        assert.deepEqual(colors(a), ['light','#33489B']);
        assert.deepEqual(colors(b), ['dark','#008174']);
        assert.deepEqual(colors(secondA), colors(a));
        assert.equal(a.$('input[name="spp-scope"]:checked').val(), 'default');
        assert.equal(a.$('#spp-accent-hex').val(), '#33489B');
        assert.equal(secondA.$('input[name="spp-mode"]:checked').val(), 'light');
        theme(a, 'accent', '#C13765');
        await tick();
        const saved = JSON.parse(profile(account).StickerConf);
        assert.deepEqual(saved.appearance, { mode:'dark',accent:'#C13765' });
        assert.deepEqual(saved.siteThemes['forum-b.example'], { mode:'dark',accent:'#008174' });
        assert.deepEqual(saved.siteThemes['forum-a.example'], { mode:'light',accent:'#33489B' });
        assert.deepEqual(colors(open('other.forum-a')), ['dark','#C13765']);
        secondA.click('.spp-theme-reset');
        await tick();
        assert.deepEqual(colors(a), ['dark','#C13765']);
        assert.equal(secondA.$('.spp-theme-reset').prop('disabled'), true);
        assert.deepEqual(colors(a.reload()), ['dark','#C13765']);
        assert.deepEqual(colors(b.reload()), ['dark','#008174']);
        assert.deepEqual(Object.keys(JSON.parse(profile(account).StickerConf).siteThemes), ['forum-b.example']);
    });

    test(filename + ' 外观不会跨账号或访客泄漏，迁移只接受当前网站自己的外观', async t => {
        const { open, switchAccount, profile } = manager(t, source);
        const initial = open('forum-a');
        initial.click('.stickerpp-user-cfg');
        initial.click('#spp-tab-appearance');
        initial.click('input[name="spp-accent"][value="#008174"]');
        const legacy = open('forum-b', account, {
            StickerConf: JSON.stringify({siteThemes:{
                'forum-a.example': { mode:'light', accent:'#BADBAD' },
                'forum-b.example': { mode:'dark', accent:'#abcdef', token:'unrelated' },
                'other.example': { mode:'dark', accent:'#fafafa' }
            }})
        });
        await tick();
        assert.equal(legacy.$('#spp-accent-hex').val(), '#ABCDEF');
        const sites = JSON.parse(profile(account).StickerConf).siteThemes;
        assert.deepEqual(Object.keys(sites).sort(), ['forum-a.example','forum-b.example']);
        assert.deepEqual(sites['forum-b.example'],{mode:'dark',accent:'#ABCDEF'});
        assert.equal(sites['forum-a.example'].accent, '#008174');
        assert.equal(open('forum-a', null).$('#spp-accent-hex').val(),'#6745D7');
        switchAccount(other);
        await tick();
        const b = open('forum-a',other);
        assert.equal(b.$('#spp-accent-hex').val(),'#6745D7');
        b.click('input[name="spp-mode"][value="dark"]');
        await tick();
        assert.equal(b.$('.stickerpp-container').attr('data-spp-theme'),'dark');
        switchAccount(account);
        await tick();
        assert.equal(initial.reload().$('#spp-accent-hex').val(),'#008174');
    });

    test(`${filename} 登录同一账号时同步界面语言，访客不受影响`, async t => {
        const { open } = manager(t, source);
        const a = open('forum-a'), b = open('forum-b'), guest = open('guest', null);
        for (const page of [a, b, guest]) page.click('.stickerpp-user-cfg');
        const choose = (page, tag) => page.$('.stickerpp-language').val(tag).trigger('change');
        choose(guest, 'en');
        choose(a, 'ja');
        await tick();
        assert.equal(b.$('.stickerpp-language').val(), 'ja');
        assert.equal(b.$('.stickerpp-user-y').val(), 'クラウド同期');
        choose(b, 'zh-TW');
        await tick();
        assert.equal(a.$('.stickerpp-user-y').val(), '雲端同步');
        assert.equal(a.reload().$('.stickerpp-language').val(), 'zh-TW');
        assert.equal(guest.$('.stickerpp-language').val(), 'en');
    });

    test(`${filename} 同账号两站即时共享编辑设置、本地组和看板大小，刷新后保留`, async t => {
        const { open } = manager(t, source);
        const a = open('forum-a'), b = open('forum-b');
        for (const page of [a, b]) page.click('.stickerpp-user-cfg');
        a.click('#markdown0');
        a.click('.stickerpp-user-loc');
        a.click('.locbt[value="0"]');
        await tick();
        assert.equal(b.$('#markdown0').prop('checked'), true);
        assert.equal(b.$('a[data-key="_Acfun"]').length, 0);
        b.$('#kanbansize0').val('43').trigger('blur');
        await tick();
        assert.equal(a.$('#kanbansize0').val(), '43');
        for (const page of [a.reload(), b.reload()]) {
            page.click('.stickerpp-user-cfg');
            assert.equal(page.$('#markdown0').prop('checked'), true);
            assert.equal(page.$('#kanbansize0').val(), '43');
            page.click('.stickerpp-user-loc');
            assert.equal(page.$('.locbt[value="0"]').prop('checked'), false);
            assert.equal(page.$('.locbt[value="1"]').prop('checked'), true);
        }
    });

    test(`${filename} 同账号跨站共享自定义贴纸和商店启停，刷新后停用的组不复活`, async t => {
        const { open } = manager(t, source);
        const a = open('forum-a'), b = open('forum-b');
        a.click('.stickerpp-user-oln');
        a.ui.click('.sticker-item');
        a.ui.accept('detail');
        a.ui.close();
        a.add(pictures[0]);
        await tick();
        assert.deepEqual(b.groups(), ['_Test7']);
        assert.deepEqual(b.stickers(), [pictures[0]]);
        const next = b.reload();
        assert.deepEqual(next.groups(), ['_Test7']);
        assert.deepEqual(next.stickers(), [pictures[0]]);
        next.click('.stickerpp-user-oln');
        next.ui.click('.sticker-item');
        next.ui.accept('detail');
        next.ui.close();
        await tick();
        assert.deepEqual(a.reload().groups(), []);
        assert.deepEqual(next.reload().groups(), []);
    });

    test(`${filename} 旧站首次加入同账号时合并已有贴纸和在线组，刷新不重复导入`, async t => {
        const { open } = manager(t, source);
        const legacy = (ids, stickers) => ({
            StickerConf: JSON.stringify({ version: '2.1.6', olimglists: ids }),
            onlineraws: JSON.stringify(ids.map(group)),
            userimgst: JSON.stringify(stickers)
        });
        const a = open('forum-a', account, legacy([7, 8], pictures.slice(0, 2)));
        const b = open('forum-b', account, legacy([8, 9], pictures.slice(1)));
        await tick();
        for (const page of [a.reload(), b.reload()]) {
            assert.deepEqual(page.stickers(), pictures);
            assert.deepEqual(page.groups(), ['_Test7', '_Test8', '_Test9']);
        }
    });

    test(`${filename} 访客和另一个已登录账号看不到原账号设置、贴纸和在线组`, async t => {
        const { open, switchAccount } = manager(t, source);
        const a = open('forum-a');
        a.click('.stickerpp-user-cfg');
        a.click('#markdown0');
        a.click('.stickerpp-user-oln');
        a.ui.click('.sticker-item');
        a.ui.accept('detail');
        a.ui.close();
        a.add(pictures[0]);
        await tick();
        const guest = open('visitor', null);
        function checkIsolated(page) {
            page.click('.stickerpp-user-cfg');
            assert.equal(page.$('#markdown0').prop('checked'), false);
            assert.deepEqual(page.groups(), []);
            assert.equal(page.stickers().includes(pictures[0]), false);
        }
        checkIsolated(guest);
        switchAccount(other);
        await tick();
        const b = open('forum-b', other);
        checkIsolated(b);
        b.add(pictures[1]);
        await tick();
        assert.deepEqual(b.reload().stickers(), [pictures[1]]);
        switchAccount(account);
        await tick();
        const original = a.reload();
        assert.deepEqual(original.stickers(), [pictures[0]]);
        assert.deepEqual(original.groups(), ['_Test7']);
    });

    test(`${filename} 旧站账号验证失败后切换账号，不把旧贴纸和回退备份导入新账号`, async t => {
        const { open, switchAccount, profile } = manager(t, source);
        switchAccount(other);
        const b = open('forum-b', other, { userimgst: JSON.stringify([pictures[1]]) });
        const legacy = open('legacy', account, {
            userimgst: JSON.stringify([pictures[0]]),
            userimgstBeforeRestore: JSON.stringify([pictures[2]])
        }, (method, params, $) => {
            const uid = Number(params.get('user_id'));
            if (method === 'CheckSession') return $.Deferred().resolve({
                ret: 200, data: { is_login: uid === other[0], user_id: uid }
            });
            if (method === 'Tutoken') return $.Deferred().resolve({ ret: 200, data: { tutoken: 'image-b' } });
        });
        await tick();
        legacy.click('.stickerpp-user-out');
        legacy.ui.accept('logout');
        legacy.click('.stickerpp-user-log');
        legacy.ui.accept('quick-login');
        await tick();
        assert.equal(legacy.session()[0], other[0]);
        assert.deepEqual(legacy.stickers(), [pictures[1]]);
        assert.deepEqual(b.stickers(), [pictures[1]]);
        assert.equal(profile(other).userimgstBeforeRestore ?? null, null);
    });

    test(`${filename} 等待会话验证时禁止用访客数据上传或恢复，验证通过后上传账号贴纸`, async t => {
        const { open, switchAccount } = manager(t, source);
        open('forum-a', account, { userimgst: JSON.stringify([pictures[0]]) });
        switchAccount(other);
        const requests = [];
        let verification;
        const page = open('legacy', account, {
            'StickersPP:profile-migrated': 'account',
            'StickersPP:guest:userimgst': JSON.stringify([pictures[1]])
        }, (method, params, $) => {
            if (method === 'CheckSession') return verification = $.Deferred();
            if (method === 'picsupdate' || method === 'picsdata') {
                requests.push([method, Number(params.get('user_id')), params.get('picsdata')]);
                return $.Deferred().resolve({ ret: 200, data: {} });
            }
        });
        assert.ok(verification);
        page.click('.stickerpp-user-ltc');
        page.click('.stickerpp-user-ctl');
        assert.deepEqual(requests, []);
        verification.resolve({ ret: 200, data: { is_login: true, user_id: account[0] } });
        await tick();
        assert.deepEqual(page.stickers(), [pictures[0]]);
        page.click('.stickerpp-user-ltc');
        page.ui.accept('upload');
        assert.deepEqual(requests, [['picsupdate', account[0], pictures[0]]]);
    });

    test(`${filename} 旧账号图床检查晚于新账号返回时不会覆盖新账号图床令牌`, async t => {
        const { open, switchAccount } = manager(t, source);
        const pending = new Map();
        const page = open('forum-a', null, {}, (method, params, $) => {
            const uid = Number(params.get('user_id'));
            if (method === 'CheckSession') return $.Deferred().resolve({ ret: 200, data: { is_login: true, user_id: uid } });
            if (method === 'Tutoken') {
                const request = $.Deferred();
                pending.set(uid, request);
                return request;
            }
        });
        page.click('.stickerpp-user-log');
        page.ui.accept('quick-login');
        await tick();
        page.click('.stickerpp-user-out');
        page.ui.accept('logout');
        switchAccount(other);
        page.click('.stickerpp-user-log');
        page.ui.accept('quick-login');
        await tick();
        pending.get(other[0]).resolve({ ret: 200, data: { tutoken: 'image-b' } });
        pending.get(account[0]).resolve({ ret: 200, data: { tutoken: 'image-a' } });
        await tick();
        assert.deepEqual(page.session(), [...other, 'image-b']);
    });

    test(`${filename} 同账号不同令牌经 CheckSession 确认后在两站双向同步`, async t => {
        const { open } = manager(t, source);
        const a = open('forum-a', account, { userimgst: JSON.stringify([pictures[0]]) });
        let verification;
        const b = open('forum-b', [account[0], 'second-session'], {}, (method, params, $) => {
            if (method === 'CheckSession') return verification = $.Deferred();
        });
        assert.equal(b.stickers().includes(pictures[0]), false);
        verification.resolve({ ret: 200, data: { is_login: true, user_id: account[0] } });
        await tick();
        assert.deepEqual(b.stickers(), [pictures[0]]);
        b.add(pictures[1]);
        await tick();
        assert.deepEqual(a.stickers(), pictures.slice(0, 2));
        a.add(pictures[2]);
        await tick();
        assert.deepEqual(b.stickers(), pictures);
    });
}
