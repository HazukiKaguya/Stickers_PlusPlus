// 每页一份共享设置，控件单独挂载到弹窗，与任何论坛表单或编辑草稿无关。
const preferencesWindow = (() => {
    let root, view, activePage, statusLabel, previewUrl, appearance, upload;
    const tabs = [
        ['general', 'prefs.general', 'sliders'],
        ['appearance', 'theme.tab', 'palette'],
        ['mascot', 'prefs.mascot', 'sticker'],
        ['upload', 'photo.settings', 'upload'],
        ['packs', 'prefs.packs', 'grid'],
        ['advanced', 'prefs.advanced', 'server']
    ];
    const find = selector => root.querySelector(selector);
    const input = key => find('#' + key + '0');
    const heading = key => `<h3 data-spp-text="${key}"></h3>`;
    function toggle(cls, key, hint = '') {
        return `<label class="spp-pref-toggle">
            <span><span data-spp-text="${key}"></span>${hint ? `<small data-spp-text="${hint}"></small>` : ''}</span>
            <input type="checkbox" role="switch" ${cls}></label>`;
    }
    function reset(key) {
        const clear = key === 'olimglists';
        return `<button class="spp-reset stickerpp-res-${key}" type="button" data-spp-title="${clear ? 'prefs.clearOnline' : 'settings.reset'}">${toolbarIcon(clear ? 'trash' : 'reset')}</button>`;
    }
    function address(key, label) {
        return `<div class="spp-pref-field"><label for="${key}0" data-spp-text="${label}"></label>
            <div class="spp-line"><input type="text" spellcheck="false" autocomplete="off" class="conftext" id="${key}0">${reset(key)}</div>
            <small role="alert" hidden></small></div>`;
    }
    function slider(key, label, maximum) {
        return `<div class="spp-pref-field"><label for="${key}0" data-spp-text="${label}"></label>
            <div class="spp-line">
                <input type="range" data-control="${key}" min="0" max="${maximum}" data-spp-title="${label}">
                <span class="spp-unit"><input type="number" min="0" step="1" class="conftext" id="${key}0"${key === 'kbopacity' ? ' max="100"' : ''}><span>%</span></span>
                ${reset(key)}
            </div><small role="alert" hidden></small></div>`;
    }
    function markup() {
        const nav = tabs.map(([name, key, symbol]) => `<button type="button" role="tab" id="spp-tab-${name}" aria-controls="spp-pref-${name}" data-page="${name}">${toolbarIcon(symbol)}<span data-spp-text="${key}"></span></button>`).join('');
        const packs = LocalRaws.map((_, i) => `<label class="spp-pack">
            <input type="checkbox" class="locbt" id="ng0${i}" value="${i}"><span></span></label>`).join('');
        return `<div class="spp-pref-side">
            <div class="spp-pref-nav" role="tablist">${nav}</div>
            <div class="spp-pref-about" data-spp-title="toolbar.version">Stickers PlusPlus<br>v${stickerBuild.version}</div>
        </div>
        <div class="spp-pref-pages">
            <section id="spp-pref-general" role="tabpanel" aria-labelledby="spp-tab-general">
                ${heading('prefs.interface')}
                <div class="spp-pref-row spp-site-row">
                    <span data-spp-text="sites.title"></span>
                    <button type="button" class="spp-action spp-site-settings">${toolbarIcon('sliders')}<span data-spp-text="sites.manage"></span></button>
                </div>
                <label class="spp-pref-row"><span data-spp-text="settings.language"></span>
                    <select class="stickerpp-language" id="stickerpp-language0">
                        <option value="auto" data-spp-text="settings.auto"></option>
                        <option value="zh-CN" lang="zh-CN">简体中文</option>
                        <option value="zh-TW" lang="zh-TW">繁體中文</option>
                        <option value="ja" lang="ja">日本語</option>
                        <option value="en" lang="en">English</option>
                    </select>
                </label>
                <div class="spp-pref-row spp-syntax">
                    <div><b id="spp-syntax-label" data-spp-text="prefs.syntax"></b><small data-spp-text="prefs.markdownHelp"></small></div>
                    <div class="spp-format" role="radiogroup" aria-labelledby="spp-syntax-label">
                        <label><input type="radio" name="spp-syntax" value="bbcode" id="spp-default-bbcode"><span>BBCode</span></label>
                        <label><input type="radio" name="spp-syntax" value="markdown" id="markdown0"><span>Markdown</span></label>
                    </div>
                </div>
                ${heading('prefs.images')}
                ${toggle('class="stickerpp-cache-use"', 'settings.cache', 'prefs.cacheHelp')}
                ${toggle('class="stickerpp-cache-warm"', 'settings.preload', 'prefs.preloadHelp')}
                <div class="spp-storage">
                    <div class="spp-pref-row">
                        <span class="stickerpp-cache-info" role="status"></span>
                        <button type="button" class="spp-action stickerpp-cache-clear" data-spp-text="settings.clearCache"></button>
                    </div>
                    <progress max="12582912" value="0" class="spp-cache-meter" data-spp-title="prefs.images"></progress>
                </div>
            </section>
            <section id="spp-pref-appearance" role="tabpanel" aria-labelledby="spp-tab-appearance" hidden>
                ${themeSettingsMarkup()}
            </section>
            <section id="spp-pref-mascot" role="tabpanel" aria-labelledby="spp-tab-mascot" hidden>
                ${heading('prefs.appearance')}
                <div class="spp-mascot-row">
                    <div class="spp-mascot-sample">
                        <img alt="" referrerpolicy="no-referrer" hidden>
                        <span data-spp-text="prefs.hidden"></span>
                        <small class="spp-preview-size"></small>
                    </div>
                    <div>${toggle('class="stickerpp-res-hidekanban"', 'prefs.showMascot')}
                        <small data-spp-text="prefs.mascotHint"></small>
                        <button type="button" class="spp-action stickerpp-res-kanbanloc" data-spp-text="settings.resetPosition"></button>
                    </div>
                </div>
                ${address('kanbanimg','settings.kanbanimg')}
                ${slider('kanbansize','settings.kanbansize',200)}
                ${slider('kbopacity','settings.kbopacity',100)}
            </section>
            <section id="spp-pref-upload" role="tabpanel" aria-labelledby="spp-tab-upload" hidden>
                ${uploadSettingsMarkup()}
            </section>
            <section id="spp-pref-packs" class="stickerpp-loc-panel" role="tabpanel" aria-labelledby="spp-tab-packs" hidden>
                <div class="spp-pref-row">${heading('packs.local')}<span class="spp-local-count"></span></div>
                <div class="stickerpp-local-packs">${packs}</div>
                <div class="spp-bulk">
                    <button type="button" class="spp-action" data-all="yes" data-spp-text="prefs.selectAll"></button>
                    <button type="button" class="spp-action" data-all="no" data-spp-text="prefs.selectNone"></button>
                </div>
                ${heading('prefs.online')}
                <div class="spp-pref-row">
                    <div class="spp-online-summary"><b class="spp-online-count"></b><small class="spp-online-names"></small></div>
                    <button class="spp-action spp-open-shop" type="button">${toolbarIcon('shop')}<span data-spp-text="shop.title"></span></button>
                </div>
                ${toggle('id="notauthed0"', 'settings.unverified')}
            </section>
            <section id="spp-pref-advanced" role="tabpanel" aria-labelledby="spp-tab-advanced" hidden>
                ${heading('prefs.services')}
                ${address('onlineraw','settings.onlineraw')}
                ${address('imgapi','settings.imgapi')}
                <div class="spp-pref-field">
                    <label for="olimglists0" data-spp-text="settings.packIds"></label>
                    <div class="spp-line"><input type="text" class="conftext" id="olimglists0" disabled autocomplete="off">
                        ${reset('olimglists')}
                        <button type="button" class="stickerpp-refresh-olimglists spp-action" data-spp-title="settings.refreshHelp" data-spp-text="settings.refresh"></button>
                    </div>
                    ${toggle('id="writeable0"', 'settings.editIds', 'settings.idWarning')}
                </div>
                <div class="spp-reset-area">
                    <span data-spp-text="prefs.resetHint"></span>
                    <button type="button" class="spp-action stickerpp-res-all" data-spp-text="settings.resetAll"></button>
                </div>
            </section>
        </div>`;
    }

    function status(key = 'prefs.auto') {
        if (!statusLabel) return;
        if (find('[aria-invalid="true"]')) key = 'prefs.failed';
        else if (onlineLoad) key = 'prefs.saving';
        statusLabel.dataset.sppText = key;
        statusLabel.textContent = tr(key);
        statusLabel.parentElement.dataset.state = key;
    }
    function switchPage(name, focus = false) {
        activePage = name;
        for (const [id] of tabs) {
            const current = id === name;
            const tab = find('#spp-tab-' + id);
            tab.setAttribute('aria-selected', String(current));
            tab.tabIndex = current ? 0 : -1;
            find('#spp-pref-' + id).hidden = !current;
            if (current && focus) tab.focus();
        }
        find('.spp-pref-pages').scrollTop = 0;
        if (name === 'general' && view) stickerImages.settings();
        if (name === 'mascot') preview();
    }
    function preview() {
        if (!view || activePage !== 'mascot') return;
        const box = find('.spp-mascot-sample');
        const img = box.querySelector('img');
        const hint = box.querySelector('span');
        const size = Number(input('kanbansize').value);
        const alpha = Number(input('kbopacity').value);
        const url = customize.kanbanimg;
        const visible = customize.showMascot !== false && url && url !== nullimg && size > 0 && alpha > 0;
        img.style.opacity = Math.min(100, Math.max(0, alpha)) / 100;
        // 预览框保持固定尺寸，标注实际应用到当前设备的宽度。
        const applied = Math.floor(size / (isKfMobile || isMobile ? 2 : 1));
        img.style.width = Math.min(100, Math.sqrt(Math.max(0, size) / 200) * 100) + '%';
        const caption = find('.spp-preview-size');
        caption.textContent = Math.max(0, Math.round(128 * applied / 100)) + ' px';
        caption.hidden = !visible;
        if (visible && previewUrl !== url) {
            previewUrl = url;
            img.src = url;
        }
        img.hidden = !visible || !img.naturalWidth;
        hint.hidden = !img.hidden;
        const key = !visible ? 'prefs.hidden' : img.complete ? 'ui.imageUnavailable' : 'ui.loading';
        hint.dataset.sppText = key;
        hint.textContent = tr(key);
    }
    function sync() {
        if (!root) return;
        appearance?.sync();
        upload?.sync();
        const visible = customize.showMascot !== false && customize.kanbanimg && customize.kanbanimg !== nullimg &&
            Number(customize.kanbansize) > 0 && Number(customize.kbopacity) > 0;
        find('.stickerpp-res-hidekanban').checked = !!visible;
        input('markdown').checked = customize.markdown;
        find('#spp-default-bbcode').checked = !customize.markdown;
        for (const range of root.querySelectorAll('[data-control]')) {
            const value = Number(input(range.dataset.control).value);
            if (range.dataset.control === 'kanbansize') range.max = Math.max(200, value);
            range.value = value;
        }
        find('.spp-local-count').textContent = customize.lcimglists.length + ' / ' + LocalRaws.length;
        find('.spp-online-count').textContent = tr('prefs.enabledCount', { count: onlineGroups.length });
        const names = find('.spp-online-names');
        names.textContent = names.title = onlineGroups.map(group => group.title || group.name).join(' · ');
        const all = root.querySelectorAll('[data-all]');
        all[0].disabled = customize.lcimglists.length === LocalRaws.length;
        all[1].disabled = customize.lcimglists.length === 0;
        preview();
    }
    function translate() {
        if (!root) return;
        translateControls(root);
        for (const checkbox of root.querySelectorAll('.locbt')) {
            const data = LocalRaws[Number(checkbox.value)];
            checkbox.nextElementSibling.textContent = data.title;
            checkbox.parentElement.title = data.desc;
        }
        for (const field of root.querySelectorAll('.conftext')) {
            const reset = field.closest('.spp-pref-field').querySelector('.spp-reset');
            reset.title = field === input('olimglists') ? tr('prefs.clearOnline') :
                tr('settings.reset') + ' · ' + field.closest('.spp-pref-field').querySelector('label').textContent;
            reset.setAttribute('aria-label', reset.title);
        }
        sync();
    }
    function saved(ok) {
        if (!ok) sync();
        status(ok ? 'prefs.saved' : 'prefs.failed');
    }
    function validate(key, value) {
        if (key === 'kbopacity') return value !== '' && Number.isFinite(+value) && +value >= 0 && +value <= 100 ? '' : 'prefs.invalidOpacity';
        if (key === 'kanbansize') return value !== '' && Number.isFinite(+value) && +value >= 0 ? '' : 'prefs.invalidSize';
        if (key === 'kanbanimg' && /^(?:data:image\/|blob:)/i.test(value)) return '';
        try {
            if (value && /^(?:https?:\/\/|\.?\.?\/)/i.test(value) && /^https?:$/.test(new URL(value, document.baseURI).protocol)) return '';
        } catch { /* 由行内提示说明。 */ }
        return key === 'kanbanimg' ? 'prefs.invalidImage' : 'error.invalidEndpoint';
    }
    function issue(field, key) {
        const message = field.closest('.spp-pref-field').querySelector('[role="alert"]');
        const copy = message.nextElementSibling;
        if (key && key !== message.dataset.sppText) {
            // 只记录错误类型，不记录用户填写的图片或 API 地址。
            const report = sppDiagnostics.record(key, 'settings');
            if (copy) sppDiagnostics.bind(copy, report);
            else message.after(sppDiagnostics.copyButton(report, { inline: true }));
        } else if (!key && copy) sppDiagnostics.bind(copy, null);
        message.hidden = !key;
        if (key) {
            message.dataset.sppText = key;
            message.textContent = tr(key);
            field.setAttribute('aria-invalid', 'true');
            field.setAttribute('aria-errormessage', message.id);
            status('prefs.failed');
        } else {
            delete message.dataset.sppText;
            message.textContent = '';
            field.removeAttribute('aria-invalid');
            field.removeAttribute('aria-errormessage');
        }
    }
    function commit(key) {
        const field = input(key);
        const value = field.value.trim();
        const problem = validate(key, value);
        issue(field, problem);
        if (problem) return;
        if (value === field.defaultValue) {
            syncSettings();
            status();
        } else saved(saveConfig({ [key]: value }));
        displaySettings([key]);
        sync();
    }
    function clearOnline() {
        cancelOnlineLoad();
        syncSettings();
        const field = input('olimglists');
        const ids = customize.olimglists.join(',');
        field.value = field.defaultValue = ids;
        status();
        if (!ids) { sppUi.notice('dialog.noOnlinePacks'); return; }
        const session = localStorage.logindata, active = accountData.active;
        const before = accountData.getItem('onlineraws');
        sppUi.ask({ title: 'prefs.clearOnline', action: 'prefs.clearOnline', message: 'prefs.confirmClearOnline',
            params: { count: customize.olimglists.length }, done() {
                syncSettings();
                if (session !== localStorage.logindata || active !== accountData.active ||
                    before !== accountData.getItem('onlineraws') || ids !== customize.olimglists.join(',')) {
                    sppUi.failure('ui.changed');
                    return;
                }
                saved(saveOnlineGroups([]));
            }
        });
    }
    async function updateOnline(force) {
        const field = input('olimglists');
        if (!field.value.trim() && field.defaultValue) { clearOnline(); return; }
        // 即使 ID 没改动也要补齐本地缺失的组。
        const pending = loadOnlineGroups(field, force);
        if (onlineLoad) status('prefs.saving');
        const ok = await pending;
        if (!onlineLoad && view) status(ok === undefined ? 'prefs.auto' : ok ? 'prefs.saved' : 'prefs.failed');
    }

    function setup() {
        if (root) return;
        root = document.createElement('div');
        root.className = 'stickerpp-conf-panel';
        root.id = 'spp-preferences';
        root.hidden = true;
        root.innerHTML = markup();
        sppAppearance.paint(root);
        appearance = bindThemeSettings(find('#spp-pref-appearance'), { status, issue, saved });
        upload = bindUploadSettings(find('#spp-pref-upload'), saved);
        document.body.append(root);
        const $root = $(root);
        find('.spp-mascot-sample img').onload = find('.spp-mascot-sample img').onerror = preview;
        for (const key of settings) {
            const field = input(key);
            field.closest('.spp-pref-field').querySelector('[role="alert"]').id = 'spp-error-' + key;
            $(field).on('input', () => {
                issue(field, '');
                status('prefs.editing');
                if (key === 'kanbansize' || key === 'kbopacity') sync();
            }).on('blur', event => {
                if (event.relatedTarget?.closest('.stickerpp-res-' + key + ', .stickerpp-res-all')) return;
                commit(key);
            });
            find('.stickerpp-res-' + key).addEventListener('click', () => {
                issue(field, '');
                if (!saveConfig({ [key]: defaultSConf[key] })) { saved(false); return; }
                displaySettings([key]);
                sync();
                status('prefs.saved');
            });
        }
        $root.on('click', '[data-page]', function () {
            switchPage(this.dataset.page);
        }).on('keydown', '[data-page]', function (event) {
            const i = tabs.findIndex(([id]) => id === activePage);
            const prev = (i + tabs.length - 1) % tabs.length, next = (i + 1) % tabs.length;
            const positions = { Home: 0, End: tabs.length - 1, ArrowUp: prev, ArrowDown: next, ArrowLeft: prev, ArrowRight: next };
            if (!Object.hasOwn(positions, event.key)) return;
            event.preventDefault();
            switchPage(tabs[positions[event.key]][0], true);
        }).on('keydown', '.conftext', function (event) {
            if (event.originalEvent?.isComposing) return;
            if (event.key === 'Enter') {
                event.preventDefault();
                this.blur();
            } else if (event.key === 'Escape' && this.value !== this.defaultValue) {
                event.preventDefault();
                event.stopPropagation();
                this.value = this.defaultValue;
                if (this !== input('olimglists')) issue(this, '');
                sync();
                status();
            }
        }).on('input change', '[data-control]', function (event) {
            const key = this.dataset.control;
            input(key).value = this.value;
            issue(input(key), '');
            if (event.type === 'change') commit(key);
            else { preview(); status('prefs.editing'); }
        }).on('change', '.stickerpp-language', function () {
            saved(saveConfig({ language: this.value }));
        }).on('change', '#markdown0, #notauthed0', function () {
            saved(saveConfig({ [this.id.slice(0, -1)]: this.checked }));
        }).on('change', '#spp-default-bbcode', function () {
            saved(saveConfig({ markdown: false }));
        }).on('change', '.stickerpp-res-hidekanban', function () {
            const changes = { showMascot: this.checked };
            if (this.checked) {
                if (!customize.kanbanimg || customize.kanbanimg === nullimg) changes.kanbanimg = defaultSConf.kanbanimg;
                if (Number(customize.kanbansize) <= 0) changes.kanbansize = defaultSConf.kanbansize;
                if (Number(customize.kbopacity) <= 0) changes.kbopacity = defaultSConf.kbopacity;
            }
            saved(saveConfig(changes));
        }).on('change', '.stickerpp-cache-use', function () {
            saved(saveConfig({ cacheImages: this.checked }));
        }).on('change', '.stickerpp-cache-warm', function () {
            saved(saveConfig({ preloadImages: this.checked }));
        }).on('click', '.stickerpp-cache-clear', function () {
            stickerImages.schedule(true);
            if (stickerCache.clear()) {
                refreshMenus(true);
                stickerImages.settings();
                sppUi.success('settings.cacheCleared');
            } else sppUi.failure('settings.cacheError', { source: 'cache' });
        }).on('change', '.locbt', function () {
            const selected = new Set(readConfig().lcimglists.map(Number));
            const index = Number(this.value);
            if (this.checked) selected.add(index);
            else selected.delete(index);
            saved(saveConfig({ lcimglists: Array.from(selected) }));
        }).on('click', '[data-all]', function () {
            saved(saveConfig({ lcimglists: this.dataset.all === 'yes' ? LocalRaws.map((_, i) => i) : [] }));
        }).on('click', '.spp-site-settings', () => siteControls.open())
        .on('click', '.spp-open-shop', () => stickerShop.open())
        .on('change', '#writeable0', function () {
            input('olimglists').disabled = !this.checked;
            if (this.checked && activePage === 'advanced' && view?.active) input('olimglists').focus();
        }).on('click', '.stickerpp-refresh-olimglists', () => updateOnline(true))
        .on('click', '.stickerpp-res-olimglists', clearOnline)
        .on('click', '.stickerpp-res-kanbanloc', () => {
            try { accountData.write({ imgmovePc: null, imgmoveMb: null }); }
            catch (exception) { sppUi.failure('error.position', { source: 'mascot', exception }); return; }
            mascot.update();
            sppUi.success('common.resT');
        }).on('click', '.stickerpp-res-all', () => {
            const session = localStorage.logindata, active = accountData.active;
            const before = accountData.getItem('StickerConf');
            sppUi.ask({ title: 'settings.resetAll', action: 'ui.resetAction', message: 'ui.resetQuestion', done() {
                if (localStorage.logindata !== session || accountData.active !== active || before !== accountData.getItem('StickerConf')) {
                    sppUi.failure('ui.changed');
                    return;
                }
                if (!saveOnlineGroups([], [], true)) { saved(false); return; }
                mascot.update();
                for (const key of settings) issue(input(key), '');
                displaySettings();
                appearance.open();
                upload.open();
                status('prefs.saved');
                sppUi.success('common.resT');
            } });
        });
        $(input('olimglists')).on('blur', event => {
            if ($(event.relatedTarget).is('.stickerpp-refresh-olimglists, .stickerpp-res-olimglists, .stickerpp-res-all')) return;
            updateOnline(false);
        });
        displaySettings();
        displayLocalGroups();
        translate();
        switchPage('general');
    }

    function open(page = 'general') {
        if (view?.active) { switchPage(page); return; }
        syncSettings();
        displaySettings();
        displayLocalGroups();
        translate();
        appearance.open();
        upload.open();
        input('writeable').checked = false;
        input('olimglists').disabled = true;
        for (const key of settings) issue(input(key), '');
        view = sppUi.panel({ title: 'toolbar.settings', kind: 'settings', symbol: 'settings' });
        view.mount(root);
        const state = sppUi.node('span', 'spp-save-indicator');
        statusLabel = sppUi.node('span');
        state.append(sppUi.icon('check'), statusLabel);
        state.setAttribute('role', 'status');
        view.actions.append(state);
        view.accept('prefs.done', () => {
            const invalid = find('[aria-invalid="true"]');
            if (invalid) {
                switchPage(invalid.closest('section').id.slice('spp-pref-'.length));
                invalid.focus();
                return;
            }
            view.close();
        });
        view.onClose = () => {
            root.hidden = true;
            root.removeAttribute('slot');
            view = statusLabel = null;
        };
        view.refresh = translate;
        status(onlineLoad ? 'prefs.saving' : 'prefs.auto');
        switchPage(page);
        view.open(find('#spp-tab-' + page));
    }
    return { setup, open, sync, translate, resetAppearance() { appearance?.open(); upload?.open(); } };
})();
