// 贴纸操作不刷新论坛页面，避免丢失多个编辑器里尚未提交的草稿。
const stickerLibrary = (() => {
    const { node, panel, button, thumbnail } = sppUi;
    function save(view, before, next, message) {
        if (before.session !== localStorage.logindata || before.account !== accountData.active ||
            before.raw !== accountData.getItem('userimgst')) {
            view.error('ui.changed');
            return;
        }
        try {
            if (next === null) accountData.removeItem('userimgst');
            else accountData.setItem('userimgst', JSON.stringify(next));
        } catch (exception) {
            view.error('library.writeFailed', null, exception);
            return;
        }
        view.close();
        refreshUserStickers();
        sppUi.success(message);
    }
    function snapshot() {
        return { raw: accountData.getItem('userimgst'), session: localStorage.logindata, account: accountData.active };
    }
    function contents() {
        const urls = readUserStickers();
        if (!urls || urls.some(url => typeof url !== 'string')) {
            sppUi.failure('common.invalidStickersT');
            return null;
        }
        return urls;
    }
    function address(value) {
        let url = value.trim();
        if (/^[\w.-]+\.[a-z]+\/./i.test(url)) url = 'https://' + url;
        else if (/^[\w/]+\/[\d/]+\.(png|jpe?g|gif|webp)$/i.test(url)) url = 'https://sticker.inari.site/usr/' + url;
        return isSyncStickerUrl(url) && /\.(?:png|jpe?g|gif|webp|bmp|tif)(?:$|[^a-z0-9])/i.test(url) ? url : null;
    }
    function add() {
        const urls = contents();
        if (!urls) return;
        const before = snapshot();
        const view = panel({ title: 'toolbar.add', kind: 'add', symbol: 'add' });
        const input = view.field('library.urls', {
            type: 'textarea', hint: 'dialog.addStickers', placeholder: 'https://example.org/1.png\nhttps://example.org/2.gif'
        });
        view.cancel();
        view.accept('toolbar.add', () => {
            // 保留单个网址里的逗号，如尺寸参数 ?size=80,60。
            const parts = input.value.split(/\r?\n|[,，、](?=\s*(?:https?:\/\/|[\w.-]+\.[a-z]+\/|[\w/]+\/[\d/]+\.))/i)
                .map(url => url.trim()).filter(Boolean);
            const added = parts.map(address);
            if (!added.length) { view.error('library.enterUrls', input); return; }
            const invalid = added.indexOf(null);
            if (invalid >= 0) {
                view.error({ key: 'library.invalidAt', params: { number: invalid + 1 } }, input);
                let start = 0;
                for (let n = 0; n < invalid; n++) start = input.value.indexOf(parts[n], start) + parts[n].length;
                start = input.value.indexOf(parts[invalid], start);
                input.setSelectionRange(start, start + parts[invalid].length);
                return;
            }
            save(view, before, [...urls, ...added], { key: 'library.added', params: { count: added.length } });
        }, 'primary', 'add');
        view.open(input);
    }
    function exportList() {
        const urls = contents();
        if (!urls) return;
        if (!urls.length) { sppUi.notice('dialog.emptyStickers'); return; }
        const view = panel({ title: 'toolbar.export', kind: 'export', symbol: 'copy' });
        const text = view.field('library.urls', { type: 'textarea', readOnly: true, value: urls.join(',') });
        view.cancel('shop.close');
        view.accept('library.copy', async () => {
            text.select();
            try {
                await navigator.clipboard.writeText(text.value);
                if (view.active) { view.close(); sppUi.success('library.copied'); }
            } catch (exception) {
                if (view.active) {
                    view.error('library.manualCopy', null, exception);
                    text.select();
                }
            }
        }, 'primary', 'copy');
        view.open(text);
        text.select();
    }

    function manage(deleting) {
        const urls = contents();
        if (!urls) return;
        if (!urls.length) { sppUi.notice('dialog.emptyStickers'); return; }
        const before = snapshot();
        const title = deleting ? 'toolbar.delete' : 'toolbar.edit';
        const view = panel({ title, kind: 'library', symbol: deleting ? 'trash' : 'edit', danger: deleting });
        const tools = node('div', 'library-tools');
        const index = view.field('library.index', { value: '1' });
        index.inputMode = 'numeric';
        const stats = node('span', 'muted');
        const gallery = node('div', 'gallery');
        const size = 18;
        let offset = 0;
        const prev = button('shop.previous', () => select(offset - size), 'quiet square', 'previous', true);
        const next = button('shop.next', () => select(offset + size), 'quiet square', 'next', true);
        prev.hidden = next.hidden = urls.length <= size;
        tools.append(index.closest('label'), stats, prev, next);
        view.body.append(tools, gallery);
        const replacement = !deleting && view.field('dialog.replacementUrl', { value: urls[0] });

        function selected() {
            const raw = normalizeDigits(index.value.trim());
            const n = Number(raw);
            return /^\d+$/.test(raw) && Number.isSafeInteger(n) && n >= 1 && n <= urls.length ? n - 1 : -1;
        }
        function draw() {
            const end = Math.min(urls.length, offset + size);
            stats.textContent = (offset + 1) + '–' + end + ' / ' + urls.length;
            prev.disabled = offset === 0;
            next.disabled = end === urls.length;
            gallery.replaceChildren();
            for (let n = offset; n < end; n++) {
                const tile = node('button', 'choice');
                tile.type = 'button';
                tile.title = urls[n];
                tile.append(thumbnail(urls[n], 'example'), node('span', 'index', n + 1));
                tile.addEventListener('click', () => select(n));
                gallery.append(tile);
            }
        }
        function update() {
            const n = selected();
            if (n >= 0) {
                const start = Math.floor(n / size) * size;
                if (start !== offset) { offset = start; draw(); }
                if (replacement) replacement.value = urls[n];
            }
            Array.from(gallery.children).forEach((el, i) => el.setAttribute('aria-pressed', String(offset + i === n)));
            view.error('');
        }
        function select(n) { index.value = n + 1; update(); }
        index.addEventListener('input', update);
        draw();
        update();
        if (deleting) {
            const clear = button('library.clear', () => {
                sppUi.ask({ title: 'library.clear', action: 'library.clear', message: 'dialog.confirmClear',
                    params: { count: urls.length }, done: () => save(view, before, null, tr('dialog.cleared')) });
            }, 'quiet danger-link', 'trash');
            clear.dataset.action = 'clear';
            view.actions.append(clear);
        }
        view.cancel();
        view.accept(deleting ? 'library.remove' : 'library.replace', () => {
            const n = selected();
            if (n < 0) { view.error({ key: 'dialog.indexRange', params: { count: urls.length } }, index); return; }
            const updated = urls.slice();
            if (deleting) updated.splice(n, 1);
            else {
                const url = address(replacement.value);
                if (!url) { view.error('dialog.invalidUrl', replacement); return; }
                updated[n] = url;
            }
            sppUi.ask({ title, action: deleting ? 'library.remove' : 'library.replace',
                message: deleting ? 'dialog.confirmDelete' : 'dialog.confirmReplace', params: { number: n + 1 },
                danger: deleting, symbol: deleting ? 'trash' : 'edit', done: () => save(view, before, updated) });
        });
        view.open(window.matchMedia?.('(pointer: coarse)').matches ? gallery.firstElementChild : index);
    }
    return { add, exportList, edit: () => manage(false), remove: () => manage(true) };
})();
