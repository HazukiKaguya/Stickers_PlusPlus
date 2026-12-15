// 启用规则属于当前安装的脚本。先读规则，再决定是否初始化账号、看板和编辑器。
function createSiteControls() {
    const key = 'StickersPP:site-policy:v1';
    const managed = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const modes = ['full', 'compact', 'off'];
    const labels = { full: 'sites.full', compact: 'sites.compact', off: 'sites.off', inherit: 'sites.inherit' };
    const host = () => appearanceHost();
    function read() {
        let raw;
        if (managed) raw = GM_getValue(key, null);
        else {
            const saved = localStorage.getItem(key);
            try { raw = JSON.parse(saved); }
            catch { /* 忽略损坏的本站记录，用户重新保存时再覆盖。 */ }
        }
        const sites = Object.create(null);
        if (raw?.sites && typeof raw.sites === 'object') {
            for (const [name, mode] of Object.entries(raw.sites)) {
                if (modes.includes(mode) && (managed || name === host())) sites[name] = mode;
            }
        }
        return { base: managed && modes.includes(raw?.base) ? raw.base : 'full', sites };
    }
    function load() {
        try { return read(); }
        catch { return { base: 'full', sites: Object.create(null) }; }
    }
    let policy = load(), registered = false, menuId, menuTitle, current;
    const mode = () => policy.sites[host()] || policy.base;
    const running = mode() !== 'off';
    let compact = mode() === 'compact';

    function sync() {
        policy = load();
        if (running && mode() !== 'off' && compact !== (mode() === 'compact')) {
            compact = mode() === 'compact';
            for (const state of editors) state.toolbar.syncCompact();
        }
        current?.syncPolicy();
    }
    function store(changes, view) {
        try {
            const latest = read();
            // 在刷新前保留草稿和当前工具栏，不能让收起按钮意外撤销本站的停用选择。
            if (!view && (latest.sites[host()] || latest.base) === 'off') {
                sppUi.notice('sites.refreshHint');
                return false;
            }
            if (managed && changes.base) latest.base = changes.base;
            if (changes.site === 'inherit') delete latest.sites[host()];
            else if (modes.includes(changes.site)) latest.sites[host()] = changes.site;
            if (managed) GM_setValue(key, latest);
            else localStorage.setItem(key, JSON.stringify(latest));
            sync();
            return true;
        } catch (exception) {
            if (view) view.error('error.configWrite', null, exception);
            else sppUi.failure('error.configWrite', { source: 'settings', exception });
            return false;
        }
    }
    function setCompact(value) { return store({ site: value ? 'compact' : 'full' }); }

    function open() {
        if (current?.active) return;
        sync();
        const { panel, node, label } = sppUi;
        const view = current = panel({ title: 'sites.title', kind: 'sites', symbol: 'sliders' });
        function select(name, heading, options) {
            const field = node('label', 'field');
            const control = node('select', 'site-' + name);
            for (const item of options) {
                const opt = label('option', '', labels[item]);
                opt.value = item;
                control.append(opt);
            }
            field.append(label('span', 'field-label', heading), control);
            view.body.append(field);
            return control;
        }
        const name = node('p', 'destination muted');
        name.append(label('span', '', 'sites.domain'), node('bdi', '', host()));
        view.body.append(name);
        const site = select('mode', 'sites.current', managed ? ['inherit', ...modes] : modes);
        const base = managed ? select('base', 'sites.default', modes) : null;
        const hint = node('p', 'muted site-info');
        const help = label('p', 'muted site-help', registered ? 'sites.help' : 'sites.fallback');
        view.body.append(hint, help);
        const previous = {site: policy.sites[host()] || (managed ? 'inherit' : 'full'), base: policy.base};
        site.value = previous.site;
        if (base) base.value = previous.base;
        function describe() {
            const effective = site.value === 'inherit' ? base.value : site.value;
            const status = (effective !== 'off') === running ? 'sites.currentMode' : 'sites.reload';
            hint.textContent = tr(status, { mode: tr(labels[effective]) });
        }
        view.refresh = describe;
        view.syncPolicy = () => {
            // 另一页保存时，仅更新用户尚未修改的选项。
            const next = policy.sites[host()] || (managed ? 'inherit' : 'full');
            if (site.value === previous.site) site.value = next;
            if (base && base.value === previous.base) base.value = policy.base;
            previous.site = next;
            previous.base = policy.base;
            describe();
        };
        site.addEventListener('change', describe);
        base?.addEventListener('change', describe);
        describe();
        view.onClose = () => { current = null; };
        view.cancel();
        view.accept('sites.save', () => {
            const changes = {};
            if (site.value !== previous.site) changes.site = site.value;
            if (base && base.value !== previous.base) changes.base = base.value;
            if (Object.keys(changes).length && !store(changes, view)) return;
            view.close();
            if ((mode() !== 'off') !== running) sppUi.notice('sites.refreshHint');
        });
        view.open(site);
    }
    function menu() {
        if (typeof GM_registerMenuCommand !== 'function' || window.top !== window) return;
        const title = 'Stickers PlusPlus · ' + tr('sites.title');
        if (registered && title === menuTitle) return;
        try {
            if (registered && menuId != null && typeof GM_unregisterMenuCommand === 'function') {
                GM_unregisterMenuCommand(menuId);
                registered = false;
            }
            if (registered) return;
            menuId = GM_registerMenuCommand(title, open);
            registered = true;
            menuTitle = title;
        } catch { /* 不支持菜单的管理器也可用下方快捷方式。 */ }
    }
    function register() {
        menu();
        if (managed && typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(key, (_key, _before, _after, remote) => { if (remote) sync(); });
        } else if (!managed) {
            window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
        }
        if (!registered && window.top === window) {
            window.addEventListener('keydown', e => {
                if (!e.defaultPrevented && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS') {
                    e.preventDefault();
                    open();
                }
            });
            // 手机管理器没有菜单或物理键盘时仍能恢复本站。
            if (window.location.hash === '#stickerspp-settings') open();
        }
    }
    return { running, get compact() { return compact; }, register, menu, sync, setCompact, open };
}

function saveCompactToolbar(value) {
    return siteControls.setCompact(value);
}
