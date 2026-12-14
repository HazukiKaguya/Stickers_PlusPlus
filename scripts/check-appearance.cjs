'use strict';
// 断网检查两份脚本的作用范围、焦点、明暗切换和绯月快捷回复样式。
// node scripts/check-appearance.cjs [截图目录] [已保存的论坛样式 JSON]
const { readFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { graphic, catalog } = require('./fixtures/shop.cjs');
const dir = process.argv[2];
const styles = process.argv[3] ? JSON.parse(readFileSync(process.argv[3],'utf8')).css.join('\n') : '';
const mock = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' + styles + '</style><style>' +
    'body{margin:0;background:#f5f7fc;color:#293658;font:14px/1.5 system-ui,sans-serif}' +
    'main{width:min(1200px,94%);margin:46px auto}.k_fastpost{background:#e5ecf9;padding:12px 14px 14px;border:1px solid #c6d4ec;border-radius:5px}' +
    '.k_fastta{width:100%;box-sizing:border-box;min-height:150px;display:block;border:1px solid #cbd8ee;background:#fff;color:#293658;padding:10px 12px}' +
    '.k_fastact{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:8px}' +
    '.k_fastkbd{color:#8e9db2;font-size:13px}.k_fastsubmit{height:30px;line-height:28px;padding:0 20px;border:0;border-radius:3px;background:#33489b;color:white;font-size:13px;font-weight:700}' +
    '.k_fastact button{font:30px serif!important;border:6px solid red!important;background:orange!important;color:red!important;min-height:80px!important}' +
    '.k_fastact button:before{content:"x"}main a{font-size:22px}body>dialog{border:5px solid red}' +
    '@media(max-width:650px){main{width:100%;margin-top:10px}.k_fastkbd{display:none}}' +
    '</style></head><body><main><div class="k_fastpost"><form name="FORM"><div class="k_fastpost_tit">快捷回复</div>' +
    '<textarea class="k_fastta" name="atc_content">**草稿内容**</textarea>' +
    '<div class="k_fastact"><span class="k_fastkbd">按 Ctrl+Enter 直接提交</span><input type="submit" value="回复帖子" name="Submit" class="k_fastsubmit"></div>' +
    '</form></div><div id="later"></div></main></body></html>';
async function verify(browser, file, width, height) {
    const mobile = width < 600;
    const ctx = await browser.newContext({offline:true,serviceWorkers:'block',viewport:{ width, height },
        locale:'zh-CN',colorScheme:'light',hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    const page = await ctx.newPage();
    page.setDefaultTimeout(4300);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('dialog', d=>{errors.push(d.type());return d.dismiss()});
    await ctx.route('**/*',r=>{
        const req=r.request(),u=new URL(req.url());
        if (req.resourceType()==='document' && u.hostname==='www.365gal.com') return r.fulfill({contentType:'text/html',body:mock});
        if(req.resourceType()==='image'){
            const id=Number(u.pathname.match(/\/(\d+)\//)?.[1] || 1);
            return r.fulfill({contentType:'image/svg+xml',body:graphic(id),headers:{'Access-Control-Allow-Origin':'*'}});
        }
        if(u.searchParams.get('s')?.endsWith('.GetList'))return r.fulfill({json:catalog()});
        return r.abort();
    });
    const loc=s=>page.locator(s);
    const tap=s=>loc(s).first().click();
    const paint=async()=>{await page.mouse.move(0,0);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
    const mode=value=>tap('input[name=spp-mode][value="'+value+'"]');
    const color=value=>tap('input[name=spp-accent][value="'+value+'"]');
    const scope=value=>tap('input[name=spp-scope][value="'+value+'"]');
    const screen=async (name,selector)=>{
        await paint();
        if(!dir||file!=='Stickerspp.user.js')return;
        const options={path:join(dir,width+'-'+name+'.png'),animations:'disabled'};
        if(selector)await loc(selector).first().screenshot(options);else await page.screenshot(options);
    };
    const config=()=>page.evaluate(()=>JSON.parse(localStorage.StickerConf));
    const style=(s,key)=>loc(s).first().evaluate((el,key)=>getComputedStyle(el).getPropertyValue(key).trim(),key);
    const dialog='dialog[data-kind="settings"]';
    const settings=async()=>{await tap('.stickerpp-user-cfg');await tap('#spp-tab-appearance')};
    const done=()=>tap(dialog+' [data-action=accept]');
    const expectTheme=async(scheme,accent)=>{
        await paint();
        for(const s of ['.stickerpp-container','.stickerpp-output','.stickerpp-upload-extra','#spp-preferences']){
            assert.equal(await loc(s).first().getAttribute('data-spp-theme'),scheme,s);
            assert.equal(await style(s,'--spp-main'),accent,s);
            assert.equal(await style(s,'color-scheme'),scheme,s);
        }
        assert.equal(await style(dialog,'color-scheme'),scheme);
        assert.equal(await style(dialog,'--action'),accent);
        assert.equal(await style('.k_fastsubmit','background-color'),'rgb(51, 72, 155)');
        assert.equal(await style('.k_fastta','background-color'),'rgb(255, 255, 255)');
    };
    try{
        await page.goto('https://www.365gal.com/read.php?tid=1');
        await page.evaluate(()=>{
            localStorage.StickerConf=JSON.stringify({language:'zh-CN',showMascot:false,preloadImages:false});
            window.submitted=0;window.picked=0;
            document.addEventListener('submit',e=>{window.submitted++;e.preventDefault()},true);
            document.addEventListener('click',e=>{if(e.target.matches('.stickerpp-user-p')){window.picked++;e.preventDefault()}},true);
        });
        await page.addScriptTag({path:require.resolve('jquery/dist/jquery.min.js')});
        await page.addScriptTag({path:join(__dirname,'..',file)});
        const extra='.stickerpp-upload-extra';
        const a=await loc('.k_fastsubmit').boundingBox(),b=await loc(extra).boundingBox();
        assert.equal(b.height,30);assert.equal(b.y,a.y);
        assert.equal(await style(extra,'font-size'),'13px');
        assert.equal(await style(extra,'background-color'),'rgb(255, 255, 255)');
        assert.equal(await loc(extra).getAttribute('type'),'button');
        await tap(extra);
        assert.equal(await page.evaluate(()=>window.picked),1);
        await tap('.stickerpp-md-mode');
        await settings();
        assert.equal(await loc('input[name=spp-scope]:checked').inputValue(),'site');
        assert.match(await loc('.spp-scope-help').textContent(),/www\.365gal\.com/);
        await loc(dialog).evaluate(n=>n.focus({preventScroll:true}));
        assert.equal(await style(dialog,'outline-style'),'none');
        await loc('#spp-tab-appearance').focus();
        await page.keyboard.press('Tab');
        assert.equal(await loc('input[name=spp-scope]:checked').evaluate(n=>n===document.activeElement),true);
        await expectTheme('light','#6745D7');
        await screen('initial',dialog);
        await page.emulateMedia({colorScheme:'dark'});
        await expectTheme('dark','#6745D7');
        await mode('light');
        await color('#33489B');
        await expectTheme('light','#33489B');
        assert.equal(await style(extra,'color'),'rgb(51, 72, 155)');
        await screen('light',dialog);
        await done();
        assert.equal(await loc('.stickerpp-md-source').inputValue(),'**草稿内容**');
        assert.equal(await loc('.k_fastta').inputValue(),'[b]草稿内容[/b]');
        await tap('.spp-plain');
        await tap('.stickerpp-preview-toggle');
        await screen('reply','.k_fastpost');
        await screen('upload','.k_fastact');
        await settings();
        await mode('dark');
        await color('#008174');
        await page.emulateMedia({colorScheme:'light'});
        await expectTheme('dark','#008174');
        await screen('dark',dialog);
        await screen('dark-full');
        await tap('#spp-tab-packs');await tap('.spp-open-shop');
        await loc('.sticker-item').first().waitFor();
        assert.equal(await style('dialog[data-kind=shop]','color-scheme'),'dark');
        assert.equal(await style('dialog[data-kind=shop] .mark','background-color'),'rgb(0, 129, 116)');
        await screen('shop','dialog[data-kind=shop]');
        await page.keyboard.press('Escape');
        await tap('#spp-tab-appearance');
        const hex=loc('#spp-accent-hex');
        await hex.fill('#FE3');await hex.press('Enter');
        await expectTheme('dark','#FFEE33');
        assert.equal(await style(dialog+' [data-action=accept]','color'),'rgb(0, 0, 0)');
        assert.equal(await style('.stickerpp-menu .stickerpp-user-t','color'),'rgb(0, 0, 0)');
        await hex.fill('nothex');await hex.press('Enter');
        assert.equal(await hex.getAttribute('aria-invalid'),'true');
        assert.equal((await config()).siteThemes['www.365gal.com'].accent,'#FFEE33');
        await done();
        assert.ok(await hex.isVisible());
        await hex.press('Escape');
        assert.equal(await hex.inputValue(),'#FFEE33');
        await loc('#spp-accent-picker').evaluate(n=>{
            n.value='#9045cd';n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));
        });
        await expectTheme('dark','#9045CD');
        await scope('default');
        await color('#C13765');await mode('light');
        await expectTheme('dark','#9045CD');
        await scope('site');await tap('.spp-theme-reset');
        await expectTheme('light','#C13765');
        assert.deepEqual((await config()).siteThemes,{});
        await mode('dark');await color('#33489B');
        await done();
        await screen('reply-dark','.k_fastpost');
        await page.evaluate(()=>{document.getElementById('later').innerHTML='<form><textarea>第二个回复框</textarea></form>'});
        await loc('#later .stickerpp-menu').waitFor();
        assert.equal(await style('#later .stickerpp-container','color-scheme'),'dark');
        assert.equal(await style('#later .stickerpp-container','--spp-main'),'#33489B');
        assert.equal(await page.evaluate(()=>window.submitted),0);
        assert.deepEqual(await page.evaluate(()=>Array.from(new FormData(document.forms[0]).keys())),['atc_content']);
        assert.deepEqual(errors,[]);
        console.log('PASS',file,width,'upload, theme scope, auto, color contrast, shop, drafts, dynamic editor');
    } finally {await ctx.close()}
}
(async()=>{
    if(dir)mkdirSync(dir,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
    try{
        await verify(browser,'Stickerspp.user.js',1360,840);
        await verify(browser,'Stickerspp.user.js',390,844);
        await verify(browser,'Stickersppg.user.js',320,680);
    }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
