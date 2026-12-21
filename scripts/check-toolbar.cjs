'use strict';
// 离线测试实际用户脚本。node scripts/check-toolbar.cjs [截图目录]
const { chromium } = require('playwright');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const { graphic, pack, catalog } = require('./fixtures/shop.cjs');
const output = process.argv[2];
const pageHtml = `<!doctype html><html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f8fd;color:#293658;font:14px/1.6 system-ui, sans-serif}
main{margin:54px auto 0;max-width:1320px;width:95%;padding:22px;background:#e5edfa;border:1px solid #cfdaf1}
h2{font-size:16px;margin:0 0 16px}a{color:#335ba7}a:hover{color:red}
form>textarea{display:block;width:100%;padding:16px;background:white;font:15px/1.7 system-ui;border:1px solid #c5cfe5;border-radius:5px;min-height:180px;color:inherit}
footer{display:flex;justify-content:flex-end;margin:12px 0 0;gap:12px}
footer input{background:#4264a5;color:white;border:none;border-radius:6px;font-size:14px;padding:9px 22px}
button { background:#ffd5a0 !important; font-size:28px!important;color:red!important; }
input,select{border:1px solid #777} label{margin-right:15px}
@media(prefers-color-scheme:dark){body{color:#dcdef6;background:#151621}main{background:#2b3045;border-color:#3c4561}form>textarea{background:#1b1e2d;border-color:#464965}}
@media(max-width:700px){main{margin:18px auto 0;padding:9px;width:100%}form>textarea{min-height:145px}h2{margin-bottom:5px}}
</style></head><body>
<main><h2>快速回复</h2><form id="reply"><textarea name="message" placeholder="写下你的回复…">今天也来分享一下我收藏的贴纸。</textarea><footer><input type="submit" value="发表回复"></footer></form></main>
</body></html>`;
async function pageFor(browser, file, width=1360, height=820, locale='zh-CN', dark=false) {
    const mobile=width<600;
    const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},isMobile:mobile,
        hasTouch:mobile,locale,colorScheme:dark?'dark':'light',reducedMotion:'reduce'});
    const page=await context.newPage();
    const issues=[],requests=[];
    page.setDefaultTimeout(4500);
    page.on('pageerror', e=>{issues.push(e.message);console.log('ERROR',e.message)});
    page.on('dialog',d=>{issues.push(d.message());return d.dismiss()});
    await context.route('**/*',route=>{
        const r=route.request(),url=new URL(r.url());
        if(r.resourceType()==='document' && url.origin==='https://forum.example') return route.fulfill({contentType:'text/html',body:pageHtml});
        if(r.resourceType()==='image'){
            requests.push(url.href);
            const num=Number(url.pathname.match(/(\d+)\.[a-z]+$/)?.[1] || 1);
            return route.fulfill({contentType:'image/svg+xml',body:graphic(1+(num-1)%20,(num-1)%4),headers:{'Access-Control-Allow-Origin':'*'}});
        }
        if (url.searchParams.get('s')?.endsWith('.GetList')) return route.fulfill({json:catalog()});
        if (url.searchParams.get('s')?.endsWith('.Get')) {
            const group=pack(+url.searchParams.get('id'));
            return route.fulfill({json:{ret:200,data:{content:JSON.stringify(group)}}});
        }
        issues.push(r.resourceType());
        return route.abort();
    });
    await page.goto('https://forum.example/');
    await page.evaluate(({locale,group})=>{
        const fixtures=Array.from({length:16},(_,i)=>'https://images.example/'+(i+1)+'.png');
        localStorage.StickerConf=JSON.stringify({language:locale,cacheImages:true,preloadImages:true,olimglists:[group.id]});
        localStorage.onlineraws=JSON.stringify([group]);
        localStorage.userimgst=JSON.stringify(fixtures);
        localStorage.imgmovePc=localStorage.imgmoveMb=JSON.stringify([0.03,0.82]);
        window.submitted=0;
        document.querySelector('form').onsubmit=event=>{event.preventDefault();window.submitted++;};
        const store=new Map();
        window.GM_getValue=(key,fallback)=>store.get(key)??fallback;
        window.GM_setValue=(key,val)=>store.set(key,val);
        window.GM_deleteValue=key=>store.delete(key);
        window.GM_listValues=()=>[...store.keys()];
        for(let i=0;i<12;i++)store.set('StickersPP:images:v1:data:'+(Date.now()+600000)+':17000:https://sticker.inari.site/cached/'+i+'.png','');
        // 不让预读时间影响前台加载断言。
        window.requestIdleCallback=()=>0;
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.testClipboard=text;}}});
    },{locale,group:{...pack(25),title:'KF娘'}});
    await page.addScriptTag({path:require.resolve('jquery/dist/jquery.min.js')});
    await page.addScriptTag({path:join(__dirname,'..',file)});
    const el=s=>page.locator(s);
    const click=s=>el(s).click();
    const tool=k=>click('.stickerpp-user-'+k);
    const tab=k=>click('#spp-tab-'+k);
    const group=k=>el('a.stickerpp-sub-menu[data-key="'+k+'"]');
    const s=async name=>{
        await page.mouse.move(0,0);
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        if(output && file==='Stickerspp.user.js'){
            mkdirSync(output,{recursive:true});
            await page.screenshot({path:join(output,locale+'-'+width+'-'+name+'.png')});
        }
        assert.deepEqual(issues,[]);
    };
    return {page,context,requests,issues,el,click,tool,tab,group,s};
}

async function check(browser,file,width,locale,dark) {
    const {page,context,el,tool,group,click,tab,s}=await pageFor(browser,file,width,width>600?820:844,locale,dark);
    try {
        await s('toolbar');
        await group('Userimg').click();
        await el('.stickerpp-tile[data-state="ready"]').last().waitFor();
        await s('stickers');
        await group('Userimg').click();
        await tool('i');
        await s('manage');
        await tool('y');
        await s('cloud');
        await tool('g');
        await s('groups');
        await tool('cfg');
        await s('settings');
        await tab('mascot');
        await s('mascot');
        await tab('packs');
        await s('packs');
        await tab('advanced');
        await s('advanced');
        await click('dialog[data-kind="settings"] [data-action="accept"]');
        if(width>600) await page.setViewportSize({ width, height:960 });
        await click('.stickerpp-md-mode');
        await s('markdown');
        await click('.realeditclick');
        await s('rich');
        console.log(file,locale,width,'PASS');
    } finally { await context.close(); }
}

async function checkInteractions(browser,file,width,locale,dark) {
    const { context,page,issues,el,tool,tab,click,group,s }=await pageFor(browser,file,width,width<500?810:820,locale,dark);
    const area=el('#reply textarea[name="message"]');
    const raw = await area.inputValue();
    const saved = key => page.evaluate(k=>JSON.parse(localStorage.StickerConf)[k],key);
    const escape = ()=>page.keyboard.press('Escape');
    const done = ()=>click('dialog[data-kind="settings"] [data-action="accept"]');
    const panel = '.spp-drawer';
    const isActive = async button=>assert.equal(await button.getAttribute('aria-expanded'),'true');
    const box = ()=>area.boundingBox();
    try {
        const start = await box();
        // 打开和关闭设置不挪动正文，不提交论坛表单。
        await tool('cfg');
        assert.deepEqual(await box(),start);
        assert.ok(await el('dialog[data-kind="settings"]').isVisible());
        assert.equal(await page.locator('#reply #spp-preferences').count(),0);
        const checkTarget=async selector=>assert.ok(await el(selector).evaluate(el=>{
            const b=el.getBoundingClientRect(), hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
            return hit===el || el.contains(hit);
        }),selector+' not clickable');
        await checkTarget('.stickerpp-language');
        await el('.stickerpp-language').selectOption('en');
        assert.equal(await saved('language'),'en');
        assert.equal(await el('.stickerpp-user-cfg').getAttribute('aria-label'),'Settings');
        assert.equal(await el('dialog[data-kind=settings] h2').textContent(),'Settings');
        await el('.stickerpp-language').selectOption(locale);
        await click('#markdown0');
        assert.equal(await saved('markdown'),true);
        await click('#spp-default-bbcode');
        assert.equal(await saved('markdown'),false);
        await click('.stickerpp-cache-use');
        assert.equal(await el('.stickerpp-cache-warm').isDisabled(),true);
        await click('.stickerpp-cache-use');
        assert.equal(await el('.stickerpp-cache-warm').isDisabled(),false);
        await tab('mascot');
        const image=el('#kanbanimg0'),size=el('#kanbansize0'),opacity=el('#kbopacity0');
        const logo='https://images.example/5.png';
        await image.fill(logo);
        await image.press('Enter');
        assert.equal(await saved('kanbanimg'),logo);
        await click('.stickerpp-res-hidekanban');
        assert.ok(await el('#stickerppkanban').isHidden());
        assert.equal(await saved('kanbanimg'),logo);
        await click('.stickerpp-res-hidekanban');
        await el('#stickerppkanban').waitFor({state:'visible'});
        assert.equal(await el('.stickerppkanban').getAttribute('src'),logo);
        await size.fill('125');
        await size.press('Enter');
        assert.equal(await saved('kanbansize'),'125');
        await opacity.fill('200');
        await opacity.press('Enter');
        assert.equal(await opacity.getAttribute('aria-invalid'),'true');
        assert.notEqual(await saved('kbopacity'),'200');
        await click('#spp-preferences .stickerpp-copy-log');
        const log=await page.evaluate(()=>JSON.parse(window.testClipboard));
        assert.equal(log.source,'settings');
        assert.equal(log.event,'prefs.invalidOpacity');
        assert.ok(!JSON.stringify(log).includes(logo));
        await done();
        assert.ok(await image.isVisible());
        await click('.stickerpp-res-kbopacity');
        assert.equal(await opacity.inputValue(),'100');
        assert.equal(await el('#spp-preferences .stickerpp-copy-log').isVisible(),false);
        const range=el('[data-control=kbopacity]');
        await range.press('ArrowLeft');
        assert.equal(await opacity.inputValue(),'99');
        assert.equal(await saved('kbopacity'),'99');
        await tab('packs');
        await click('[data-all=no]');
        assert.deepEqual(await saved('lcimglists'),[]);
        assert.equal(await el('.locbt:checked').count(),0);
        await click('[data-all=yes]');
        assert.equal((await saved('lcimglists')).length,10);
        await click('.locbt[value="1"]');
        assert.equal(await group('_S1').count(),0);
        await click('.spp-open-shop');
        await el('.sticker-item').first().waitFor();
        await escape();
        assert.equal(await el('[data-page=packs]').getAttribute('aria-selected'),'true');
        await tab('advanced');
        await click('#writeable0');
        const ids=el('#olimglists0');
        await ids.fill('１，２');
        await ids.press('Enter');
        await page.waitForFunction(()=>JSON.parse(localStorage.StickerConf).olimglists?.join(',')==='1,2');
        await click('.stickerpp-res-all');
        await escape();
        assert.equal(await saved('kanbansize'),'125');
        await done();
        assert.deepEqual(await box(),start);
        assert.equal(await area.inputValue(),raw);
        assert.deepEqual(await page.evaluate(()=>Array.from(new FormData(document.querySelector('form')).keys())),['message']);

        await tool('i');
        await isActive(el('.stickerpp-user-i'));
        await tool('y');
        assert.ok(await el('.stickerpp-diy-panel').isHidden());
        assert.ok(await el('.stickerpp-user-log').isVisible());
        assert.ok(await el('.stickerpp-user-out').isHidden());
        await tool('y');
        assert.ok(await el(panel).isHidden());
        await tool('g');
        if(width>600) assert.ok(await el('.spp-find input').evaluate(n=>n===document.activeElement));
        await el('.spp-find input').fill('not-a-pack');
        assert.ok(await el('.spp-no-groups').isVisible());
        await escape();
        assert.ok(await el('.spp-no-groups').isHidden());
        assert.ok(await el(panel).isVisible());
        await el('.spp-find input').fill('ＢＢＣｏｄｅ');
        await page.keyboard.press('Enter');
        await isActive(group('Shortcut'));
        await escape();
        assert.ok(await el(panel).isHidden());
        await group('Userimg').click();
        const first=el('.stickerpp-image-panel[data-key="Userimg"] .stickerpp-tile').first();
        if (width < 500) {
            await first.tap();
            await first.tap();
            assert.equal(await el('.stickerpp-zoom-in').count(),0);
        } else {
            await first.hover();
            assert.ok(await el('.stickerpp-zoom-in').isVisible());
            await first.click();
            await first.click();
            await page.mouse.move(0,0);
            assert.equal(await el('.stickerpp-zoom-in').count(),0);
        }
        assert.equal((await area.inputValue()).split('[img]').length,3);
        await first.evaluate(tile=>{window.currentTile=tile;});
        await tool('cfg');
        await click('.stickerpp-cache-warm');
        await tab('packs');
        await click('.locbt[value="1"]');
        await done();
        await isActive(group('Userimg'));
        assert.equal(await first.evaluate(tile=>tile===window.currentTile && tile.dataset.state==='ready'),true);
        await first.focus();
        await escape();
        assert.ok(await el(panel).isHidden());
        await area.fill('**测试**');
        await click('.stickerpp-md-mode');
        assert.equal(await area.inputValue(),'[b]测试[/b]');
        await click('.spp-copy-source');
        assert.equal(await page.evaluate(()=>window.testClipboard),'[b]测试[/b]');
        await click('.spp-plain');
        assert.equal(await el('.spp-plain').getAttribute('aria-pressed'),'true');
        assert.equal(await area.inputValue(),'[b]测试[/b]');
        await click('.realeditclick');
        assert.equal(await el('.StickerPPHtmlEditer b').textContent(),'测试');
        await group('Shortcut').click();
        await el('.StickerPPHtmlEditer').focus();
        await escape();
        assert.ok(await el(panel).isHidden());
        assert.ok(await el('.StickerPPHtmlEditer').evaluate(n=>n===document.activeElement));
        await click('.spp-plain');
        assert.equal(await area.inputValue(),'[b]测试[/b]');
        for(const [action,tag] of [['foreColor','color'],['backColor','backcolor']]) {
            await area.fill('ABC');
            await click('.realeditclick');
            await el('.StickerPPHtmlEditer').evaluate(editor=>{
                editor.focus();
                const selection=document.getSelection();
                selection.setBaseAndExtent(editor.firstChild,1,editor.firstChild,2);
            });
            await el('input[data-edit="'+action+'"]').evaluate(picker=>{
                picker.focus();
                picker.value='#123456';
                picker.dispatchEvent(new Event('change',{bubbles:true}));
            });
            await click('.spp-plain');
            assert.equal(await area.inputValue(),'A['+tag+'=#123456]B[/'+tag+']C');
        }
        assert.equal(await page.evaluate(()=>window.submitted),0);
        assert.deepEqual(issues,[]);
        console.log(file,width,locale,'PASS preferences and toolbar interactions');
    } finally { await context.close(); }
}
async function checkLayouts(browser,file,width,height,locale,dark) {
    const {page,context,el,click,tool,tab,s,group}=await pageFor(browser,file,width,height,locale,dark);
    try {
        const names= require('../locales/'+locale+'.json');
        const read = () => page.evaluate(() => {
            const issues=[];
            const selectors=['.stickerpp-menu','.spp-head','.spp-actions','.spp-modes','.spp-rail','.spp-drawer',
                '#spp-preferences','.spp-pref-pages','.spp-pref-nav','[role=tabpanel]','.spp-line','.spp-tools','.StickerPPHtmlediterF'];
            for(const el of document.querySelectorAll(selectors.join(','))) {
                const rect=el.getBoundingClientRect();
                if (!rect.width) continue;
                if (rect.x < -1 || rect.right>innerWidth+1 || el.scrollWidth>el.clientWidth+2) issues.push((el.id||el.className)+' '+rect.x+'/'+rect.right+' '+el.clientWidth+'/'+el.scrollWidth);
            }
            const modes=document.querySelector('.spp-modes');
            const buttons=[...document.querySelectorAll('.spp-actions .spp-button')];
            if (new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().y))).size>1) issues.push('extra row of action buttons');
            if (modes.clientHeight>50) issues.push('mode labels wrap');
            if (document.documentElement.scrollWidth>innerWidth+1) issues.push('page scrolls horizontally');
            return issues;
        });
        const validate = async name=>{
            await s(name);
            const issues=await read();
            assert.deepEqual(issues,[],locale+' '+width+' '+name+' '+issues.join('; '));
        };
        await validate('bar');
        const personal = await group('Userimg').boundingBox(), strip = await el('.stickerpp-links').boundingBox();
        assert.ok(personal.x >= strip.x-1 && personal.x+personal.width <= strip.x+strip.width+1);
        assert.equal(await el('.stickerpp-user-y').getAttribute('aria-label'),names['toolbar.cloud']);
        if(await el('.spp-forward').isVisible()) {
            await click('.spp-forward');
            assert.ok(await el('.stickerpp-links').evaluate(strip=>{
                const left = strip.getBoundingClientRect().left + 3;
                const last = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
                const aligned = Array.from(strip.children).some(n=>Math.abs(n.getBoundingClientRect().left-left)<=1);
                return strip.scrollLeft>0 && (last || aligned);
            }));
            await click('.spp-back');
        }
        await group('Shortcut').focus();
        await page.keyboard.press('End');
        await page.keyboard.press('Enter');
        assert.equal(await group('_Pack25').getAttribute('aria-expanded'),'true');
        await validate('end');
        await page.keyboard.press('Escape');
        assert.ok(await el('.spp-drawer').isHidden());
        await tool('g');
        await validate('directory');
        await tool('loc');
        await validate('local');
        await tab('general');
        await validate('general');
        await page.keyboard.press('ArrowRight');
        assert.equal(await el('#spp-tab-appearance').getAttribute('aria-selected'),'true');
        await validate('appearance');
        await page.keyboard.press('ArrowRight');
        assert.equal(await el('#spp-tab-mascot').getAttribute('aria-selected'),'true');
        await validate('look');
        await tab('upload');
        await validate('upload');
        await el('[data-upload=preset]').selectOption('custom');
        await validate('upload-custom');
        await tab('advanced');
        await validate('api');
        await click('.stickerpp-res-olimglists');
        await click('dialog[data-kind=confirm] [data-action=cancel]');
        assert.equal(await el('#olimglists0').inputValue(),'25');
        await page.keyboard.press('Escape');
        assert.equal(await el('dialog[open]').count(),0);
        await click('.realeditclick');
        await validate('format');
        assert.equal(await page.evaluate(()=>window.submitted),0);
        console.log('PASS layout',locale,width,height);
    }finally{await context.close();}
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
    try {
        await check(browser,'Stickerspp.user.js',1360,'zh-CN',false);
        await check(browser,'Stickerspp.user.js',390,'zh-CN',true);
        await checkInteractions(browser,'Stickerspp.user.js',1360,'zh-CN',false);
        await checkInteractions(browser,'Stickersppg.user.js',390,'zh-TW',true);
        let failed=0;
        for(const args of [[320,640,'ja',true],[360,740,'zh-TW',false],[375,812,'en',false],[568,320,'en',true],
            [768,1024,'ja',false],[980,720,'en',true],[1802,686,'zh-CN',false]]) {
            try { await checkLayouts(browser,'Stickerspp.user.js',...args); }
            catch(error) { failed++; console.log('LAYOUT FAILED',args,error.message.slice(0,500)); }
        }
        assert.equal(failed,0);
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
