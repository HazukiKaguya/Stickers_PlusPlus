'use strict';
// node scripts/check-dialogs.cjs [截图目录]。离线模拟论坛，不发送真实投稿或登录请求。
const { chromium } = require('playwright');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const { graphic, pack, catalog } = require('./fixtures/shop.cjs');
const output = process.argv[2];
const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body { background: #eff0f7; color: #192038; margin:0; font: 14px/1.65 system-ui; }
header { color:white;background:#25385d; padding:16px 6%;font-size:19px;font-weight:600 }
main { width:min(90vw,1160px); margin:36px auto; }
section,form { background:white; padding:20px 24px; margin-bottom:12px; border-radius:10px; }
button, .sticker-item, dialog { font-size:36px!important; color:red!important; background:yellow!important; }
textarea { width: 100%; height:170px; border:1px solid #b9c5e2; }
a { color:#4c62a0; }
</style></head>
<body><header>创作社区　　主题广场　　　　最新讨论　　　　收藏</header><main>
<section>日常闲聊　/　大家都在用哪些表情包？</section>
<section><h3>分享一下你的常用贴纸</h3><p>发帖时常用的表情有很多，大家喜欢什么风格？欢迎分享。</p></section>
<form id="reply"><h3>发表回复</h3><textarea name="message">正在写的草稿</textarea></form></main></body></html>`;

async function fixture(browser, file, mobile = false, locale = 'zh-CN') {
    const width = mobile ? 390 : 1360;
    const context = await browser.newContext({ serviceWorkers:'block', offline:true,
        isMobile: mobile, hasTouch: mobile, colorScheme: mobile ? 'dark' : 'light',
        viewport:{width, height:mobile ? 844 : 940}, reducedMotion:'reduce', locale });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors=[], requests=[];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push('Unexpected browser dialog: '+d.message()); return d.dismiss(); });
    await context.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin === 'https://forum.example') return route.fulfill({ contentType:'text/html', body:html });
        if (url.hostname === 'images.example') {
            const [, id, face] = url.pathname.match(/^\/(\d+)\/(\d+)\.png$/) || [];
            return id ? route.fulfill({ contentType:'image/svg+xml', body:graphic(+id,+face) }) : route.abort();
        }
        const method = url.searchParams.get('s')?.split('.').pop();
        requests.push(method);
        if (method === 'GetList' || method === 'GetListR') {
            return route.fulfill({ json: catalog(+url.searchParams.get('page')) });
        }
        if (method === 'CheckSession') return route.fulfill({json:{ret:200,data:{is_login:true,user_id:91}}});
        if (method === 'Login') {
            const fields = new URLSearchParams(req.postData() || '');
            const ok = !url.searchParams.has('username') && !url.searchParams.has('password') &&
                fields.get('username') === 'testuser' && fields.get('password') === 'sample-user-only';
            return route.fulfill({ json:{ ret:200, data:{ is_login:ok, user_id:91, token:'mock' } } });
        }
        if (method === 'Tutoken') return route.fulfill({ json:{ret:200,data:{tutoken:'test-image-token'}} });
        if (method === 'Go') return route.fulfill({contentType:'text/plain', body:'local file received'});
        return route.abort();
    });
    await page.goto('https://forum.example/');
    await page.evaluate(({groups, locale}) => {
        // 只测试传给浏览器的文本，不接触系统剪贴板。
        window.copies = [];
        Object.defineProperty(navigator,'clipboard',{ value: {
            async writeText(text) {
                if (window.refuseCopy) throw new DOMException('Denied','NotAllowedError');
                window.copies.push(text);
            }
        } });
        localStorage.StickerConf = JSON.stringify({ language:locale, cacheImages:false, preloadImages:false, kbopacity:'0',
            olimglists:groups.map(g => g.id) });
        localStorage.onlineraws = JSON.stringify(groups);
        localStorage.userimgst = JSON.stringify(Array.from({length:16}, (_,i)=>'https://images.example/'+(i+1)+'/0.png'));
        localStorage.logindata = JSON.stringify([91,'mock']);
    }, {groups:[2,7,14,23].map(pack), locale});
    await page.addScriptTag({ path:require.resolve('jquery/dist/jquery.min.js') });
    await page.addScriptTag({ path:join(__dirname,'..',file) });
    const find = selector => page.locator(selector);
    const click = selector => find(selector).click();
    async function snap(name) {
        await page.waitForFunction(() => {
            const root = document.querySelector('#stickerpp-ui')?.shadowRoot;
            return root && [...root.querySelectorAll('dialog[open] img')].every(img=>{
                const b=img.getBoundingClientRect();
                return img.complete || b.top>innerHeight || b.bottom<0;
            });
        });
        const issues = await page.locator('dialog[open]').evaluateAll(elements => elements.flatMap(d => {
            const r = d.getBoundingClientRect();
            const issues = [];
            if (r.x < -1 || r.right > innerWidth+1 || r.y < -1 || r.bottom > innerHeight+1) issues.push('offscreen '+d.dataset.kind);
            for (const el of d.querySelectorAll('.body, .sheet, .actions, .heading, .shop-tools')) {
                if (el.scrollWidth > el.clientWidth+1) issues.push(el.className+' '+el.clientWidth+'/'+el.scrollWidth);
            }
            for (const name of d.querySelectorAll('.sticker-item:not([hidden]) .sticker-item-name')) {
                if (name.clientWidth < 50 || name.clientHeight < 12) issues.push('hidden name: '+name.textContent);
            }
            const list = d.querySelector('.shop-scroll');
            if (list && innerWidth >= 850 && innerHeight >= 720 && list.scrollHeight > list.clientHeight + 1) {
                issues.push('last row clipped: ' + list.scrollHeight + '/' + list.clientHeight);
            }
            return issues;
        }));
        assert.deepEqual(issues,[],name+JSON.stringify(issues));
        if (!output || file !== 'Stickerspp.user.js') return;
        mkdirSync(output,{recursive:true});
        await page.screenshot({path:join(output,locale+'-'+(mobile?'mobile':'desktop')+'-'+name+'.png')});
    }
    return { context, page, errors, requests, find, click, snap };
}

async function check(browser, file, mobile) {
    const { context, page, errors, requests, find, click, snap } = await fixture(browser,file,mobile);
    const key = k => page.keyboard.press(k);
    const focused = async selector => find(selector).evaluate(el => el.getRootNode().activeElement === el);
    const data = async () => page.evaluate(() => JSON.parse(localStorage.StickerConf).olimglists);
    const original = await data();
    const cards = find('.sticker-item:not([hidden])');
    const submit = 'dialog[data-kind="submit"]';
    const shop = 'dialog[data-kind="shop"]';
    const detail = 'dialog[data-kind="detail"]';
    const accept = ' [data-action="accept"]';
    const cancel = ' [data-action="cancel"]';

    await click('.stickerpp-user-g');
    await click('.stickerpp-user-oln');
    await cards.first().waitFor();
    await page.mouse.move(1,1);
    assert.equal(await cards.count(),20);
    assert.ok(await focused('.filter[aria-pressed="true"]'));
    await snap('shop');
    await click('.sticker-item[data-id="1"] img');
    await snap('detail');
    assert.equal(await find('.examples img').count(),8);
    assert.ok(await focused(detail+cancel));
    await key('Tab');
    assert.ok(await focused(detail+accept));
    await key('Tab');
    assert.ok(await focused(detail+' .stickerpp-close-shop'));
    await key('Escape');
    assert.equal(await find('dialog[open]').count(),1);
    assert.deepEqual(await data(),original);
    if (!mobile) assert.ok(await focused('.sticker-item[data-id="1"]'));
    await click('.sticker-item[data-id="1"]');
    await click(detail+accept);
    assert.deepEqual(await data(),[...original,1]);
    assert.equal(await find('.counter').textContent(),'5');
    await find('.filter').last().click();
    assert.equal(await cards.count(),5);
    await find('.search input').fill('23');
    assert.equal(await cards.count(),1);
    await click('.sticker-item[data-id="23"]');
    await click(detail+accept);
    assert.deepEqual(await data(),[2,7,14,1]);
    await find('.filter').first().click();
    await find('.number').nth(1).click();
    await find('.sticker-item[data-id="21"]').waitFor();
    assert.deepEqual(requests,['GetList','GetList']);
    await click('.contribute');
    await find('.stickerpp-choose-archive').waitFor();
    await snap('submit');
    assert.equal(await find(submit+' button[type="submit"]').isDisabled(),true);
    await find(submit+' input[type="file"]').setInputFiles({name:'sample.zip',mimeType:'application/zip',buffer:Buffer.from('sample')});
    assert.equal(await find('.stickerpp-archive-name').textContent(),'sample.zip');
    await click(submit+' button[type="submit"]');
    await find(submit+' iframe').contentFrame().getByText('local file received').waitFor();
    assert.equal(context.pages().length,1);
    await key('Escape');
    assert.equal(await find('dialog[open]').count(),1);
    assert.equal(await find('[aria-current="page"]').textContent(),'2');
    await click(shop+' .stickerpp-close-shop');
    if (!mobile) assert.ok(await focused('.stickerpp-user-oln'));
    assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'');
    assert.deepEqual(await data(),[2,7,14,1]);

    await click('.stickerpp-user-i');
    await click('.stickerpp-user-c');
    await find('dialog textarea').fill('invalid');
    await click('dialog'+accept);
    assert.ok(await find('dialog .error-box').isVisible());
    await find('dialog textarea').fill('https://images.example/3/2.png\nhttps://images.example/4/3.png');
    await key('Control+Enter');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.userimgst).length),18);
    await click('.stickerpp-user-d');
    await find('.choice').nth(3).click();
    await page.mouse.move(1,1);
    await snap('library');
    await click('[data-action="clear"]');
    await snap('clear');
    await key('Escape');
    assert.equal(await find('.choice[aria-pressed="true"] .index').textContent(),'4');
    await click('[data-kind="library"]'+accept);
    await click('[data-kind="confirm"]'+accept);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.userimgst).length),17);
    await click('.stickerpp-user-u');
    await find('.choice').first().click();
    await find('dialog .field input').last().fill('https://images.example/8/1.png');
    await click('[data-kind="library"]'+accept);
    await click('[data-kind="confirm"]'+accept);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.userimgst)[0]),'https://images.example/8/1.png');
    await click('.stickerpp-user-r');
    assert.ok(await find('dialog textarea').evaluate(el=>el.readOnly && el.selectionEnd===el.value.length));
    await key('Escape');

    await click('.stickerpp-user-y');
    await click('.stickerpp-user-ltc');
    await key('Escape');
    assert.equal(requests.includes('picsupdate'),false);
    await click('.stickerpp-user-out');
    await click('[data-kind="logout"]'+accept);
    assert.equal(await page.evaluate(()=>localStorage.logindata),undefined);
    await click('.stickerpp-user-log');
    assert.equal(await page.locator('form input[type="password"]').count(),0);
    await page.keyboard.type('testuser');
    await key('Tab');
    await page.keyboard.type('sample-user-only');
    await snap('login');
    await key('Enter');
    await page.waitForFunction(()=>JSON.parse(localStorage.logindata||'[]')[2]==='test-image-token');
    assert.equal(requests.filter(method=>method==='Login').length,1);
    assert.equal(await find('textarea[name="message"]').inputValue(),'正在写的草稿');
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(file,mobile?'mobile':'desktop','PASS shop, tabs, file upload, keyboard, stickers, sign-in, drafts');
}
async function checkLanguage(browser,locale,w,h,small) {
    const { page, context, errors, find, click, snap } = await fixture(browser,'Stickerspp.user.js',small,locale);
    try {
        await page.setViewportSize({width:w, height:h});
        await click('.stickerpp-user-g');
        await click('.stickerpp-user-oln');
        await find('.sticker-item').first().waitFor();
        await page.mouse.move(0,0);
        const shot = name => snap(name+'-'+w);
        assert.equal(await find('dialog').getAttribute('lang'),locale);
        await shot('shop');
        await find('.sticker-item').first().click();
        await shot('detail');
        await page.keyboard.press('Escape');
        await click('.contribute');
        await find('.stickerpp-choose-archive').waitFor();
        await shot('submit');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await click('.stickerpp-user-i');
        await click('.stickerpp-user-d');
        await shot('library');
        await find('.library-tools input').fill('0');
        await click('dialog[data-kind="library"] [data-action="accept"]');
        await find('.error-feedback .copy-log').waitFor();
        await shot('invalid-index');
        await find('.library-tools input').fill('1');
        await click('[data-action="clear"]');
        await shot('clear');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await click('.stickerpp-user-diagnostics');
        await shot('logs');
        await page.keyboard.press('Escape');
        await click('.stickerpp-user-y');
        await click('.stickerpp-user-ltc');
        await shot('sync');
        await page.keyboard.press('Escape');
        await click('.stickerpp-user-out');
        await click('[data-kind="logout"] [data-action="accept"]');
        await click('.stickerpp-user-reg');
        await shot('register');
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'');
        assert.deepEqual(errors,[]);
        console.log('PASS layout',locale,w,h);
    } finally { await context.close(); }
}
// 用同一条真实 DOM 错误在四种语言间来回切换，断言错误码、文本和校验消息。
async function checkErrors(browser,file,mobile) {
    const { page, context, errors, find, click, snap } = await fixture(browser,file,mobile);
    const tags = ['zh-CN','zh-TW','ja','en'];
    const catalogs = tags.map(lang => require('../locales/'+lang+'.json'));
    const switchTo = async language => page.evaluate(lang => {
        const oldValue = localStorage.StickerConf;
        const newValue = JSON.stringify({ ...JSON.parse(oldValue), language:lang });
        localStorage.StickerConf = newValue;
        window.dispatchEvent(new StorageEvent('storage',{ key:'StickerConf', oldValue, newValue, storageArea:localStorage }));
    }, language);
    const keyboard = page.keyboard;
    const calls = [];
    await page.route('https://api.inari.site/**', route => {
        const method = new URL(route.request().url()).searchParams.get('s').split('.').pop();
        calls.push(method);
        if (method === 'GetList') return route.fulfill({status:429,json:{msg:'未本地化的原始报错'}});
        return route.fulfill({json:{ret:4217, msg:'未本地化的原始报错'}});
    });
    await page.route('https://up.inari.site/**', route => route.fulfill({status:413,json:{message:'未本地化的原始报错'}}));
    try {
        await click('.stickerpp-user-g');
        await click('.stickerpp-user-oln');
        const empty = find('.empty p');
        await empty.waitFor();
        for (const [i,tag] of tags.entries()) {
            await switchTo(tag);
            const t = catalogs[i], text = await empty.textContent();
            assert.ok(text.includes(t['shop.loadError']) && text.includes(t['error.rateLimit']),text);
            assert.match(text,/HTTP 429/);
            assert.doesNotMatch(text,/未本地化的原始报错/);
            assert.equal(await find('.empty .retry').textContent(),t['ui.retry']);
            assert.equal(await find('.empty .copy-log').textContent(),t['diagnostics.copy']);
            await snap('api-'+tag);
        }
        const copied = async () => {
            const text=await page.evaluate(()=>window.copies.at(-1));
            assert.doesNotMatch(text,/未本地化的原始报错|正在写的草稿|mock|forum\.example|https?:\/\//);
            return JSON.parse(text);
        };
        assert.equal(await page.evaluate(()=>window.copies.length),0);
        await click('.empty .copy-log');
        const shopLog=await copied();
        assert.equal(shopLog.event,'shop.loadError');
        assert.equal(shopLog.httpStatus,429);
        assert.equal(shopLog.locale,'zh-CN');
        if (output && !mobile && file==='Stickerspp.user.js') {
            writeFileSync(join(output,'sample-error-log.json'),JSON.stringify(shopLog,null,2)+'\n');
        }
        assert.equal(await find('.empty .copy-log').textContent(),catalogs.at(-1)['diagnostics.copied']);
        assert.deepEqual(calls,['GetList']);
        await keyboard.press('Escape');
        await click('.stickerpp-user-y');
        await click('.stickerpp-user-ctl');
        const error = find('dialog .error-box');
        await error.waitFor();
        for(const [i,tag] of tags.entries()) {
            await switchTo(tag);
            const text = await error.textContent();
            assert.ok(text.includes(catalogs[i]['error.restore']), text);
            assert.match(text,/4217/);
            assert.doesNotMatch(text,/未本地化的原始报错/);
            await snap('restore-'+tag);
        }
        await page.evaluate(()=>{ window.refuseCopy=true; });
        await click('dialog .error-feedback .copy-log');
        await find('.log-manual').waitFor();
        const preview=find('.log-preview');
        const manual=await preview.inputValue();
        assert.equal(JSON.parse(manual).apiCode,'4217');
        assert.ok(await preview.evaluate(el=>el.readOnly && el.selectionStart===0 && el.selectionEnd===el.value.length));
        await snap('manual-log');
        await keyboard.press('Escape');
        await page.evaluate(()=>{ window.refuseCopy=false; });
        await click('dialog .error-feedback .copy-log');
        assert.deepEqual(await copied(),JSON.parse(manual));
        await keyboard.press('Escape');
        await find('input.stickerpp-user-p').setInputFiles({ name:'mock.png', mimeType:'image/png', buffer:Buffer.from('test') });
        const notice = find('.notice-text');
        await notice.waitFor();
        for(const [i,tag] of tags.entries()) {
            await switchTo(tag);
            const text = await notice.textContent();
            assert.ok(text.includes(catalogs[i]['error.imageUpload']) && text.includes(catalogs[i]['error.tooLarge']),text);
            assert.match(text,/HTTP 413/);
            assert.doesNotMatch(text,/未本地化的原始报错/);
            if (tag==='zh-CN') await snap('notice-log');
        }
        await click('.notice .copy-log');
        assert.equal((await copied()).editor,'text');
        await click('.notice .square');
        assert.equal(await find('textarea[name=message]').inputValue(),'正在写的草稿');
        await click('.stickerpp-md-mode');
        const source = find('.stickerpp-md-source');
        await source.fill('~~~\n[/code]\n~~~');
        for(const [i,tag] of tags.entries()) {
            await switchTo(tag);
            assert.equal(await source.evaluate(el => el.validationMessage), catalogs[i]['convert.codeEnd']);
            assert.equal(await source.inputValue(),'~~~\n[/code]\n~~~');
        }
        await click('.stickerpp-warning + .stickerpp-copy-log');
        assert.equal((await copied()).event,'convert.codeEnd');
        await click('.stickerpp-md-restore');
        assert.equal(await find('.stickerpp-warning + .stickerpp-copy-log').isVisible(),false);
        await click('.stickerpp-user-i');
        await click('.stickerpp-user-diagnostics');
        assert.equal(await find('.log-picker option').count(),4);
        await find('.log-picker').selectOption('3');
        assert.deepEqual(JSON.parse(await preview.inputValue()),shopLog);
        for (const tag of tags) {
            await switchTo(tag);
            assert.deepEqual(JSON.parse(await preview.inputValue()),shopLog);
            await snap('logs-'+tag);
        }
        await click('[data-kind="diagnostics"] .actions .copy-log');
        assert.deepEqual(await copied(),shopLog);
        await click('[data-kind="diagnostics"] .danger-link');
        await click('.stickerpp-user-diagnostics');
        assert.equal(await find('.log-preview').count(),0);
        await keyboard.press('Escape');
        assert.deepEqual(errors,[]);
        console.log(file,mobile?'mobile':'desktop','PASS 4 languages × shop, restore, upload and Markdown validation');
    } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
    try {
        for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
            for (const mobile of [false,true]) {
                await check(browser,file,mobile);
                await checkErrors(browser,file,mobile);
            }
        }
        for (const test of [
            ['zh-TW', 360, 720, true], ['ja', 320, 640, true], ['en', 375, 720, true],
            ['en', 568, 320, true], ['zh-CN', 1280, 720, false], ['ja', 768, 1024, false]
        ]) await checkLanguage(browser,...test);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
