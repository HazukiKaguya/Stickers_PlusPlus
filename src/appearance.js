// 这里的校验函数也用于脚本启动时的旧配置迁移，只依赖已初始化的默认配置。
function parseThemeColor(value) {
    if (typeof value !== 'string') return '';
    const hex = value.trim().replace(/^#/, '');
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return '';
    return '#' + (hex.length === 3 ? hex.replace(/./g, c => c + c) : hex).toUpperCase();
}
function normalizeTheme(value, fallback = defaultSConf.appearance) {
    return {
        mode: ['auto', 'light', 'dark'].includes(value?.mode) ? value.mode : fallback.mode,
        accent: parseThemeColor(value?.accent) || fallback.accent
    };
}
function normalizeSiteThemes(input, fallback) {
    const sites = Object.create(null);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return sites;
    for (const [host, value] of Object.entries(input)) {
        if (!/^(?:[a-z0-9.-]{1,253}|\[[a-f0-9:]+\])$/i.test(host) || Object.hasOwn(Object.prototype, host)) continue;
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        if (!parseThemeColor(value.accent) && !['auto','light','dark'].includes(value.mode)) continue;
        sites[host.toLowerCase()] = normalizeTheme(value, fallback);
    }
    return sites;
}

// 同一域名的不同帖子共用外观，子域名之间可以分别设置。示例页面不存储本地文件路径。
function appearanceHost() {
    return window.location.hostname.toLowerCase().replace(/\.$/, '') || 'forum.example';
}

const sppAppearance = (() => {
    const site = appearanceHost();
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    const presets = [
        ['#6745D7', 'theme.violet'], ['#33489B', 'theme.forumBlue'],
        ['#1873D8', 'theme.sky'], ['#008174', 'theme.teal'],
        ['#428238', 'theme.green'], ['#CD621A', 'theme.amber'],
        ['#C13765', 'theme.rose'], ['#576479', 'theme.graphite']
    ];
    function rgb(hex) {
        return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    }
    function mix(hex, target, ratio) {
        const into = rgb(target);
        return '#' + rgb(hex).map((v,i) => Math.round(v + (into[i] - v) * ratio).toString(16).padStart(2,'0')).join('');
    }
    function luminance(hex) {
        const [r,g,b] = rgb(hex).map(v => {
            const n = v / 255;
            return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
        });
        return .2126 * r + .7152 * g + .0722 * b;
    }
    function ink(hex) { return luminance(hex) > .179 ? '#000000' : '#FFFFFF'; }
    // 保留用户挑选的按钮颜色，独立计算按钮上的文字、次级文字、焦点环和开关。
    // 给强调文字和控件选择与最接近的底色仍有足够对比度的同色系颜色。
    function palette(theme) {
        const dark = theme.mode === 'dark' || (theme.mode === 'auto' && system?.matches);
        const main = theme.accent;
        const paper = dark ? '#222332' : '#FFFFFF';
        const layer = dark ? '#2C2E41' : '#F6F6FB';
        let wash = mix(paper, main, dark ? .24 : .10);
        // 纯白、纯黑等极端色仍需让选中背景与底板有区别。
        if (Math.abs(luminance(wash) - luminance(paper)) < (dark ? .012 : .04)) {
            wash = dark ? '#3B3D52' : '#ECEEF5';
        }
        const bg = (dark ? Math.max : Math.min)(luminance(wash), luminance(layer), luminance(paper));
        function readable(ratio, from = main) {
            for (let i = 0; i <= 100; i += 2) {
                const color = mix(from, dark ? '#FFFFFF' : '#000000', i / 100);
                const relative = (luminance(color) + .05) / (bg + .05);
                if ((dark ? relative : 1 / relative) >= ratio) return color;
            }
            return dark ? '#FFFFFF' : '#000000';
        }
        const accent = readable(4.6, dark ? mix(main, '#FFFFFF', .56) : main);
        const onMain = ink(main);
        const control = readable(3.1);
        return { mode: dark ? 'dark' : 'light', colors: {
            main, 'on-main': onMain, accent, wash, focus: control, control, 'on-control': ink(control),
            hover: mix(main, onMain === '#FFFFFF' ? '#000000' : '#FFFFFF', .13),
            'main-edge': Math.abs(luminance(main)-luminance(paper)) < .12 ? accent : 'transparent'
        } };
    }
    function selected(config = customize) {
        if (config.siteThemes && Object.hasOwn(config.siteThemes, site)) return config.siteThemes[site];
        return config.appearance || defaultSConf.appearance;
    }
    const painted = new WeakMap();
    let current = palette(selected());
    function paint(element) {
        if (!element || painted.get(element) === current) return;
        element.dataset.sppTheme = current.mode;
        for (const [name, value] of Object.entries(current.colors)) {
            element.style.setProperty('--spp-' + name, value);
        }
        painted.set(element, current);
    }
    function refresh() {
        const appearance = selected();
        const mode = appearance.mode === 'auto' ? (system?.matches ? 'dark' : 'light') : appearance.mode;
        if (current.mode === mode && current.colors.main === appearance.accent) return;
        current = palette(appearance);
        for (const state of editors) {
            paint(state.container);
            paint(state.tools);
            paint(state.extra);
        }
        paint(document.getElementById('spp-preferences'));
        document.querySelectorAll('.stickerpp-zoom-in').forEach(paint);
        sppUi.retheme();
    }
    function watch() {
        if (system?.addEventListener) system.addEventListener('change', refresh);
        else system?.addListener?.(refresh);
    }
    function save(scope, change) {
        // 以刚读到的账号配置为准，避免其它标签页新增的站点外观被旧副本覆盖。
        const latest = readConfig();
        if (configNotice) { syncSettings(); return false; }
        if (scope === 'default') {
            return saveConfig({ appearance: change ? normalizeTheme(change, latest.appearance) : { ...defaultSConf.appearance } });
        }
        const sites = { ...latest.siteThemes };
        if (change) sites[site] = normalizeTheme(change, selected(latest));
        else delete sites[site];
        return saveConfig({ siteThemes: sites });
    }
    return { site, presets, selected, paint, refresh, watch, save, ink };
})();
