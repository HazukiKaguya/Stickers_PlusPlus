// 编辑过程仅保留一份解码图和绘图命令。保存和上传各从原图重绘，缩放预览不降低导出画质。
function imageScene(bitmap) {
    const history = [], future = [];
    const {width, height} = bitmap;
    const original = {x:0,y:0,w:width,h:height};
    let box = original;
    let turn = 0;
    function dimensions(limit) {
        const k = Math.min(1, limit / Math.max(box.w,box.h));
        const w = Math.max(1, Math.round(box.w * k)), h = Math.max(1, Math.round(box.h * k));
        return turn % 2 ? [h, w] : [w, h];
    }

    // 裁剪框始终记录在未旋转的原图中。标注按落笔时的裁剪框和方向映射到当前视图。
    function cropBox({x,y,w,h}) {
        const right = box.w - y - h, bottom = box.h - x - w;
        const [left,top] = [[x,y],[y,bottom],[box.w-x-w,box.h-y-h],[right,x]][turn];
        return {x:box.x+left, y:box.y+top, w:turn%2?h:w, h:turn%2?w:h};
    }
    function orient(ctx, angle, from) {
        const [w,h] = dimensions(Infinity);
        const {canvas} = ctx;
        ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, canvas.width / 2, canvas.height / 2);
        ctx.rotate(turn * Math.PI / 2);
        ctx.translate(from.x-box.x+(from.w-box.w)/2, from.y-box.y+(from.h-box.h)/2);
        ctx.rotate(-angle * Math.PI / 2);
        ctx.translate(-(angle % 2 ? from.h : from.w) / 2, -(angle % 2 ? from.w : from.h) / 2);
    }
    function redact(ctx, op) {
        const m = ctx.getTransform();
        const mapX = p => m.a * p.x + m.c * p.y + m.e;
        const mapY = p => m.b * p.x + m.d * p.y + m.f;
        const {a,b} = op;
        const left = Math.max(0, Math.floor(Math.min(mapX(a),mapX(b))));
        const top = Math.max(0, Math.floor(Math.min(mapY(a),mapY(b))));
        const w = Math.min(ctx.canvas.width, Math.ceil(Math.max(mapX(a),mapX(b)))) - left;
        const h = Math.min(ctx.canvas.height, Math.ceil(Math.max(mapY(a),mapY(b)))) - top;
        if (w < 1 || h < 1) return;
        ctx.resetTransform();
        if (op.tool === 'cover') {
            ctx.fillStyle = '#14151b';
            ctx.fillRect(left,top,w,h);
            return;
        }
        const grid = document.createElement('canvas');
        const block = Math.max(6, op.weight * 5 * Math.hypot(m.a,m.b));
        grid.width = Math.max(1, Math.round(w / block));
        grid.height = Math.max(1, Math.round(h / block));
        const sample = grid.getContext('2d');
        sample.imageSmoothingQuality = 'high';
        sample.drawImage(ctx.canvas,left,top,w,h,0,0,grid.width,grid.height);
        // 替换选区，避免带透明度的色块叠加时仍能看到原图。
        ctx.clearRect(left,top,w,h);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(grid,left,top,w,h);
        grid.width = grid.height = 0;
    }
    function draw(canvas, op, draft = false) {
        if (op.tool === 'rotate' || op.tool === 'crop') return;
        const ctx = canvas.getContext('2d');
        ctx.save();
        try {
            orient(ctx, op.turn, op.box || box);
            const {a,b,tool,color,weight} = op;
            const dx = b.x - a.x, dy = b.y - a.y;
            ctx.fillStyle = ctx.strokeStyle = color;
            ctx.lineWidth = weight;
            ctx.lineCap = ctx.lineJoin = 'round';
            if (tool === 'cover' || tool === 'mosaic') {
                if (!draft) { redact(ctx,op); return; }
                ctx.fillStyle = tool === 'cover' ? '#14151b' : '#232135aa';
                ctx.fillRect(a.x,a.y,dx,dy);
                ctx.strokeStyle = 'white';
                ctx.lineWidth = Math.max(1,weight/2);
                ctx.setLineDash([weight*2,weight]);
                ctx.strokeRect(a.x,a.y,dx,dy);
            } else if (tool === 'rect') {
                ctx.strokeRect(a.x,a.y,dx,dy);
            } else if (tool === 'text') {
                const size = weight * 6;
                ctx.font = 'bold ' + size + 'px system-ui,sans-serif';
                ctx.textBaseline = 'middle';
                ctx.lineWidth = size / 9;
                ctx.strokeStyle = color === '#151820' ? '#fff' : '#151820';
                ctx.strokeText(op.text,b.x,b.y);
                ctx.fillText(op.text,b.x,b.y);
            } else if (tool === 'arrow') {
                const length = Math.hypot(dx,dy);
                const tip = Math.min(length * .52, weight * 4.6);
                ctx.translate(a.x,a.y);
                ctx.rotate(Math.atan2(dy,dx));
                ctx.beginPath();
                ctx.moveTo(0,0);
                ctx.lineTo(length-tip*.65,0);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(length,0);
                ctx.lineTo(length-tip,tip*.48);
                ctx.lineTo(length-tip*.76,0);
                ctx.lineTo(length-tip,-tip*.48);
                ctx.closePath();
                ctx.fill();
            } else if (tool === 'pen') {
                ctx.beginPath();
                ctx.moveTo(a.x,a.y);
                for (const p of op.points) ctx.lineTo(p.x,p.y);
                ctx.lineTo(b.x,b.y);
                ctx.stroke();
            }
        } finally { ctx.restore(); }
    }
    function render(canvas,limit) {
        [canvas.width, canvas.height] = dimensions(limit);
        const ctx = canvas.getContext('2d');
        ctx.save();
        orient(ctx,0,box);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
        ctx.restore();
        for (const op of history) draw(canvas,op);
    }
    function commit(op) {
        op.box = box;
        future.length = 0;
        history.push(op);
        if (op.tool === 'rotate') turn = (turn + 1) % 4;
        if (op.tool === 'crop') box = op.result = cropBox(op.region);
    }
    function step(redo) {
        const op = (redo ? future : history).pop();
        if (!op) return;
        (redo ? history : future).push(op);
        if (op.tool === 'rotate') turn = (turn + (redo ? 1 : 3)) % 4;
        if (op.tool === 'crop') box = redo ? op.result : op.box;
    }
    return {dimensions, render, draw, commit, step, get edge() {return Math.max(box.w,box.h);},
        get turn() {return turn;}, get undoable() {return !!history.length;}, get redoable() {return !!future.length;}};
}

async function decodeClipboardImage(file) {
    if (typeof createImageBitmap === 'function') return createImageBitmap(file);
    const localUrl = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = localUrl;
        await img.decode();
        const still = document.createElement('canvas');
        still.width = img.naturalWidth;
        still.height = img.naturalHeight;
        still.getContext('2d').drawImage(img,0,0);
        return still;
    } finally { URL.revokeObjectURL(localUrl); }
}

async function encodeImageScene(scene, settings) {
    const canvas = document.createElement('canvas');
    try {
        // 导出像素只来自扁平化画布，不复制原文件、EXIF 或任何可移除的遮挡图层。
        scene.render(canvas, settings?.limit || Infinity);
        const format = settings?.format || 'png';
        if (format === 'jpeg') {
            const ctx = canvas.getContext('2d');
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#fff';
            ctx.fillRect(0,0,canvas.width,canvas.height);
        }
        const quality = format === 'png' ? undefined : settings.quality/100;
        const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/'+format,quality));
        const extension = {'image/png':'png','image/webp':'webp','image/jpeg':'jpg'}[blob?.type];
        if (!blob?.size || !extension) throw Error('Canvas export failed');
        return new File([blob], 'sticker-' + Date.now() + '.' + extension, {type:blob.type});
    } finally { canvas.width = canvas.height = 0; }
}

// 粘贴窗口使用封闭的影子树，原图不进入论坛 DOM、贴纸缓存或看板。
function openImageEditor(state, file) {
    const {node, label, button, panel} = sppUi;
    const view = panel({title:'photo.title',kind:'upload',symbol:'image',privateForm:true});
    view.dialog.classList.add('photo-editor');
    const session = localStorage.logindata, endpoint = iApi;
    const settings = uploadSettings();
    const form = state.textArea.form, frame = state.frame?.contentDocument;
    const visual = state.visual, markdown = state.markdown;
    const target = frame?.body || (visual ? state.editor : markdown ? state.source : state.textArea);
    const selection = target.ownerDocument.getSelection();
    const range = selection?.rangeCount && target.contains(selection.getRangeAt(0).commonAncestorContainer)
        ? selection.getRangeAt(0).cloneRange() : null;
    const caret = !frame && !visual && [target.selectionStart, target.selectionEnd, target.selectionDirection];
    const draft = caret ? target.value : target.innerHTML;
    let scene, bitmap, pending, drawing, observer, paintFrame, zoom = 1, panning = false;
    let tool = 'mosaic', color = '#ef414b', work = 'photo.loading';
    const meta = node('span','photo-meta muted');
    view.closeButton.before(meta);
    const bar = node('div','photo-bar'), tools = node('div','photo-tools'), history = node('div','photo-history');
    const options = node('div','photo-options');
    const viewport = node('div','photo-viewport');
    const paper = node('div','photo-paper'), base = node('canvas'), layer = node('canvas','photo-layer');
    const info = node('div','photo-info'), tip = node('span','photo-tip'), zoomTools = node('div','photo-zoom');
    const status = node('span','photo-status muted');
    status.setAttribute('role','status');
    paper.append(base,layer);
    viewport.append(paper,status);
    bar.append(tools,history);
    info.append(tip,zoomTools);
    const note = label('p','photo-note muted','photo.local');
    const destination = node('bdi');
    try { destination.textContent = new URL(endpoint,document.baseURI).host; }
    catch { destination.textContent = tr('error.invalidEndpoint'); }
    const footer = node('div','photo-footer');
    const summary = node('span','photo-output-info');
    footer.append(note,destination,summary);
    view.body.append(bar,options,viewport,info);
    view.actions.append(footer);

    const labels = {crop:'photo.crop',mosaic:'photo.mosaic', cover:'photo.cover', arrow:'photo.arrow',
        rect:'photo.rect', pen:'photo.pen', text:'photo.text'};
    const hints = {crop:'photo.cropHint',mosaic:'photo.mosaicHint',cover:'photo.coverHint',arrow:'photo.arrowHint',
        rect:'photo.rectHint',pen:'photo.penHint',text:'photo.textHint'};
    const choices = new Map();
    for (const [name,key] of Object.entries(labels)) {
        const item = button(key,()=>{
            panning = false;
            tool = name;
            refresh();
            if (tool === 'text') caption.focus();
        },'quiet',name);
        item.dataset.tool = name;
        choices.set(name,item);
        tools.append(item);
    }
    const rotate = button('photo.rotate',()=>{
        scene.commit({tool:'rotate'});
        zoom = 1;
        render();
    },'quiet square','rotate',true);
    const undo = button('editor.undo',()=>step(false),'quiet square','undo',true);
    const redo = button('editor.redo',()=>step(true),'quiet square','redo',true);
    history.append(rotate,undo,redo);
    const caption = node('input','photo-caption');
    caption.type = 'text';
    caption.maxLength = 160;
    caption.autocomplete = 'off';
    caption.dataset.sppPlaceholder = 'photo.caption';
    const palette = node('div','photo-palette');
    const colors = ['#ef414b','#ffb51c','#00b887','#2684ff','#151820','#ffffff'];
    const colorKeys = ['photo.red','photo.gold','photo.green','photo.blue','photo.black','photo.white'];
    colors.forEach((value,index)=>{
        const swatch = button(colorKeys[index],()=>{color=value;refresh();},'photo-swatch',null,true);
        swatch.style.setProperty('--swatch',value);
        swatch.dataset.color = value;
        palette.append(swatch);
    });
    const weightLabel = node('label','photo-weight');
    const weight = node('input');
    weight.type = 'range';
    weight.min = '1';
    weight.max = '5';
    weight.value = '3';
    weightLabel.append(label('span','','photo.weight'),weight);
    const solid = label('span','muted','photo.solid');
    const crop = imageCropControls(paper,()=>scene.dimensions(Infinity),region=>{
        scene.commit({tool:'crop',region});
        zoom = 1;
        render();
    },()=>{if (!drawing) refresh();});
    options.append(caption,palette,weightLabel,solid,crop.controls);
    const zoomOut = button('photo.zoomOut',()=>magnify(-1),'quiet square','minus',true);
    const pan = button('photo.pan',()=>{ panning = !panning; refresh(); },'quiet square','move',true);
    const zoomIn = button('photo.zoomIn',()=>magnify(1),'quiet square','plus',true);
    const fit = button('photo.fit',()=>magnify(0),'quiet');
    zoomTools.append(pan,zoomOut,fit,zoomIn);
    const save = button('photo.save',()=>output('save'),'photo-save','download');
    const copy = button('photo.copy',()=>output('copy'),'photo-copy','copy');
    view.actions.append(save,copy);
    view.cancel();
    // 使用独立按钮，输入标注文字时 Enter 绝不触发上传。
    const send = button('photo.done',()=>output('upload'),'primary','upload');
    send.dataset.action = 'accept';
    view.actions.append(send);

    function refresh() {
        const locked = !!work || !scene || !!drawing;
        for (const el of [...bar.querySelectorAll('button'),...options.querySelectorAll('input,button'),save,copy,send]) {
            el.disabled = locked || crop.active;
        }
        crop.controls.hidden = tool !== 'crop';
        crop.lock(locked);
        if (crop.active && !locked) choices.get('crop').disabled = false;
        if (zoom === 1) panning = false;
        pan.hidden = zoom === 1;
        pan.disabled = locked;
        pan.setAttribute('aria-pressed',String(panning));
        layer.style.cursor = panning ? (drawing ? 'grabbing' : 'grab') : 'crosshair';
        for (const [name,el] of choices) el.setAttribute('aria-pressed',String(!panning && name === tool));
        for (const el of palette.children) el.setAttribute('aria-pressed',String(el.dataset.color === color));
        palette.hidden = tool === 'mosaic' || tool === 'cover' || tool === 'crop';
        weightLabel.hidden = tool === 'cover' || tool === 'crop';
        caption.hidden = tool !== 'text';
        solid.hidden = tool !== 'cover';
        status.hidden = !work;
        status.textContent = work ? tr(work) : '';
        paper.hidden = !scene;
        undo.disabled = locked || (!crop.active && !scene.undoable);
        redo.disabled = locked || crop.active || !scene.redoable;
        zoomOut.disabled = fit.disabled = locked || zoom <= 1;
        zoomIn.disabled = locked || zoom >= 4;
        tip.textContent = tr(panning ? 'photo.panHint' : crop.active ? 'photo.cropMove' : hints[tool]);
        tip.setAttribute('role','status');
        layer.setAttribute('aria-label',tip.textContent);
        if (scene) {
            meta.textContent = scene.dimensions(Infinity).join(' × ') + ' px';
            const format = settings.format === 'webp' ? 'WebP' : settings.format.toUpperCase();
            summary.textContent = ' · ' + format + ' · ' + scene.dimensions(settings.limit || Infinity).join(' × ') +
                (settings.format === 'png' ? '' : ' · ' + settings.quality + '%');
        }
        view.dialog.setAttribute('aria-busy',String(!!work));
    }
    function layout() {
        if (!scene || !view.active) return;
        const [w,h] = scene.dimensions(Infinity);
        const factor = Math.min((viewport.clientWidth-24)/w,(viewport.clientHeight-24)/h,2) * zoom;
        if (factor <= 0) return;
        paper.style.width = Math.max(1,w*factor) + 'px';
        paper.style.height = Math.max(1,h*factor) + 'px';
    }
    function magnify(delta) {
        if (!scene || drawing) return;
        const x = (viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth;
        const y = (viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight;
        zoom = delta ? Math.max(1,Math.min(4,zoom+delta)) : 1;
        layout();
        viewport.scrollLeft = x*viewport.scrollWidth-viewport.clientWidth/2;
        viewport.scrollTop = y*viewport.scrollHeight-viewport.clientHeight/2;
        refresh();
    }
    function render() {
        scene.render(base,2048);
        layer.width = base.width;
        layer.height = base.height;
        refresh();
        layout();
    }
    function step(forward) {
        if (!scene || drawing || work) return;
        if (crop.active) { if (!forward) crop.clear(); return; }
        scene.step(forward);
        render();
    }
    view.dialog.addEventListener('keydown',event=>{
        if (event.isComposing || event.target === caption || !(event.ctrlKey || event.metaKey)) return;
        if (event.code === 'KeyZ' || event.code === 'KeyY') {
            event.preventDefault();
            step(event.shiftKey || event.code === 'KeyY');
        }
    });
    function point(event) {
        const bounds = layer.getBoundingClientRect();
        const [w,h] = scene.dimensions(Infinity);
        return {x:w*Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width)),
            y:h*Math.max(0,Math.min(1,(event.clientY-bounds.top)/bounds.height))};
    }
    function preview() {
        paintFrame = null;
        if (drawing?.tool === 'crop') { crop.update(drawing); return; }
        layer.getContext('2d').clearRect(0,0,layer.width,layer.height);
        if (drawing) scene.draw(layer,drawing,true);
    }
    layer.addEventListener('pointerdown',event=>{
        if (!scene || work || drawing || event.button !== 0) return;
        event.preventDefault();
        if (panning) {
            layer.setPointerCapture?.(event.pointerId);
            drawing = {id:event.pointerId,x:viewport.scrollLeft+event.clientX,y:viewport.scrollTop+event.clientY};
            refresh();
            return;
        }
        if (tool === 'text' && !caption.value.trim()) { caption.focus(); return; }
        layer.setPointerCapture?.(event.pointerId);
        const a = point(event);
        const size = Math.max(1,scene.edge/240) * [0,.4,.65,1,1.65,2.5][Number(weight.value)];
        drawing = {id:event.pointerId,tool,turn:scene.turn,color,weight:size,a,b:a,points:[],text:caption.value.trim()};
        if (tool === 'crop') crop.start(drawing);
        view.error('');
        refresh();
        preview();
    });
    layer.addEventListener('pointermove',event=>{
        if (!drawing || drawing.id !== event.pointerId) return;
        if (panning) {
            viewport.scrollLeft = drawing.x-event.clientX;
            viewport.scrollTop = drawing.y-event.clientY;
            return;
        }
        drawing.b = point(event);
        if (tool === 'pen') drawing.points.push(drawing.b);
        if (!paintFrame) paintFrame = requestAnimationFrame(preview);
    });
    function finish(event) {
        if (!drawing || drawing.id !== event.pointerId) return;
        const op = drawing;
        drawing = null;
        if (panning) { refresh(); return; }
        if (paintFrame) cancelAnimationFrame(paintFrame);
        paintFrame = null;
        if (op.tool === 'crop') {
            if (event.type === 'pointerup') {
                op.b = point(event);
                crop.update(op);
            } else crop.cancel(op);
            return;
        }
        preview();
        if (event.type === 'pointerup') {
            op.b = point(event);
            if (tool === 'text' || tool === 'pen' || (tool === 'arrow' ?
                Math.hypot(op.b.x-op.a.x,op.b.y-op.a.y) > 0 : op.a.x !== op.b.x && op.a.y !== op.b.y)) {
                scene.draw(base,op);
                scene.commit(op);
            }
        }
        refresh();
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) layer.addEventListener(type,finish);
    function fail(problem) {
        if (!view.active) return;
        work = '';
        pending = null;
        refresh();
        view.error(problem);
    }
    function validTarget() {
        if (!view.active) return false;
        if (session !== localStorage.logindata || endpoint !== iApi) { fail('common.accountChanged'); return false; }
        try {
            const url = new URL(endpoint + 'upload',document.baseURI);
            if (!/^https?:$/.test(url.protocol) || url.host !== destination.textContent) throw Error();
        } catch { fail('error.invalidEndpoint'); return false; }
        if (!canEdit(state) || state.textArea.form !== form || state.frame?.contentDocument !== frame ||
            !target.isConnected || visual !== state.visual || markdown !== state.markdown ||
            (caret ? target.value : target.innerHTML) !== draft) {
            fail('photo.changed');
            return false;
        }
        return true;
    }
    function restore() {
        if (caret) target.setSelectionRange(...caret);
        else if (range && target.contains(range.commonAncestorContainer)) {
            if (visual) state.savedRange = range.cloneRange();
            if (view.restoreFocus !== false) {
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    }
    function complete() {
        if (!validTarget()) return false;
        pending = null;
        view.close();
        return true;
    }
    async function output(action) {
        if (!scene || work || drawing || crop.active || !view.active || (action === 'upload' && !validTarget())) return;
        view.error('');
        work = action === 'copy' ? 'photo.copying' : action === 'save' ? 'photo.saving' : 'photo.compressing';
        refresh();
        try {
            if (action === 'copy') {
                if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') {
                    fail('photo.noCopy');
                    return;
                }
                // 在用户点击的同一事件中请求写入。部分浏览器在 await 后不再允许访问剪贴板。
                const png = encodeImageScene(scene).then(blob=>{
                    if (!view.active) throw Error('Closed');
                    return blob;
                });
                png.catch(()=>{}); // 若浏览器同步拒绝写入，也要接住随后发生的编码失败。
                await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
                if (!view.active) return;
                work = '';
                refresh();
                sppUi.success('photo.copied');
                return;
            }
            const exported = await encodeImageScene(scene,action === 'upload' ? settings : null);
            if (!view.active) return;
            if (action === 'save') {
                const link = node('a');
                link.download = exported.name;
                const href = link.href = URL.createObjectURL(exported);
                try { link.click(); }
                finally { setTimeout(URL.revokeObjectURL.bind(URL,href),60000); }
                work = '';
                refresh();
                return;
            }
            if (!validTarget()) return;
            work = 'photo.uploading';
            refresh();
            pending = upimgfunc(exported,state,{complete,fail});
        } catch { fail(action === 'copy' ? 'photo.noCopy' : 'photo.exportError'); }
    }
    function release(image) {
        if (image?.close) image.close();
        else if (image) image.width = image.height = 0;
    }
    view.refresh = refresh;
    view.onClose = ()=>{
        observer?.disconnect();
        window.removeEventListener('resize',layout);
        if (paintFrame) cancelAnimationFrame(paintFrame);
        pending?.abort?.();
        release(bitmap);
        bitmap = scene = drawing = null;
        base.width = base.height = layer.width = layer.height = 0;
        view.restoreFocus = !activeEditor || activeEditor === state;
    };
    view.afterClose = ()=>{
        if (target.isConnected && (caret ? target.value : target.innerHTML) === draft) restore();
    };
    translateControls(view.dialog);
    refresh();
    view.open(view.closeButton);
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(layout);
        observer.observe(viewport);
    } else window.addEventListener('resize',layout);
    decodeClipboardImage(file).then(image=>{
        if (!view.active) { release(image); return; }
        bitmap = image;
        if (!image.width || !image.height) throw Error('Empty image');
        scene = imageScene(image);
        work = '';
        render();
    }).catch(()=>{
        if (!view.active) return;
        scene = null;
        fail('photo.decodeError');
    });
}
