'use strict';
// 可选离线回归。node scripts/check-image-editor.cjs [截图目录]，不读系统剪贴板或访问真实图床。
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {mkdirSync} = require('node:fs');
const {drawSamplePost} = require('./fixtures/image-editor.cjs');
const output = process.argv[2];

async function check(browser,filename,width,language) {
    const mobile = width < 640;
    const context = await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:true,
        locale:language, isMobile:mobile,hasTouch:mobile,colorScheme:mobile?'dark':'light',
        viewport:{width,height:mobile?800:900}});
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror',error=>errors.push(error.message));
        await context.route('**/*',route=>{
            if (route.request().url()==='https://forum.example/') return route.fulfill({contentType:'text/html',body:
                '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
                '<style>body{font:16px system-ui;background:#eef1f8;margin:3vw}textarea{width:100%;height:100px}</style>'+
                '<form><h3>快捷回复</h3><textarea name="message">甲乙</textarea><textarea name="note">另一份草稿</textarea></form>'});
            errors.push('Unexpected network');
            return route.abort();
        });
        await page.goto('https://forum.example/');
        await page.addScriptTag({path:require.resolve('jquery/dist/jquery.min.js')});
        await page.addScriptTag({content:drawSamplePost.toString()});
        await page.evaluate(language=>{
            localStorage.StickerConf=JSON.stringify({language,cacheImages:false,preloadImages:false,showMascot:false});
            localStorage.logindata=JSON.stringify([9,'session','test-image-token']);
            const attach=Element.prototype.attachShadow;
            Element.prototype.attachShadow=function(options){
                const root=attach.call(this,options);
                if(options.mode==='closed') window.editorRoot=root;
                return root;
            };
            window.field=document.querySelector('textarea');
            window.network=[];
            window.bubbled=0;
            document.addEventListener('paste',()=>window.bubbled++,true);
            window.jQuery.ajax=opts=>{
                const req=window.jQuery.Deferred();
                req.abort=()=>{window.aborted=true;req.reject({status:0},'abort');};
                network.push({req,file:opts.data.get('file'),keys:[...opts.data.keys()],auth:opts.headers?.Authorization});
                return req;
            };
            window.encoded=[];
            const toBlob=HTMLCanvasElement.prototype.toBlob;
            HTMLCanvasElement.prototype.toBlob=function(callback,type,quality){
                encoded.push(type);
                return toBlob.call(this,callback,type,quality);
            };
            window.makeFile=async(w,h)=>{
                const canvas=drawSamplePost(w,h);
                const blob=await new Promise(r=>toBlob.call(canvas,r,'image/png'));
                window.sample=new File([blob],'original-secret.png',{type:'image/png'});
            };
            window.paste=(el=field)=>{
                const dt=new DataTransfer();
                dt.items.add(sample);
                el.focus();
                el.setSelectionRange?.(1,1);
                return el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}));
            };
            window.findTool=s=>editorRoot.querySelector(s);
            window.inspect=async blob=>{
                const img=await createImageBitmap(blob);
                const canvas=document.createElement('canvas');
                canvas.width=img.width;canvas.height=img.height;
                const c=canvas.getContext('2d');
                c.drawImage(img,0,0);
                const pixel=(x,y)=>[...c.getImageData(Math.floor(x*img.width),Math.floor(y*img.height),1,1).data];
                return {w:img.width,h:img.height,type:blob.type,solid:pixel(.7,.2),transparent:pixel(.996,.004)};
            };
        },language);
        await page.addScriptTag({path:join(__dirname,'..',filename)});
        const click=selector=>page.evaluate(s=>{
            const el=findTool(s);
            if(!el || el.disabled) throw Error('Disabled or missing '+s);
            el.click();
        },selector);
        const ready=()=>page.waitForFunction(()=>window.editorRoot?.querySelector('.photo-save:enabled'));
        const select=name=>click('[data-tool="'+name+'"]');
        const finish=()=>click('[data-action="accept"]');
        const drag=async (x1,y1,x2,y2)=>{
            const box=await page.evaluate(()=>findTool('.photo-layer').getBoundingClientRect().toJSON());
            const x=t=>box.x+t*box.width, y=t=>box.y+t*box.height;
            await page.mouse.move(x(x1),y(y1));
            await page.mouse.down();
            await page.mouse.move(x(x2),y(y2),{steps:6});
            await page.mouse.up();
        };
        const snap=async name=>{
            if(!output) return;
            await page.mouse.move(1,1);
            await page.screenshot({path:join(output,name+'-'+width+'.png'),animations:'disabled'});
        };
        await page.evaluate(()=>makeFile(3200,1800));
        assert.equal(await page.evaluate(()=>paste()),false);
        await ready();
        await page.evaluate(()=>Promise.all(findTool('dialog').getAnimations().map(a=>a.finished)));
        await snap('start');
        assert.deepEqual(await page.evaluate(()=>[bubbled,network.length,encoded.length,field.value]),[0,0,0,'甲乙']);
        assert.ok(await page.evaluate(()=>findTool('.body').scrollWidth<=findTool('.body').clientWidth+1));
        await drag(.15,.332,.378,.385);
        await select('arrow');
        await drag(.54,.67,.664,.67);
        await select('rect');
        await drag(.674,.596,.765,.762);
        await select('text');
        await page.keyboard.type('Moon');
        await page.keyboard.press('Enter');
        await drag(.438,.67,.438,.67);
        await page.keyboard.press('Control+z');
        await page.keyboard.press('Control+y');
        await select('arrow');
        await snap('editor');
        if (mobile) {
            // 使用浏览器触摸事件测试画笔和撤销，不能将鼠标模拟等同于触摸。
            await select('pen');
            const rect=await page.evaluate(()=>findTool('.photo-layer').getBoundingClientRect().toJSON());
            // 在空白处测画笔，避开缩放后的文字边沿。
            await page.evaluate(()=>{findTool('.photo-weight input').value=5;});
            const samplePixel=()=>page.evaluate(()=> {
                const canvas=findTool('.photo-paper canvas');
                return [...canvas.getContext('2d').getImageData(canvas.width*.45,canvas.height*.425,1,1).data];
            });
            const before=await samplePixel();
            const session=await context.newCDPSession(page);
            for(const [type,x] of [['touchStart',.36],['touchMove',.54],['touchEnd',null]]) {
                await session.send('Input.dispatchTouchEvent',{type,touchPoints:x===null?[]:[
                    {x:rect.x+rect.width*x,y:rect.y+rect.height*.425}
                ]});
            }
            await session.detach();
            assert.deepEqual(await samplePixel(),[239,65,75,255]);
            await click('[data-spp-title="editor.undo"]');
            assert.deepEqual(await samplePixel(),before);
        }
        await select('cover');
        await drag(.13,.265,.305,.324);
        await click('[data-spp-title="photo.rotate"]');
        await click('[data-spp-title="photo.zoomIn"]');
        await click('[data-spp-title="photo.pan"]');
        const beforePan=await page.evaluate(()=>findTool('.photo-viewport').scrollTop);
        await drag(.5,.5,.5,.4);
        assert.ok(await page.evaluate(()=>findTool('.photo-viewport').scrollTop)>beforePan);
        await click('[data-spp-text="photo.fit"]');
        assert.deepEqual(await page.evaluate(()=>[network.length,encoded.length]),[0,0]);
        const download=page.waitForEvent('download');
        await click('.photo-save');
        const saved=await download;
        assert.match(saved.suggestedFilename(),/^sticker-\d+\.png$/);
        const data=await (await saved.createReadStream()).toArray();
        const png=await page.evaluate(async base64=>inspect(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],
            {type:'image/png'})),Buffer.concat(data).toString('base64'));
        assert.deepEqual(png,{w:1800,h:3200,type:'image/png',solid:[20,21,27,255],transparent:[0,0,0,0]});
        assert.deepEqual(await page.evaluate(()=>[network.length,encoded]),[0,['image/png']]);
        await finish();
        await page.evaluate(()=>findTool('[data-action=accept]').click());
        await page.waitForFunction(()=>network.length===1);
        const posted=await page.evaluate(async()=>[await inspect(network[0].file),network[0].auth,network[0].keys,network[0].file.name]);
        const [upload,auth,keys,name]=posted;
        assert.deepEqual([upload.w,upload.h,upload.type,auth,keys],[1440,2560,'image/webp','Bearer test-image-token',['file']]);
        assert.match(name,/^sticker-\d+\.webp$/);
        assert.ok(upload.solid.slice(0,3).every(c=>c<40));
        assert.equal(upload.transparent[3],0);
        await page.evaluate(()=>{network[0].req.reject({status:503},'error');});
        await ready();
        assert.ok(await page.evaluate(()=>!findTool('.error-box').hidden));
        await finish();
        await page.waitForFunction(()=>network.length===2);
        await page.evaluate(()=>{network[1].req.resolve({status:true,data:{links:{url:'https://example.org/ok.webp'}}});});
        assert.deepEqual(await page.evaluate(()=>[field.value,document.querySelector('[name=note]').value]),
            ['甲[img]https://example.org/ok.webp[/img]乙','另一份草稿']);
        await page.evaluate(()=>paste());
        await ready();
        await page.keyboard.press('Escape');
        assert.deepEqual(await page.evaluate(()=>[network.length,encoded.length,field.selectionStart,field.selectionEnd]),[2,3,1,1]);
        await page.evaluate(()=>paste());
        await ready();
        await finish();
        await page.waitForFunction(()=>network.length===3);
        await click('[data-action=cancel]');
        assert.equal(await page.evaluate(()=>aborted),true);
        assert.deepEqual(errors,[]);
        console.log('PASS',filename,width,language,'PNG, WebP, rotation, transparency, privacy, retry, cancel');
    } finally { await context.close(); }
}
(async()=>{
    if (output) mkdirSync(output,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
    try {
        for (const [width,lang] of [[1280,'zh-CN'],[390,'zh-CN'],[320,'en'],[375,'ja'],[768,'zh-TW']]) {
            await check(browser,width>=640?'Stickerspp.user.js':'Stickersppg.user.js',width,lang);
        }
    } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
