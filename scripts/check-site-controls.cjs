'use strict';
// node scripts/check-site-controls.cjs [截图目录]。Chrome 离线加载发行脚本，表单和接口均为本地模拟。
const { chromium } = require('playwright');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const output = process.argv[2];
const fixture = `<!doctype html><html lang="zh-CN"><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5fa;font:15px/1.6 system-ui;color:#282b41}
form{width:min(1040px,calc(100vw - 24px));border:1px solid #e2e6ef;border-radius:16px;background:white;margin:32px auto;padding:14px}
h3{font-size:16px;margin:0 0 12px}textarea{font:inherit;width:100%;height:98px;padding:12px;margin-top:12px;border:1px solid #d4d7e2;border-radius:9px;color:inherit;resize:vertical}
</style><form id="ReplyForm"><h3>快速回复</h3><textarea name="content" id="content">这集的片尾曲真好听！</textarea></form></html>`;

async function check(browser,file,width,language) {
    const mobile = width < 600;
    const context = await browser.newContext({offline:true, serviceWorkers:'block', locale:language,
        isMobile:mobile, hasTouch:mobile, viewport:{width,height:mobile?780:710}, reducedMotion:'reduce'});
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror',e=>errors.push(e.message));
    const url = 'https://bgm.tv/group/topic/42';
    await context.route('**/*',route=>{
        const req = route.request();
        if (req.url() === url && req.method() === 'GET') return route.fulfill({contentType:'text/html',body:fixture});
        if (req.url().endsWith('App.User_User.Register')) {
            requests.push({method:req.method(), fields:[...new URLSearchParams(req.postData())]});
            return route.fulfill({json:{ret:200,data:{user_id:123}}});
        }
        errors.push('Unexpected network request');
        return route.abort();
    });
    try {
        await page.addInitScript(language=>{
            localStorage.StickerConf ??= JSON.stringify({language,cacheImages:false,preloadImages:false,showMascot:false});
            window.GM_getValue=(k,d)=>JSON.parse(sessionStorage.getItem(k)) ?? d;
            window.GM_setValue=(k,v)=>sessionStorage.setItem(k,JSON.stringify(v));
            window.GM_registerMenuCommand=(_label,fn)=>{window.openSites=fn;return 1;};
            // 只在测试页访问私密表单，检查焦点和密码是否清空。
            const attach=Element.prototype.attachShadow;
            Element.prototype.attachShadow=function(opts) {
                const root=attach.call(this,opts);
                if (opts.mode==='closed') window.formRoot=root;
                return root;
            };
        },language);
        await page.goto(url);
        const mount = async ()=>{
            await page.addScriptTag({path:require.resolve('jquery/dist/jquery.min.js')});
            await page.addScriptTag({path:join(__dirname,'..',file)});
        };
        await mount();
        const find=s=>page.locator(s);
        const click=s=>find(s).click();
        const snap=async (selector,name)=>{
            if (!output || language!=='zh-CN') return;
            await page.mouse.move(0,0);
            await find(selector).screenshot({animations:'disabled',path:join(output,name+'-'+width+'.png')});
        };
        const height=()=>find('.stickerpp-menu').evaluate(el=>el.getBoundingClientRect().height);
        const full=await height();
        await click('.spp-compact-toggle');
        const small=await height();
        assert.ok(small<=48 && small<full,small+' / '+full);
        assert.ok(await find('a[data-key=Bangumi]').count());
        await snap('form','compact');
        await page.evaluate(()=>openSites());
        assert.equal(await find('.site-mode').inputValue(),'compact');
        await find('.site-base').selectOption('off');
        await snap('dialog[open]','sites');
        assert.ok(await find('dialog[open] .body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await click('[data-kind=sites] [data-action=accept]');
        await click('.stickerpp-user-y');
        await click('.stickerpp-user-reg');
        const enter=()=>page.keyboard.press('Enter');
        const tab=()=>page.keyboard.press('Tab');
        await page.keyboard.type('tester');
        await tab();
        await page.keyboard.type('test+23');
        await tab();
        await page.keyboard.type('test+23');
        await enter();
        await page.waitForFunction(()=>window.formRoot?.querySelector('[data-kind=login] .signup-success'));
        assert.deepEqual(requests,[{method:'POST',fields:[['username','tester'],['password','test+23']]}]);
        assert.deepEqual(await page.evaluate(()=>[...formRoot.querySelectorAll('input')].map(el=>el.value)),['tester','']);
        if (output && language==='zh-CN') await page.screenshot({animations:'disabled',path:join(output,'signup-'+width+'.png')});
        await page.keyboard.press('Escape');
        assert.equal(await find('#content').inputValue(),'这集的片尾曲真好听！');
        await page.evaluate(()=>openSites());
        await find('.site-mode').selectOption('inherit');
        await click('[data-kind=sites] [data-action=accept]');
        await page.reload();
        await mount();
        assert.equal(await find('.stickerpp-menu,#stickerppkanban').count(),0);
        await page.evaluate(()=>openSites());
        await find('.site-mode').selectOption('full');
        await click('[data-kind=sites] [data-action=accept]');
        await page.reload();
        await mount();
        assert.equal(await height(),full);
        assert.deepEqual(errors,[]);
        console.log('PASS',file,language,width,'toolbar height',full,'→',small,'px, signup, disable and recover');
    } finally { await context.close(); }
}

(async()=>{
    if(output)mkdirSync(output,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
    try {
        for(const [w,lang] of [[1100,'zh-CN'],[390,'zh-CN'],[320,'en'],[375,'ja'],[360,'zh-TW']]){
            await check(browser,w===1100 || w===375 ? 'Stickerspp.user.js' : 'Stickersppg.user.js',w,lang);
        }
    } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
