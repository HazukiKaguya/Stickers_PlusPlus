const stickerCache = (() => {
    const prefix = 'StickersPP:images:v1:', imagePrefix = prefix + 'data:';
    const revisionKey = prefix + 'revision', clearKey = prefix + 'cleared';
    const maxBytes = 12 * 1024 * 1024, maxFile = 512 * 1024, maxAge = 30 * 86400;
    const available = typeof GM_getValue === 'function' && typeof GM_setValue === 'function' &&
        typeof GM_deleteValue === 'function' && typeof GM_listValues === 'function' &&
        typeof fetch === 'function' && typeof AbortController === 'function' && typeof FileReader === 'function';
    const entries = new Map(), pending = new Map(), stale = [];
    let bytes = 0, revision, nextExpiry = Infinity;

    function remember(url, key, expires, size) {
        entries.set(url, { key, size, expires });
        nextExpiry = Math.min(nextExpiry, expires);
        bytes += size;
    }

    function remove(url) {
        const entry = entries.get(url);
        GM_deleteValue(entry.key);
        entries.delete(url);
        bytes -= entry.size;
    }

    function syncIndex() {
        const current = GM_getValue(revisionKey, '');
        if (current === revision) return;
        entries.clear();
        stale.length = 0;
        bytes = 0;
        nextExpiry = Infinity;
        const now = Date.now();
        for (const key of GM_listValues()) {
            if (!key.startsWith(imagePrefix)) continue;
            const parts = /^(\d+):(\d+):(.+)$/.exec(key.slice(imagePrefix.length));
            if (!parts || +parts[1] <= now || +parts[2] > maxBytes) {
                stale.push(key);
                continue;
            }
            const url = parts[3], size = +parts[2];
            const duplicate = entries.get(url);
            if (duplicate) {
                stale.push(duplicate.key);
                bytes -= duplicate.size;
            }
            remember(url, key, +parts[1], size);
        }
        revision = current;
    }

    function prune(extra = 0) {
        // has() 只检查索引。失效或重复的键留到正常清理时再删除。
        while (stale.length) GM_deleteValue(stale.pop());
        const now = Date.now();
        if (nextExpiry <= now) {
            nextExpiry = Infinity;
            for (const [url, entry] of entries) {
                if (entry.expires <= now) remove(url);
                else nextExpiry = Math.min(nextExpiry, entry.expires);
            }
        }
        while (bytes + extra > maxBytes && entries.size) remove(entries.keys().next().value);
    }

    function lifetime(headers) {
        const control = headers.get('Cache-Control') || '';
        if (/\b(?:private|no-store|no-cache)\b/i.test(control)) return 0;
        const match = /\bmax-age\s*=\s*"?(\d+)/i.exec(control);
        const seconds = match ? Number(match[1]) - Number(headers.get('Age') || 0) : maxAge;
        return Math.min(maxAge, seconds) * 1000;
    }

    async function download(url, task) {
        const { controller } = task;
        task.timer = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(url, {
            mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
            signal: controller.signal
        });
        if (controller.signal.aborted) return null;
        const ttl = lifetime(res.headers);
        if (!res.ok || !(ttl > 0) || Number(res.headers.get('Content-Length')) > maxFile) {
            controller.abort();
            return null;
        }
        const expires = Date.now() + ttl;
        const blob = await res.blob();
        const type = blob.type.split(';')[0].toLowerCase();
        if (controller.signal.aborted || !blob.size || blob.size > maxFile || !/^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(type)) return null;
        const data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reader.onabort = reject;
            reader.readAsDataURL(blob.slice(0, blob.size, type));
        });
        return { data, expires };
    }

    async function readOrFetch(url, task) {
        syncIndex();
        const entry = entries.get(url);
        if (entry) {
            const data = entry.expires > Date.now() && GM_getValue(entry.key);
            if (typeof data === 'string' && data.length === entry.size && data.startsWith('data:image/')) return data;
            remove(url);
        }
        const generation = GM_getValue(clearKey, '');
        const result = await download(url, task);
        if (!result || task.controller.signal.aborted || result.expires <= Date.now() || GM_getValue(clearKey, '') !== generation) return null;
        syncIndex();
        const { data, expires } = result;
        const size = data.length;
        if (entries.has(url)) remove(url);
        prune(size);
        const key = imagePrefix + expires + ':' + size + ':' + url;
        GM_setValue(key, data);
        remember(url, key, expires, size);
        markChanged();
        return data;
    }

    function markChanged() {
        revision = Date.now() + ':' + Math.random();
        GM_setValue(revisionKey, revision);
    }

    function eligible(url) {
        return available && typeof url === 'string' && /^https:\/\/sticker\.inari\.site\/[^?#]+$/.test(url);
    }

    function has(url) {
        if (!eligible(url)) return false;
        try {
            syncIndex();
            return entries.get(url)?.expires > Date.now();
        } catch {
            revision = undefined;
            return false;
        }
    }

    function discard(url) {
        if (!eligible(url)) return false;
        try {
            syncIndex();
            if (!entries.has(url)) return false;
            remove(url);
            markChanged();
            return true;
        } catch {
            revision = undefined;
            return false;
        }
    }

    // 同一 URL 共用下载任务。单个面板退出只取消自己的等待，最后一个订阅者离开才停下载。
    function load(url, signal) {
        if (!eligible(url) || signal?.aborted) return Promise.resolve(null);
        let task = pending.get(url);
        if (!task) {
            task = { controller: new AbortController(), subscribers: new Set() };
            pending.set(url, task);
            const finish = result => {
                if (pending.get(url) !== task) return;
                pending.delete(url);
                clearTimeout(task.timer);
                for (const done of task.subscribers) done(result);
                task.subscribers.clear();
            };
            task.controller.signal.addEventListener('abort', () => finish(null), { once: true });
            readOrFetch(url, task).then(finish, () => finish(null));
        }
        return new Promise(resolve => {
            // 也兼容 urls.map(stickerCache.load) 传来的数组下标。
            if (typeof signal?.addEventListener !== 'function') {
                task.subscribers.add(resolve);
                return;
            }
            const done = result => {
                signal.removeEventListener('abort', cancel);
                resolve(result);
            };
            const cancel = () => {
                task.subscribers.delete(done);
                resolve(null);
                if (!task.subscribers.size) task.controller.abort();
            };
            task.subscribers.add(done);
            signal.addEventListener('abort', cancel, { once: true });
        });
    }

    function clear() {
        if (!available) return false;
        for (const task of pending.values()) task.controller.abort();
        try {
            GM_setValue(clearKey, Date.now() + ':' + Math.random());
            for (const key of GM_listValues()) {
                if (key.startsWith(imagePrefix)) GM_deleteValue(key);
            }
            GM_deleteValue(revisionKey);
            entries.clear();
            stale.length = 0;
            bytes = 0;
            revision = undefined;
            return true;
        } catch {
            revision = undefined;
            return false;
        }
    }

    function stats() {
        if (available) {
            try {
                syncIndex();
                prune();
                return { count: entries.size, bytes };
            } catch {
                revision = undefined;
            }
        }
        return { count: 0, bytes: 0 };
    }

    return { load, has, discard, clear, stats, available };
})();
