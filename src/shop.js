// 商店按页请求。已启用列表读取同一账号的分组，离线时也可以管理。
function parseOnlineGroup(id, content) {
    try {
        const group = typeof content === 'string' ? JSON.parse(content) : content;
        if (group && typeof group.name === 'string' && Number.isSafeInteger(Number(id)) && Number(id) > 0 && isStickerGroup(group)) {
            return { ...group, id: Number(id) };
        }
    } catch { /* 保留其他可用的贴纸组。 */ }
    return null;
}

const stickerShop = (() => {
    const { node, button, label, thumbnail, icon } = sppUi;
    const perPage = 20;
    let current;

    function packSize(group) {
        return group.numstart.reduce((sum, start, i) => sum + Number(group.numend[i]) - Number(start), 0);
    }
    function packName(group) { return String(group.title || group.name); }
    // 只规范化搜索索引。保留作者原名，同时允许半角片假名、全角英文和数字。
    function searchTerm(value) { return value.normalize('NFKC').toLowerCase(); }
    function isEnabled(group) { return onlineGroups.some(g => g.id === group.id); }
    function footer() {
        const row = node('div', 'legal');
        for (const [key, path] of [['shop.terms', 'terms'], ['shop.privacy', 'rules'], ['shop.faq', 'qa']]) {
            const link = label('a', '', key);
            link.href = 'https://stickers.inari.site/' + path;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            row.append(link);
        }
        row.append(node('span', 'credit', '© mistakey'));
        return row;
    }

    function detail(pack, card) {
        syncSettings();
        if (!card.isConnected || card.hidden) return;
        const { group, name } = pack;
        const enabled = isEnabled(group);
        const session = localStorage.logindata;
        const account = accountData.active;
        const source = customize.onlineraw;
        const view = sppUi.panel({ title: 'shop.details', kind: 'detail' });
        const info = node('div', 'pack-hero');
        const meta = node('div', 'pack-meta');
        const count = node('div', 'muted');
        meta.append(node('h3', '', name), count);
        info.append(thumbnail(group.cover, 'detail-cover'), meta);
        view.body.append(info);
        if (group.desc) view.body.append(node('p', 'pack-description', group.desc));
        const examples = node('div', 'examples');
        for (const url of groupImages(group, 8)) examples.append(thumbnail(url, 'example'));
        view.body.append(label('h4', 'subheading', 'shop.samples'), examples);
        const message = node('p', 'muted question');
        view.body.append(message);
        view.refresh = () => {
            count.textContent = 'ID ' + group.id + '   ·   ' + tr('shop.count', { count: packSize(group) });
            message.textContent = tr(enabled ? 'shop.disable' : 'shop.enable');
        };
        view.refresh();
        const cancel = view.cancel();
        view.accept(enabled ? 'shop.remove' : 'shop.add', () => {
            syncSettings();
            if (session !== localStorage.logindata || account !== accountData.active || source !== customize.onlineraw) {
                view.close();
                sppUi.failure('ui.changed');
                return;
            }
            // 用户确认的动作固定不变。其他标签页刚刚做过同一操作时不再反向切换。
            if (isEnabled(group) === enabled) {
                const others = onlineGroups.filter(item => item.id !== group.id);
                const ids = customize.olimglists.filter(id => id !== group.id);
                if (!enabled) { others.push(group); ids.push(group.id); }
                if (saveOnlineGroups(others, ids) === false) return;
            }
            view.close();
            sppUi.success({ key: enabled ? 'shop.removed' : 'shop.added', params: { name } });
        }, enabled ? 'destructive' : 'primary', enabled ? null : 'add');
        view.open(cancel);
    }

    function open() {
        if (current?.active) return;
        syncSettings();
        const view = current = sppUi.panel({ title: 'shop.title', kind: 'shop' });
        view.dialog.id = 'StickerPP-shop-dialog';
        view.header.insertBefore(button('packs.submit', submit, 'soft contribute', 'upload'), view.closeButton);
        const tools = node('div', 'shop-tools');
        const filter = node('div', 'filters');
        let enabledOnly = false, page = 1, pages = 1, entries = [], cards = [], request, serial = 0;
        let loading = false, loadError, loadReport, api = customize.onlineraw, unverified = customize.notauthed;
        const browse = button('shop.browse', () => changeFilter(false), 'filter');
        const enabled = button('shop.enabled', () => changeFilter(true), 'filter');
        const counter = node('span', 'counter');
        enabled.append(counter);
        filter.append(browse, enabled);
        const searchBox = node('label', 'search');
        const search = node('input');
        search.type = 'search';
        search.autocomplete = 'off';
        searchBox.append(icon('search'), search);
        tools.append(filter, searchBox);
        const list = node('div', 'StickerPP-list-content grid');
        const nav = node('nav', 'StickerPP-list-pagination pagination');
        const summary = node('div', 'sr-only');
        summary.setAttribute('aria-live', 'polite');
        view.sheet.insertBefore(tools, view.body);
        view.body.classList.add('shop-scroll');
        view.body.append(summary, list);
        view.actions.append(nav, footer());
        function updateLabels() {
            browse.setAttribute('aria-pressed', String(!enabledOnly));
            enabled.setAttribute('aria-pressed', String(enabledOnly));
            counter.textContent = onlineGroups.length;
            search.placeholder = tr(enabledOnly ? 'shop.searchEnabled' : 'shop.searchPage');
            search.setAttribute('aria-label', search.placeholder);
            nav.setAttribute('aria-label', tr('shop.pages'));
        }
        function changeFilter(value) {
            if (value === enabledOnly) return;
            enabledOnly = value;
            search.value = '';
            updateLabels();
            render();
        }
        function renderPages() {
            nav.replaceChildren();
            nav.hidden = enabledOnly || loading || !!loadError || pages < 2;
            if (nav.hidden) return;
            function jump(target) {
                search.value = '';
                // 页码刷新时旧按钮会被移除，把键盘焦点移回列表上方。
                browse.focus({ preventScroll: true });
                load(target);
            }
            function arrow(key, target, cls = '') {
                const el = button(key, () => jump(target), 'quiet square StickerPP-pagination-prev-next ' + cls, key.slice(5), true);
                el.disabled = page === target || target < 1 || target > pages;
                nav.append(el);
            }
            arrow('shop.first', 1, 'edge');
            arrow('shop.previous', page - 1);
            const first = Math.max(1, Math.min(page - 2, pages - 4));
            for (let n = first; n <= Math.min(first + 4, pages); n++) {
                const active = n === page;
                const b = node('button', 'number ' + (active ? 'StickerPP-pagination-nowpage-button' : 'StickerPP-pagination-item-button'), n);
                b.type = 'button';
                b.setAttribute('aria-label', tr('shop.page', { page: n, pages }));
                if (active) b.setAttribute('aria-current', 'page');
                else b.addEventListener('click', () => jump(n));
                nav.append(b);
            }
            arrow('shop.next', page + 1);
            arrow('shop.last', pages, 'edge');
        }
        function cardFor(pack) {
            const { group, name } = pack;
            const card = node('button', 'sticker-item');
            card.type = 'button';
            card.dataset.id = group.id;
            const art = thumbnail(group.cover, 'sticker-item-img');
            card.title = String(group.desc || name);
            const status = node('span', 'selected');
            status.append(icon('check'), label('span', '', 'shop.enabled'));
            const meta = node('span', 'pack-line');
            meta.append(node('span', 'sticker-item-name', name), node('span', 'pack-count', tr('shop.count', { count: packSize(group) })));
            card.append(art, status, meta);
            card.addEventListener('click', () => detail(pack, card));
            return card;
        }
        function markEnabled() {
            const selected = new Set(onlineGroups.map(g => g.id));
            for (const el of list.querySelectorAll('.sticker-item')) {
                const on = selected.has(Number(el.dataset.id));
                el.querySelector('.selected').hidden = !on;
                el.dataset.enabled = String(on);
            }
            counter.textContent = onlineGroups.length;
        }
        function blank(message, symbol, retry = false) {
            const text = uiText(message);
            const el = node('div', 'empty');
            el.append(icon(symbol), node('p', '', text));
            if (retry) {
                const actions = node('div', 'error-actions');
                actions.append(button('ui.retry', () => load(page), 'soft retry', 'refresh'), sppDiagnostics.copyButton(loadReport));
                el.append(actions);
            }
            list.append(el);
            summary.textContent = text;
        }
        // 保留已有封面、加载进度与失败占位。输入关键词时只改可见性。
        function filterCards() {
            if (!cards.length) return;
            const query = searchTerm(search.value.trim());
            list.querySelector('.empty')?.remove();
            let count = 0;
            for (const { card, keywords } of cards) {
                card.hidden = !keywords.includes(query);
                if (!card.hidden) count++;
            }
            if (!count) blank('shop.noMatch', 'search');
            else summary.textContent = tr('shop.results', { count });
            view.body.scrollTop = 0;
        }
        function render(reset = true) {
            const oldScroll = view.body.scrollTop;
            const focus = view.dialog.getRootNode().activeElement?.dataset?.id;
            cards = [];
            list.replaceChildren();
            renderPages();
            list.setAttribute('aria-busy', String(!enabledOnly && loading));
            if (!enabledOnly && loading) {
                summary.textContent = tr('ui.loading');
                for (let i = 0; i < 10; i++) list.append(node('div', 'skeleton'));
                return;
            }
            if (!enabledOnly && loadError) { blank(loadError, 'warning', true); return; }
            const packs = enabledOnly ? onlineGroups.map(group => ({ group, name: packName(group) })) : entries;
            if (!packs.length) {
                blank(enabledOnly ? 'shop.noneEnabled' : 'shop.empty', 'sticker');
                return;
            }
            const fragment = document.createDocumentFragment();
            for (const pack of packs) {
                const { group, name } = pack;
                const card = cardFor(pack);
                const keywords = searchTerm([name, packName(group), group.id, group.desc].join('\n'));
                cards.push({ card, keywords, count: packSize(group) });
                fragment.append(card);
            }
            list.append(fragment);
            markEnabled();
            filterCards();
            view.body.scrollTop = reset ? 0 : oldScroll;
            if (focus) list.querySelector('[data-id="' + focus + '"]')?.focus({ preventScroll: true });
        }
        function load(target) {
            const turn = ++serial;
            request?.abort?.();
            loading = true;
            loadError = loadReport = null;
            page = target;
            render();
            const url = api + (unverified ? 'GetListR' : 'GetList') + '&page=' + page + '&perpage=' + perPage;
            const measure = sppDiagnostics.start('shop.loadError', { page, unverified });
            function finish(error, xhr, status) {
                if (turn !== serial || !view.active) return;
                loading = false;
                loadError = error;
                if (error) loadReport = sppDiagnostics.record(error, 'shop', { trace: measure(xhr, status) });
                if (!enabledOnly) render();
            }
            request = $.ajax({ url, type: 'POST', dataType: 'json', timeout: 15000 });
            request.done((result, status, xhr) => {
                if (turn !== serial || !view.active) return;
                const data = result?.data;
                if (result?.ret != 200 || !Array.isArray(data?.items)) {
                    finish(requestProblem('shop.loadError', { data: result }), xhr, status);
                    return;
                }
                const total = Number(data.total);
                pages = Number.isSafeInteger(total) && total > 0 ? Math.ceil(total / perPage) : 1;
                page = Math.max(1, Math.min(parseInt(data.page, 10) || target, pages));
                entries = [];
                const ids = new Set();
                for (const item of data.items) {
                    const group = item && parseOnlineGroup(item.id, item.content);
                    if (!group || ids.has(group.id)) continue;
                    ids.add(group.id);
                    entries.push({ group, name: String(item.title || packName(group)) });
                }
                finish(data.items.length && !entries.length ? 'shop.invalidList' : null, xhr, status);
            }).fail((xhr, status) => finish(requestProblem('shop.loadError', { xhr, status }), xhr, status));
        }
        search.addEventListener('input', filterCards);
        view.refresh = () => {
            updateLabels();
            if (!cards.length) { render(false); return; }
            // 换语言不重新创建封面或翻页按钮，以保留加载状态、键盘焦点和滚动位置。
            for (const { card, count } of cards) card.querySelector('.pack-count').textContent = tr('shop.count', { count });
            for (const b of nav.querySelectorAll('.number')) {
                b.setAttribute('aria-label', tr('shop.page', { page: b.textContent, pages }));
            }
            const visible = cards.filter(({ card }) => !card.hidden).length;
            summary.textContent = visible ? tr('shop.results', { count: visible }) : tr('shop.noMatch');
            const empty = list.querySelector('.empty p');
            if (empty) empty.textContent = summary.textContent;
        };
        view.sync = () => {
            if (api !== customize.onlineraw || unverified !== customize.notauthed) {
                api = customize.onlineraw;
                unverified = customize.notauthed;
                search.value = '';
                load(1);
            } else if (enabledOnly) { updateLabels(); render(false); }
            else markEnabled();
        };
        view.onClose = () => {
            current = null;
            ++serial;
            request?.abort?.();
        };
        updateLabels();
        view.open(browse);
        load(1);
    }

    function submit() {
        const view = sppUi.panel({ title: 'shop.submitTitle', kind: 'submit', symbol: 'upload' });
        const guide = node('section', 'stickerpp-submission-guide');
        const instructions = node('p', 'message');
        const address = 'Hazukikaguya@office.inari.site';
        const email = node('a', '', address);
        email.href = 'mailto:' + address;
        const fields = node('dl', 'guide-list');
        for (const [key, hintKey] of [
            ['shop.name', 'shop.nameHint'], ['shop.author', 'shop.authorHint'],
            ['shop.description', 'shop.exampleDescription'], ['shop.shortName', 'shop.shortNameHint'],
            ['shop.cover', 'shop.coverHint'], ['shop.archive', 'shop.archiveHint']
        ]) {
            fields.append(label('dt', '', key), label('dd', '', hintKey));
        }
        const example = node('details', 'sample');
        const summary = node('summary');
        summary.append(label('h3', '', 'shop.format'));
        const code = node('pre');
        example.append(summary, code);
        guide.append(instructions, fields, example);
        const uploads = node('section', 'archives');
        const hint = node('p', 'stickerpp-archive-hint');
        view.refresh = () => {
            const parts = tr('shop.email', { email: '{email}' }).split('{email}');
            instructions.replaceChildren(parts[0], email, parts[1] || '');
            code.textContent = JSON.stringify({
                id: 1, desc: tr('shop.exampleDescription'), cover: 'https://example.org/cover.png',
                name: '_Sample', title: tr('shop.exampleName'), addr: '_SampleList',
                numstart: [1, 1], numend: [11, 21], url1: ['https://example.org/a/', 'https://example.org/b/'], url2: ['.png', '.gif']
            }, null, 2);
            hint.textContent = tr('shop.uploadHint', { limit: '50 MB' });
        };
        view.body.append(guide, uploads);
        view.actions.append(footer());
        view.refresh();
        view.open();

        const session = localStorage.logindata;
        const guest = () => uploads.replaceChildren(label('p', 'muted', 'shop.signInHint'));
        if (!session) { guest(); return; }
        if (!accountData.ready()) { view.error(accountData.unavailable('dialog.verifyAccount')); return; }
        const [user_id, token] = JSON.parse(session);
        uploads.append(label('p', 'pending muted', 'ui.loading'));
        view.send('error.verify', { url: cApi + 'CheckSession&' + new URLSearchParams({ user_id, token }) }, data => {
            if (localStorage.logindata !== session) { view.error('common.accountChanged'); return; }
            if (data?.ret != 200) { view.error(requestProblem('error.verify', { data })); return; }
            if (data.data?.is_login != true || (data.data.user_id != null && String(data.data.user_id) !== String(user_id))) {
                view.error('error.session');
                return;
            }
            // 结果显示在同一弹窗，不向论坛的发帖表单添加字段。
            const form = node('form', 'archive-form');
            const result = node('iframe', 'result');
            const caption = label('p', 'muted result-label', 'shop.originalResponse');
            result.name = form.target = 'spp-upload-' + Date.now();
            result.dataset.sppTitle = 'shop.result';
            result.title = tr('shop.result');
            caption.hidden = result.hidden = true;
            form.method = 'POST';
            form.action = 'https://api.inari.site/?s=App.Examples_Upload.Go';
            form.enctype = 'multipart/form-data';
            const file = node('input');
            file.type = 'file';
            file.name = 'file';
            file.hidden = true;
            const name = label('span', 'stickerpp-archive-name', 'shop.noFile');
            name.setAttribute('aria-live', 'polite');
            const choose = button('shop.chooseFile', () => file.click(), 'stickerpp-choose-archive');
            const send = label('button', 'button primary', 'shop.upload');
            send.type = 'submit';
            send.disabled = true;
            function validate() {
                const archive = file.files[0];
                const tooBig = archive?.size > 50 * 1024 * 1024;
                send.disabled = !archive || tooBig;
                view.error(tooBig ? 'shop.fileSize' : '');
                return !send.disabled;
            }
            file.addEventListener('change', () => {
                const filename = file.files[0]?.name;
                if (filename) delete name.dataset.sppText;
                else name.dataset.sppText = 'shop.noFile';
                name.textContent = filename || tr('shop.noFile');
                caption.hidden = result.hidden = true;
                validate();
            });
            form.addEventListener('submit', event => {
                if (form.getAttribute('aria-busy') === 'true') {
                    event.preventDefault();
                } else if (localStorage.logindata !== session || !accountData.ready()) {
                    event.preventDefault();
                    view.error('common.accountChanged');
                } else if (!validate()) event.preventDefault();
                else {
                    // 论坛原有上传接口通过 iframe 返回结果。等待期间只锁定此表单。
                    caption.hidden = result.hidden = false;
                    form.setAttribute('aria-busy', 'true');
                    choose.disabled = send.disabled = true;
                    result.addEventListener('load', () => {
                        form.removeAttribute('aria-busy');
                        choose.disabled = send.disabled = false;
                    }, { once: true });
                    caption.scrollIntoView?.({ block: 'nearest' });
                    result.scrollIntoView?.({ block: 'nearest' });
                }
            });
            form.append(file, choose, name, send);
            uploads.replaceChildren(hint, form, caption, result);
        });
    }
    return { open, submit, sync: () => current?.sync() };
})();
