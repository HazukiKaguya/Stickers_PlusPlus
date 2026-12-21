const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {Script} = require('node:vm');
const {JSDOM, VirtualConsole} = require('jsdom');
const jquery = require('jquery');
const {photoFixture} = require('./photo-helpers.cjs');
const tick = () => new Promise(setImmediate);

function page(t,script,frame=false) {
    const errors=[], requests=[];
    const virtualConsole=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
    const dom=new JSDOM('<!doctype html><form>'+(frame?'<iframe id="e_iframe"></iframe>':'')+
        '<textarea name="message">甲乙</textarea></form><input type="text">',{
        runScripts:'outside-only',url:'https://forum.example/',virtualConsole
    });
    const {window:w}=dom, doc=w.document, $=jquery(w), photo=photoFixture(w);
    t.after(()=>{w.close();assert.deepEqual(errors,[]);});
    w.localStorage.StickerConf=JSON.stringify({language:'zh-CN',showMascot:false,cacheImages:false,preloadImages:false});
    $.ajax=options=>{
        const request=$.Deferred();
        request.abort=()=>{request.aborted=true;};
        requests.push({request,options});
        return request;
    };
    script.runInContext(dom.getInternalVMContext());
    const area=doc.querySelector('textarea');
    const file=new w.File(['secret'],'private.png',{type:'image/png'});
    function paste(target=area, data={files:[file]}) {
        const event=new target.ownerDocument.defaultView.Event('paste',{bubbles:true,cancelable:true});
        event.clipboardData=data;
        target.dispatchEvent(event);
        return event.defaultPrevented;
    }
    const done=()=>requests.at(-1).request.resolve({status:true,data:{links:{url:'https://images.example/export.webp'}}});
    return {w,doc,area,file,paste,requests,done,...photo};
}

for (const file of ['Stickerspp.user.js','Stickersppg.user.js']) {
    const script=new Script(readFileSync(join(__dirname,'..',file),'utf8'),{filename:file});
    test(file+' 复制图片被拒绝时可继续编辑，不上传，不写入回复或日志原图',async t=>{
        const f=page(t,script);
        f.w.ClipboardItem=class {constructor(data){this.data=data;}};
        Object.defineProperty(f.w.navigator,'clipboard',{value:{write:async items=>{
            assert.equal((await items[0].data['image/png']).type,'image/png');
            throw new Error('denied');
        }}});
        f.paste();
        await tick();
        f.find('.photo-copy').click();
        await tick();
        assert.match(f.find('.error-box').textContent,/剪贴板/);
        assert.deepEqual(f.encoded,[[3400,1700,'image/png',undefined]]);
        assert.equal(f.requests.length,0);
        assert.equal(f.area.value,'甲乙');
        assert.equal(f.find('.photo-save').disabled,false);
    });
    test(file+' 选图、粘贴和拖放偏好独立，未接管的拖放和文字不受影响',async t=>{
        const f=page(t,script);
        const drop=(files)=>{
            const event=new f.w.Event('drop',{bubbles:true,cancelable:true});
            event.dataTransfer={files};
            f.area.dispatchEvent(event);
            return event.defaultPrevented;
        };
        assert.equal(drop([f.file]),false);
        const change=(key,value)=>{
            const el=f.doc.querySelector('[data-upload="'+key+'"]');
            el.value=value;
            el.dispatchEvent(new f.w.Event('change',{bubbles:true}));
        };
        change('pick','edit');
        change('paste','direct');
        change('drop','edit');
        change('preset','custom');
        change('format','png');
        change('limit','1920');
        assert.ok(f.doc.querySelector('.spp-upload-quality').hidden);
        const picker=f.doc.querySelector('.stickerpp-user-p');
        Object.defineProperty(picker,'files',{value:[f.file]});
        picker.dispatchEvent(new f.w.Event('change',{bubbles:true}));
        assert.equal(f.requests.length,0);
        await f.finish();
        assert.deepEqual(f.encoded,[[1920,960,'image/png',undefined]]);
        f.done();
        assert.equal(drop([f.file,f.file]),true);
        assert.equal(drop([]),false);
        assert.equal(drop([f.file]),true);
        await tick();
        f.find('[data-action=cancel]').click();
        assert.equal(f.requests.length,1);
        f.paste();
        assert.equal(f.requests.length,2);
        assert.equal(f.requests[1].options.data.get('file').name,'private.png');
        assert.equal(f.encoded.length,1);
    });
    test(file+' 纯文本粘贴保留原生行为，读取剪贴板条目后取消不发送、不编码',async t=>{
        const f=page(t,script);
        assert.equal(f.paste(f.area,{files:[],items:[{kind:'string',type:'text/plain'}]}),false);
        assert.equal(f.paste(f.doc.querySelector('input[type=text]')),false);
        f.area.setSelectionRange(0,1);
        let bubbles=0;
        f.doc.addEventListener('paste',()=>bubbles++,true);
        assert.ok(f.paste(f.area,{items:[{kind:'file',type:'image/png',getAsFile:()=>f.file}]}));
        await tick();
        assert.equal(bubbles,0);
        assert.equal(f.doc.querySelector('.photo-editor'),null);
        assert.ok(f.find('.photo-editor'));
        f.find('[data-action=cancel]').click();
        assert.deepEqual([f.area.value,f.area.selectionStart,f.area.selectionEnd],['甲乙',0,1]);
        assert.deepEqual(f.encoded,[]);
        assert.equal(f.requests.length,0);
    });
    test(file+' Markdown 只在确认后写入压缩文件对应的语法，重复点击只发一次',async t=>{
        const f=page(t,script);
        f.doc.querySelector('.stickerpp-md-mode').click();
        const input=f.doc.querySelector('.stickerpp-md-source');
        input.setSelectionRange(1,1);
        assert.ok(f.paste(input));
        await f.finish();
        f.find('[data-action=accept]').click();
        assert.equal(f.requests.length,1);
        assert.equal(f.requests[0].options.data.get('file').name.includes('private'),false);
        assert.equal(input.value,'甲乙');
        f.done();
        assert.equal(input.value,'甲![](https://images.example/export.webp)乙');
        assert.equal(f.area.value,'甲[img]https://images.example/export.webp[/img]乙');
    });
    test(file+' 原生 iframe 收到粘贴时保留原选区，移除后不再监听',async t=>{
        const f=page(t,script,true), iframe=f.doc.querySelector('iframe');
        const doc=iframe.contentDocument;
        doc.body.textContent='甲乙';
        doc.getSelection().collapse(doc.body.firstChild,1);
        assert.ok(f.paste(doc.body));
        assert.equal(f.requests.length,0);
        await f.finish();
        f.done();
        assert.match(doc.body.innerHTML,/甲<img .*export\.webp.*>乙/);
        const body=doc.body;
        iframe.remove();
        await tick();
        assert.equal(f.requests.length,1);
        assert.ok(!body.isConnected || !iframe.isConnected);
    });
    test(file+' 解码或压缩失败不会退回原图，压缩未完成时关闭不会上传',async t=>{
        const f=page(t,script), original=f.w.createImageBitmap;
        f.w.createImageBitmap=async()=>{throw Error('bad image');};
        f.paste();
        await tick();
        assert.match(f.find('.error-box').textContent,/无法读取/);
        assert.equal(f.find('[data-action=accept]').disabled,true);
        f.find('[data-action=cancel]').click();
        f.w.createImageBitmap=original;
        f.w.HTMLCanvasElement.prototype.toBlob=fn=>fn(null);
        f.paste();
        await f.finish();
        assert.match(f.find('.error-box').textContent,/导出失败/);
        let finishBlob;
        f.w.HTMLCanvasElement.prototype.toBlob=fn=>{finishBlob=fn;};
        await f.finish();
        f.find('[data-action=cancel]').click();
        finishBlob(new f.w.Blob(['late'],{type:'image/webp'}));
        await tick();
        assert.equal(f.requests.length,0);
        assert.equal(f.area.value,'甲乙');
    });
    test(file+' 编辑时切换账号、移除原稿或替换回复字段不会上传或覆盖新内容',async t=>{
        const f=page(t,script);
        f.paste();
        f.w.localStorage.logindata=JSON.stringify([33,'changed']);
        await f.finish();
        assert.match(f.find('.error-box').textContent,/账号/);
        f.find('[data-action=cancel]').click();
        f.paste();
        f.area.value='新草稿';
        await f.finish();
        assert.match(f.find('.error-box').textContent,/草稿/);
        assert.equal(f.requests.length,0);
        f.find('[data-action=cancel]').click();
        f.paste();
        await f.finish();
        f.find('[data-action=cancel]').click();
        assert.equal(f.requests[0].request.aborted,true);
        f.done();
        assert.equal(f.area.value,'新草稿');
    });
}
