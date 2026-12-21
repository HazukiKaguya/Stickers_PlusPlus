// 从任意角落拖动。固定比例先化为整数倍，再约束在当前可见像素内。
function cropRegion(a,b,ratio,width,height) {
    const [rw,rh] = ratio.split(':').map(Number);
    const ax = Math.round(a.x), ay = Math.round(a.y);
    const dx = Math.round(b.x)-ax, dy = Math.round(b.y)-ay;
    let w = Math.abs(dx), h = Math.abs(dy);
    if (rw && rh) {
        const n = Math.floor(Math.min(w/rw,h/rh));
        w = n*rw;
        h = n*rh;
    }
    if (!w || !h || w>width || h>height) return null;
    return {x:dx < 0 ? ax-w : ax, y:dy < 0 ? ay-h : ay, w,h};
}

function imageCropControls(paper,dimensions,apply,changed) {
    const {node,button,label} = sppUi;
    const controls = node('div','photo-crop-controls');
    const ratio = node('select','photo-ratio');
    ratio.dataset.sppTitle = 'photo.ratio';
    const free = label('option','','photo.free');
    free.value = 'free';
    ratio.append(free);
    for (const key of ['1:1','4:3','3:4','16:9','9:16']) ratio.append(node('option','',key));
    const frame = node('div','photo-crop-frame');
    for (const corner of ['nw','ne','sw','se']) frame.append(node('i',corner));
    const size = node('span','photo-crop-size');
    size.setAttribute('role','status');
    const cancel = button('photo.clearCrop',()=>set(null),'quiet');
    const confirm = button('photo.apply',()=>{
        if (!region) return;
        const selection = region;
        set(null);
        apply(selection);
    },'soft','check');
    controls.append(ratio,size,cancel,confirm);
    paper.append(frame);
    let region = null;
    function set(rect) {
        region = rect;
        frame.hidden = !rect;
        size.textContent = rect ? rect.w+' × '+rect.h : '';
        if (rect) {
            const [w,h] = dimensions();
            Object.assign(frame.style,{left:100*rect.x/w+'%',top:100*rect.y/h+'%',
                width:100*rect.w/w+'%',height:100*rect.h/h+'%'});
        }
        changed();
    }
    ratio.addEventListener('change',()=>{
        const [w,h] = dimensions();
        const next = cropRegion({x:0,y:0},{x:w,y:h},ratio.value,w,h);
        if (next) {
            next.x = Math.floor((w-next.w)/2);
            next.y = Math.floor((h-next.h)/2);
        }
        set(ratio.value === 'free' ? null : next);
    });
    function start(op) {
        op.previous = region;
        if (!region) return;
        const {x,y} = op.a;
        const right = region.x + region.w, bottom = region.y + region.h;
        const [w,h] = dimensions();
        const size = paper.getBoundingClientRect();
        const dx = Math.min(region.w/3, 16*w/size.width), dy = Math.min(region.h/3, 16*h/size.height);
        const west = Math.abs(x-region.x) <= dx, north = Math.abs(y-region.y) <= dy;
        if ((west || Math.abs(x-right) <= dx) && (north || Math.abs(y-bottom) <= dy)) {
            op.anchor = {x:west ? right : region.x, y:north ? bottom : region.y};
            return;
        }
        op.move = x>region.x && x<right && y>region.y && y<bottom;
    }
    function update(op) {
        const [width,height] = dimensions();
        if (!op.move) {
            set(cropRegion(op.anchor || op.a,op.b,ratio.value,width,height) || op.previous);
            return;
        }
        const {x,y,w,h} = op.previous;
        set({x:Math.max(0,Math.min(width-w,x+Math.round(op.b.x-op.a.x))),
            y:Math.max(0,Math.min(height-h,y+Math.round(op.b.y-op.a.y))),w,h});
    }
    frame.hidden = true;
    return {controls,start,update,clear:()=>set(null),cancel:op=>set(op.previous),
        get active(){return !!region;},
        lock(locked) {
            ratio.disabled = locked;
            cancel.disabled = confirm.disabled = locked || !region;
        }};
}
