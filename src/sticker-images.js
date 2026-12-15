// 只观察打开的图片面板。缓存读取和浏览器直接加载共用前台并发上限。
const stickerImages = (() => {
    const maxActive = 6, maxPanels = 3, margin = 64;
    let queue = new Set();
    const jobs = new Map(), watchers = new Map();
    const recency = new WeakMap();
    const failures = new WeakMap();
    let serial = 0;

    function reportFailure(tile, timedOut, started, cacheFallback) {
        const panel = tile.parentElement;
        if (!panel?.isConnected) return;
        const prior = failures.get(panel);
        const reason = timedOut ? 'error.timeout' : navigator.onLine === false ? 'error.offline' : undefined;
        const key = panel.dataset.key;
        const group = key === 'Userimg' ? 'personal' : key === 'Random' ? 'random'
            : key === 'KfSmile' || key === 'Bangumi' || LocalRaws.includes(menus[key]?.group) ? 'builtin' : 'online';
        const image = { group, number: Number(tile.dataset.number), elapsedMs: Math.round(performance.now() - started), cacheFallback };
        const report = sppDiagnostics.record({ key: 'diagnostics.imageFailed', reason }, 'stickers', { previous: prior?.report, image });
        const button = prior?.button || sppDiagnostics.copyButton(report, { inline: true });
        if (prior) sppDiagnostics.bind(button, report);
        else panel.after(button);
        failures.set(panel, { report, button });
    }

    function label(tile) {
        const state = tile.dataset.state;
        const key = state === 'ready' ? 'image.insert' : state === 'error' ? 'image.retry' : 'image.loading';
        const title = tr(key, { number: tile.dataset.number });
        tile.setAttribute('aria-label', title);
        if (state === 'error') tile.title = title;
        else tile.removeAttribute('title');
    }

    function status(tile, state) {
        tile.dataset.state = state;
        const busy = state === 'loading' || state === 'queued';
        tile.setAttribute('aria-busy', String(busy));
        tile.disabled = busy || state === 'idle';
        label(tile);
    }

    function createTile(url, code, number) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'stickerpp-tile';
        tile.dataset.number = number;
        const img = document.createElement('img');
        img.className = 'stickerpp-smile';
        img.dataset.src = url;
        if (code) img.dataset.code = code;
        img.alt = tr('toolbar.image');
        img.width = img.height = 60;
        img.decoding = 'async';
        tile.appendChild(img);
        status(tile, 'idle');
        return tile;
    }

    function start(tile) {
        const started = performance.now();
        const img = tile.firstElementChild;
        const url = img.dataset.src;
        const controller = stickerCache.available && customize.cacheImages ? new AbortController() : null;
        let deadline, cacheFallback = false;
        const current = () => jobs.get(tile) === cancel;
        function end(state, timedOut = false) {
            if (!current()) return;
            jobs.delete(tile);
            clearTimeout(deadline);
            img.onload = img.onerror = null;
            if (state === 'ready') watchers.get(tile.parentNode)?.unobserve?.(tile);
            else img.removeAttribute('src');
            status(tile, state);
            if (state === 'error') reportFailure(tile, timedOut, started, cacheFallback);
            if (state !== 'idle') pump();
        }
        function cancel() {
            controller?.abort();
            end('idle');
        }
        function show(data) {
            if (!current()) return;
            if (!img.isConnected) { cancel(); pump(); return; }
            // 设置 src 后还要等实际 load/error，直链也不能提前归还并发名额。
            clearTimeout(deadline);
            img.onload = () => end('ready');
            img.onerror = () => {
                if (!current()) return;
                if (!data) { end('error'); return; }
                cacheFallback = true;
                stickerCache.discard(url);
                show(null);
            };
            deadline = setTimeout(() => end('error', true), 15000);
            img.src = data || url;
        }
        jobs.set(tile, cancel);
        status(tile, 'loading');
        if (!url) end('error');
        else if (controller) stickerCache.load(url, controller.signal).then(show);
        else show(null);
    }

    function pump() {
        while (jobs.size < maxActive && queue.size) {
            const tile = queue.values().next().value;
            queue.delete(tile);
            if (tile.isConnected && tile.dataset.state === 'queued') start(tile);
        }
    }

    function enqueue(tile) {
        if (tile.dataset.state !== 'idle') return;
        status(tile, 'queued');
        queue.add(tile);
    }

    function leave(tile) {
        if (queue.delete(tile)) status(tile, 'idle');
        jobs.get(tile)?.();
    }

    function retry(tile) {
        if (tile.dataset.state !== 'error') return;
        // 用户主动重试时排在预读行之前，仍然遵守并发上限。
        status(tile, 'queued');
        const panel = tile.parentElement;
        if (!panel.querySelector('[data-state="error"]')) {
            failures.get(panel)?.button.remove();
            failures.delete(panel);
        }
        queue = new Set([tile, ...queue]);
        pump();
    }

    // 不支持 IntersectionObserver 时按可见行计算窗口，不一次性发起整组请求。
    function watchRows(panel) {
        const tiles = panel.children;
        let previous = new Set();
        function scan() {
            const width = panel.clientWidth || 320;
            const columns = Math.max(1, Math.floor((width - 10) / 60));
            const first = Math.max(0, Math.floor((panel.scrollTop - margin) / 60)) * columns;
            const end = Math.min(tiles.length, Math.ceil((panel.scrollTop + (panel.clientHeight || 120) + margin) / 60) * columns);
            const next = new Set();
            for (let i = first; i < end; i++) next.add(tiles[i]);
            for (const tile of previous) if (!next.has(tile)) leave(tile);
            for (const tile of next) enqueue(tile);
            previous = next;
            pump();
        }
        panel.addEventListener('scroll', scan, { passive: true });
        window.addEventListener('resize', scan);
        scan();
        return () => {
            panel.removeEventListener('scroll', scan);
            window.removeEventListener('resize', scan);
        };
    }

    function observe(panel) {
        if (!panel.classList.contains('stickerpp-image-panel') || watchers.has(panel)) return;
        const failure = failures.get(panel);
        if (failure) panel.after(failure.button);
        recency.set(panel, ++serial);
        const panels = Array.from(panel.parentElement.querySelectorAll('.stickerpp-image-panel'));
        if (panels.length > maxPanels) {
            const oldest = panels.sort((a, b) => recency.get(a) - recency.get(b))[0];
            disconnect(oldest);
            oldest.remove();
        }
        if (typeof IntersectionObserver !== 'function') {
            watchers.set(panel, { disconnect: watchRows(panel) });
            return;
        }
        const observer = new IntersectionObserver(entries => {
            if (watchers.get(panel) !== observer) return;
            // 向下跳滚时，上方预读行可能排在当前画面前面。
            const buffer = [];
            for (const { target, isIntersecting, boundingClientRect: rect, rootBounds } of entries) {
                if (!isIntersecting) leave(target);
                else if (rootBounds && rect && (rect.bottom <= rootBounds.top + margin || rect.top >= rootBounds.bottom - margin)) {
                    buffer.push(target);
                } else enqueue(target);
            }
            for (const tile of buffer) enqueue(tile);
            pump();
        }, { root: panel, rootMargin: margin + 'px 0px' });
        watchers.set(panel, observer);
        for (const tile of panel.children) {
            if (tile.dataset.state !== 'ready') observer.observe(tile);
        }
    }

    function disconnect(panel) {
        for (const [root, watcher] of watchers) {
            if (panel && panel !== root) continue;
            failures.get(root)?.button.remove();
            watcher.disconnect();
            watchers.delete(root);
        }
        for (const tile of queue) if (!panel || tile.parentNode === panel) leave(tile);
        for (const tile of jobs.keys()) if (!panel || tile.parentNode === panel) leave(tile);
        pump();
    }

    function hidePanels(container, except) {
        container.find('.stickerpp-smile-panel').each(function () {
            if (this === except || this.style.display === 'none') return;
            disconnect(this);
            this.style.display = 'none';
        });
        $('.stickerpp-zoom-in').remove();
    }

    const attempted = new Set();
    let timer, generation = 0, budget = 48, bytes = 0;
    // 预取仅覆盖内置公共图源，优先最近打开的常用组。随机组和用户自定义地址不参与。
    function warmList() {
        const last = localStorage.getItem('StickerPP:lastGroup');
        const keys = [...new Set([last, ...customize.lcimglists.map(i => LocalRaws[i]?.name), 'KfSmile'])];
        const lists = [];
        for (const key of keys) {
            const menu = menus[key];
            if (!menu || (key !== 'KfSmile' && !LocalRaws.includes(menu.group))) continue;
            const urls = menu.group ? groupImages(menu.group, 48) : menu.addr;
            lists.push(urls.filter(url => /^https:\/\/sticker\.inari\.site\/[^?#]+$/.test(url)).slice(0, 48));
        }
        const result = new Set();
        if (last && lists.length) lists[0].slice(0, 24).forEach(url => result.add(url));
        for (let n = 0; n < 48 && result.size < 48; n++) {
            for (const list of lists) if (list[n]) result.add(list[n]);
        }
        return Array.from(result).slice(0, 48);
    }

    function schedule(stop = false) {
        clearTimeout(timer);
        const turn = ++generation;
        if (stop || !customize.cacheImages || !customize.preloadImages || !stickerCache.available || !budget) return;
        let candidates;
        const wait = ms => {
            if (turn !== generation) return;
            timer = setTimeout(() => {
                if (window.requestIdleCallback) window.requestIdleCallback(batch);
                else batch();
            }, ms);
        };
        async function batch() {
            if (turn !== generation || !budget || bytes >= 8 * 1024 * 1024) return;
            const net = navigator.connection;
            if (document.hidden || navigator.onLine === false || net?.saveData || /2g/.test(net?.effectiveType)) return;
            if (jobs.size || queue.size) { wait(1500); return; }
            if (!candidates) candidates = warmList();
            const urls = [];
            while (candidates.length && urls.length < Math.min(budget, 2)) {
                const url = candidates.shift();
                if (attempted.has(url) || stickerCache.has(url)) continue;
                attempted.add(url);
                urls.push(url);
            }
            if (!urls.length) return;
            budget -= urls.length;
            const results = await Promise.all(urls.map(url => stickerCache.load(url)));
            for (const result of results) if (result) bytes += result.length;
            if (candidates.length && budget) wait(1500);
        }
        wait(6000);
    }

    function settings() {
        const { count, bytes } = stickerCache.stats();
        $('.stickerpp-cache-use').prop('checked', stickerCache.available && customize.cacheImages).prop('disabled', !stickerCache.available);
        $('.stickerpp-cache-warm').prop('checked', stickerCache.available && customize.cacheImages && customize.preloadImages)
            .prop('disabled', !stickerCache.available || !customize.cacheImages);
        $('.stickerpp-cache-info').text(stickerCache.available
            ? tr('settings.cacheInfo', { count, size: (bytes / 1048576).toFixed(1) })
            : tr('settings.browserCache'));
        $('.stickerpp-cache-clear').prop('disabled', !stickerCache.available);
        $('.spp-cache-meter').prop('hidden', !stickerCache.available).val(bytes);
    }

    return { createTile, observe, disconnect, hidePanels, retry, label, schedule, settings };
})();
