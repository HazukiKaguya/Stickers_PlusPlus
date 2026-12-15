// 用透明 SVG 路径接收输入，图片仅负责显示。浏览器可直接把透明处的按下、滚动、选区交给论坛。
function mascotShape(image) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    // 常规看板逐像素采样。限制大图的读回面积和极碎轮廓的路径长度。
    for (const limit of [512, 256, 128]) {
        const scale = Math.min(1, limit / longest);
        const w = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        const h = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        context.drawImage(image, 0, 0, w, h);
        const pixels = context.getImageData(0, 0, w, h).data;
        const spans = [];
        // 每行按连续非透明区间生成矩形。保留半透明边缘和轮廓内部的空洞。
        for (let y = 0; y < h && spans.length <= 8192; y++) {
            let left = -1;
            for (let x = 0; x <= w; x++) {
                if (x < w && pixels[(y * w + x) * 4 + 3]) {
                    if (left < 0) left = x;
                } else if (left >= 0) {
                    spans.push(`M${left} ${y}H${x}v1H${left}Z`);
                    left = -1;
                }
            }
        }
        // 最后一档最多 128 × 64 个区间，即使是棋盘格也能完整表示。
        if (spans.length <= 8192) return { viewBox: '0 0 ' + w + ' ' + h, path: spans.join('') };
    }
}

function setupMascot() {
    const mobile = isKfMobile || isMobile;
    const positionKey = mobile ? 'imgmoveMb' : 'imgmovePc';
    const box = document.createElement('div');
    box.id = 'stickerppkanban';
    box.style.cssText = 'position:fixed;z-index:88;pointer-events:none;user-select:none';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;touch-action:none';
    const hit = document.createElementNS(svg.namespaceURI, 'path');
    hit.style.cssText = 'fill:none;stroke:none;pointer-events:fill;cursor:pointer';
    svg.appendChild(hit);

    // 跨域图源可能只允许显示。此时仅用可见的小按钮操作，不让未知的透明区域挡住网页。
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.dataset.sppTitle = 'mascot.handle';
    handle.style.cssText = 'position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;padding:0;border:1px solid #fff9;background:#263449dc;color:white;cursor:move;pointer-events:auto;touch-action:none';
    handle.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style="display:block;margin:auto;pointer-events:none"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M2 10H18M10 2V18M5 7L2 10L5 13M15 7L18 10L15 13M7 5L10 2L13 5M7 15L10 18L13 15"/></svg>';
    box.appendChild(svg);
    document.body.appendChild(box);

    let start, frame, image, source, previewReader, previewTimer;
    // 手机页的固定看板可能正好盖住快捷回复按钮。用看板所在的矩形作为观察区，
    // 滚动时由浏览器判断相交，避让期间不改动保存的位置，也不反复读布局。
    let avoidance, pending;
    function overlap(covered) {
        box.style.visibility = covered ? 'hidden' : '';
        box.style.clipPath = covered ? 'inset(100%)' : '';
    }
    function observeEditors() {
        if (typeof IntersectionObserver !== 'function' || typeof requestAnimationFrame !== 'function' || pending) return;
        pending = requestAnimationFrame(() => {
            pending = null;
            avoidance?.disconnect();
            avoidance = null;
            if (start || box.hidden || !editors.length || (!mobile && !window.matchMedia?.('(max-width: 640px) and (pointer: coarse)').matches)) {
                overlap(false);
                return;
            }
            const rect = box.getBoundingClientRect();
            if (!rect.width || !rect.height) { overlap(false); return; }
            // PHPWind 的简洁版使用混杂模式，html.clientHeight 是整篇帖子高度。
            const viewport = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
            const margins = [-rect.top, rect.right - viewport.clientWidth, rect.bottom - viewport.clientHeight, -rect.left];
            const covered = new Set();
            const observer = avoidance = new IntersectionObserver(entries => {
                if (observer !== avoidance || start) return;
                for (const entry of entries) {
                    const area = entry.intersectionRect;
                    if (entry.isIntersecting && area.width > 0 && area.height > 0) covered.add(entry.target);
                    else covered.delete(entry.target);
                }
                overlap(covered.size > 0);
            }, { rootMargin: margins.map(n => Math.ceil(n) + 'px').join(' ') });
            for (const state of editors) {
                observer.observe(state.container);
                observer.observe(state.textArea);
                observer.observe(state.tools);
                const form = state.textArea.form;
                for (const button of form?.querySelectorAll('button[type="submit"],input[type="submit"],[name="Submit"]') || []) {
                    observer.observe(button);
                }
            }
        });
    }
    if (typeof IntersectionObserver === 'function') {
        if (typeof ResizeObserver === 'function') new ResizeObserver(observeEditors).observe(box);
        window.addEventListener('resize', observeEditors);
    }
    function position(point) {
        // 百分比由浏览器在窗口缩放时自动重新计算，无须监听 resize 和读取存储。
        const valid = Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
        box.style.left = valid ? point[0] * 100 + '%' : '5px';
        box.style.top = valid ? point[1] * 100 + '%' : mobile ? '300px' : '100px';
    }

    function show(src, retry = false) {
        if (!retry && source === src) return;
        source = src;
        if (start) {
            if (box.hasPointerCapture(start.id)) box.releasePointerCapture(start.id);
            stopDrag();
        }
        hit.removeAttribute('d');
        handle.remove();
        // 用独立的图片节点区分新旧请求，切图时立即清除旧轮廓。
        const next = document.createElement('img');
        next.className = 'stickerppkanban';
        next.alt = '';
        next.style.cssText = 'display:block;width:100%;height:auto;padding:0;margin:0;border:0;pointer-events:none';
        next.draggable = false;
        if (image) image.replaceWith(next);
        else box.prepend(next);
        image = next;
        if (!src) return;
        next.onload = () => {
            if (image !== next || !next.naturalWidth) return;
            observeEditors();
            if (!retry) {
                try {
                    const shape = mascotShape(next);
                    svg.setAttribute('viewBox', shape.viewBox);
                    hit.setAttribute('d', shape.path);
                    return;
                } catch { /* 浏览器限制 Canvas 读取时仍能用按钮操作。 */ }
            }
            box.appendChild(handle);
            translateControls(box);
        };
        // 先匿名加载跨站图片。无 CORS 时用普通 img 重试一次，失败图片不拦截输入。
        if (!retry && !/^data:/i.test(src)) {
            const url = document.createElement('a');
            url.href = src;
            if (/^https?:$/.test(url.protocol) && url.origin !== location.origin) {
                next.crossOrigin = 'anonymous';
                next.onerror = () => { if (image === next) show(src, true); };
            }
        }
        next.src = src;
    }

    function clearPreview() {
        if (!previewReader) return;
        previewReader.abort();
        previewReader = null;
        clearTimeout(previewTimer);
    }
    function preview(file) {
        if (box.hidden) return;
        clearPreview();
        const reader = new FileReader();
        previewReader = reader;
        reader.onload = () => {
            if (reader !== previewReader || box.hidden) return;
            show(reader.result);
            previewTimer = setTimeout(update, 4000);
        };
        reader.onerror = () => { if (reader === previewReader) update(); };
        reader.readAsDataURL(file);
    }
    function update() {
        const size = Math.floor(Number(customize.kanbansize) / (mobile ? 2 : 1));
        const hidden = customize.showMascot === false || !customize.kanbanimg || customize.kanbanimg === nullimg ||
            !(size > 0) || Number(customize.kbopacity) <= 0 || (isBangumiSite() && !editors.length);
        box.hidden = hidden;
        box.style.display = hidden ? 'none' : 'block';
        observeEditors();
        clearPreview();
        show(hidden ? null : customize.kanbanimg);
        if (hidden) return;
        box.style.width = 128 * size / 100 + 'px';
        box.style.opacity = Number(customize.kbopacity) / 100;
        if (!start) {
            let point;
            try { point = JSON.parse(accountData.getItem(positionKey) || 'null'); }
            catch { console.warn(tr('error.legacyData'), positionKey); }
            position(point);
        }
    }

    function upload() {
        const candidates = editors.filter(isVisibleEditor);
        const target = chooseEditor(candidates);
        if (target) target.picker.click();
        else if (candidates.length > 1) sppUi.notice('dialog.multipleEditors');
    }
    handle.addEventListener('click', event => { if (event.detail === 0) upload(); });
    box.addEventListener('pointerdown', event => {
        if (start || event.button !== 0 || !event.isPrimary) return;
        if (event.target !== hit && !handle.contains(event.target)) return;
        const bounds = box.getBoundingClientRect();
        start = { id: event.pointerId, left: bounds.left, top: bounds.top, x: event.clientX, y: event.clientY };
        box.setPointerCapture(event.pointerId);
    });
    box.addEventListener('pointermove', event => {
        if (start?.id !== event.pointerId) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!start.point && Math.abs(dx) + Math.abs(dy) < 4) return;
        start.point = [
            Math.min(mobile ? 0.82 : 0.95, Math.max(0, (start.left + dx) / window.innerWidth)),
            Math.min(mobile ? 0.99 : 0.9, Math.max(0, (start.top + dy) / window.innerHeight))
        ];
        if (!frame) frame = requestAnimationFrame(() => { frame = null; if (start) position(start.point); });
    });
    function stopDrag() {
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        start = null;
    }
    function finish(event) {
        if (start?.id !== event.pointerId) return;
        const point = start.point;
        stopDrag();
        if (point) {
            position(point);
            observeEditors();
            try { accountData.setItem(positionKey, JSON.stringify(point)); }
            catch (exception) { sppUi.failure('error.position', { source: 'mascot', exception }); }
        } else if (event.type === 'pointerup' && box.contains(document.elementFromPoint(event.clientX, event.clientY))) {
            upload();
        }
    }
    box.addEventListener('pointerup', finish);
    box.addEventListener('pointercancel', finish);
    box.addEventListener('lostpointercapture', finish);
    update();
    return { update, preview, box, observeEditors };
}
