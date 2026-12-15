// 只保留本页最近的排错信息。不采集控制台、URL、请求正文、文件内容和原始异常文本。
const sppDiagnostics = (() => {
    const limit = 10;
    const recent = [];
    const byProblem = new WeakMap();
    const bindings = new WeakMap();
    const operations = {
        'shop.loadError': 'GetList', 'error.packLoad': 'Get', 'error.verify': 'CheckSession',
        'dialog.loginError': 'Login', 'dialog.registerError': 'Register', 'dialog.checkLinkError': 'Tutoken',
        'error.imageLogin': 'tokens', 'dialog.linkError': 'tupdate', 'dialog.syncError': 'picsupdate',
        'error.restore': 'picsdata', 'error.imageUpload': 'upload'
    };
    const operationNames = new Set([...Object.values(operations), 'GetListR']);
    const sources = new Set(['shop', 'detail', 'submit', 'add', 'library', 'export', 'settings', 'sites', 'confirm',
        'login', 'register', 'quick-login', 'logout', 'link-account', 'upload', 'restore', 'account',
        'resource', 'editor', 'stickers', 'cache', 'mascot', 'notice']);
    const causes = new Set(['Error', 'TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'DOMException',
        'QuotaExceededError', 'SecurityError', 'NotAllowedError', 'NetworkError', 'AbortError', 'TimeoutError']);
    const statuses = new Set(['timeout', 'parsererror', 'error', 'abort', 'success', 'nocontent', 'notmodified']);
    const modes = new Set(['markdown', 'visual', 'iframe', 'text']);

    function environment() {
        const ua = navigator.userAgent || '';
        const browsers = [
            ['Edge', /Edg(?:A|iOS)?\/(\d{1,4})/], ['Firefox', /(?:Firefox|FxiOS)\/(\d{1,4})/],
            ['Opera', /OPR\/(\d{1,4})/], ['Chrome', /(?:Chrome|CriOS)\/(\d{1,4})/],
            ['Safari', /Version\/(\d{1,4}).*Safari/]
        ];
        const env = {
            browser: 'other',
            platform: /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
                : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other',
            layout: window.innerWidth <= 540 ? 'narrow' : window.innerWidth <= 830 ? 'medium' : 'wide',
            online: navigator.onLine !== false,
            adapter: stickerBuild.preview ? 'preview' : isBangumiSite() ? 'bangumi' : isKfMobile ? 'kf-mobile' : isKF ? 'kf' : isMobile ? 'mobile' : 'default'
        };
        for (const [browser, pattern] of browsers) {
            const result = pattern.exec(ua);
            if (result) { env.browser = browser + ' ' + result[1]; break; }
        }
        const manager = typeof GM_info !== 'undefined' && GM_info?.scriptHandler;
        if (['Tampermonkey', 'Greasemonkey', 'Violentmonkey', 'Userscripts'].includes(manager)) {
            env.manager = manager;
            const version = typeof GM_info.version === 'string' && /^(\d{1,4}\.\d{1,4})(?:\.|$)/.exec(GM_info.version);
            if (version) env.managerVersion = version[1];
        }
        return env;
    }

    // 计时器只接收固定的操作标识。从不持有请求选项或响应对象。
    function start(key, { page, unverified, mode } = {}) {
        const started = performance.now();
        return (xhr, status) => {
            const trace = { elapsedMs: Math.max(0, Math.round(performance.now() - started)) };
            if (Object.hasOwn(operations, key)) {
                trace.operation = key === 'shop.loadError' && unverified ? 'GetListR' : operations[key];
            }
            if (Number.isSafeInteger(page) && page > 0) trace.page = page;
            if (modes.has(mode)) trace.editor = mode;
            if (statuses.has(status)) trace.transportStatus = status;
            const http = xhr?.status;
            if (http === 0 || (Number.isInteger(http) && http >= 100 && http < 600)) trace.httpStatus = http;
            return trace;
        };
    }

    function record(message, source, { trace, exception, previous, image } = {}) {
        if (!message) return null;
        const problem = typeof message === 'object' ? message : { key: message };
        if (byProblem.has(problem)) return byProblem.get(problem);
        const key = typeof problem.key === 'string' && Object.hasOwn(messages, problem.key) ? problem.key : 'common.errT';
        const safe = { key };
        if (typeof problem.reason === 'string' && problem.reason.startsWith('error.') && Object.hasOwn(messages, problem.reason)) {
            safe.reason = problem.reason;
        }
        if (Number.isInteger(problem.http) && problem.http >= 400 && problem.http < 600) safe.http = problem.http;
        if (typeof problem.code === 'string' && /^-?\d{1,9}$/.test(problem.code)) safe.code = problem.code;
        // 翻译参数中可能含有用户输入。只允许具体错误中起定位作用的数字。
        const param = { 'error.packLoad': 'id', 'library.invalidAt': 'number', 'dialog.indexRange': 'count' }[key];
        if (param && Number.isSafeInteger(problem.params?.[param]) && problem.params[param] > 0) {
            safe.params = { [param]: problem.params[param] };
        }
        const data = {
            app: 'Stickers PlusPlus', version: stickerBuild.version, timeUTC: new Date().toISOString(),
            source: sources.has(source) ? source : 'notice',
            event: key, reason: safe.reason, locale: uiLanguage, summary: uiText(safe)
        };
        if (safe.params) data[safe.key === 'error.packLoad' ? 'packId' : param] = safe.params[param];
        const timing = trace || problem.trace;
        if (timing) {
            if (Number.isSafeInteger(timing.elapsedMs) && timing.elapsedMs >= 0) data.elapsedMs = timing.elapsedMs;
            if (statuses.has(timing.transportStatus)) data.transportStatus = timing.transportStatus;
            if (timing.httpStatus === 0 || (Number.isInteger(timing.httpStatus) && timing.httpStatus >= 100 && timing.httpStatus < 600)) {
                data.httpStatus = timing.httpStatus;
            }
            if (modes.has(timing.editor)) data.editor = timing.editor;
            if (key === 'shop.loadError' && Number.isSafeInteger(timing.page) && timing.page > 0) data.page = timing.page;
        }
        if (Object.hasOwn(operations, key)) data.operation = operations[key];
        if (operationNames.has(timing?.operation)) data.operation = timing.operation;
        if (source === 'editor' && key.startsWith('convert.')) data.editor = 'markdown';
        if (source === 'stickers' && image) {
            if (['builtin', 'online', 'personal', 'random'].includes(image.group)) data.group = image.group;
            if (Number.isSafeInteger(image.number) && image.number > 0) data.tile = image.number;
            if (Number.isSafeInteger(image.elapsedMs) && image.elapsedMs >= 0) data.elapsedMs = image.elapsedMs;
            data.cacheFallback = image.cacheFallback === true;
        }
        if (safe.http) data.httpStatus = safe.http;
        if (safe.code) data.apiCode = safe.code;
        const exceptionName = exception?.name;
        if (causes.has(exceptionName)) data.exception = exceptionName;
        // HTTP 请求成功和业务失败可以同时发生，避免将成功返回 JSON 误解成操作成功。
        if (data.operation) {
            data.method = 'POST';
            if (data.httpStatus >= 400) data.failure = 'http';
            else if (data.httpStatus === 0 || ['error.network', 'error.timeout', 'error.offline'].includes(data.reason)) data.failure = 'network';
            else if (data.reason === 'error.invalidReply' || data.transportStatus === 'parsererror' || key === 'shop.invalidList') data.failure = 'response';
            else if (data.exception) data.failure = 'exception';
            else data.failure = 'api';
        }
        data.environment = environment();

        // 同一面板里大量贴纸几乎同时失败时，只占用一条记录。之前复制的快照不会被改变。
        if (source === 'stickers' && previous && previous === recent[0] && previous.data.event === key &&
            previous.data.reason === data.reason && Date.now() - Date.parse(previous.data.timeUTC) < 30000) {
            data.firstTimeUTC = previous.data.firstTimeUTC || previous.data.timeUTC;
            data.repeats = (previous.data.repeats || 1) + 1;
            recent.shift();
        }
        const entry = { safe, data };
        recent.unshift(entry);
        if (recent.length > limit) recent.length = limit;
        if (typeof message === 'object') byProblem.set(problem, entry);
        return entry;
    }

    function serialize(entry) { return JSON.stringify(entry.data, null, 2); }

    function bind(control, entry) { bindings.get(control)(entry); }
    function copyButton(entry, { inline = false, manual, copied, primary = false } = {}) {
        const { button, icon } = sppUi;
        let busy = false, timer, current;
        const control = button('diagnostics.copy', async () => {
            if (busy || !current) return;
            busy = true;
            const report = current;
            try {
                await navigator.clipboard.writeText(serialize(report));
                if (control.isConnected && current === report) {
                    render(true);
                    copied?.();
                    timer = setTimeout(() => render(false), 2200);
                }
            } catch {
                if (control.isConnected && current === report) {
                    if (manual) manual();
                    else open(report, true);
                }
            } finally {
                busy = false;
            }
        }, primary ? 'primary copy-log' : 'copy-log', inline ? null : 'copy');
        if (inline) control.className = 'stickerpp-copy-log';
        control.setAttribute('aria-live', 'polite');
        const caption = control.querySelector('[data-spp-text]');
        function render(copied) {
            clearTimeout(timer);
            const key = copied ? 'diagnostics.copied' : 'diagnostics.copy';
            caption.dataset.sppText = key;
            caption.textContent = tr(key);
            if (!inline) control.querySelector('.icon').replaceWith(icon(copied ? 'check' : 'copy'));
            control.classList.toggle('copied', copied);
        }
        bindings.set(control, next => {
            if (current !== next) render(false);
            current = next;
            control.hidden = !next;
        });
        bind(control, entry);
        return control;
    }

    // 一次只复制所选记录。剪贴板不可用时直接展示同一份内容供手动复制。
    function open(selected, fallback = false) {
        const { panel, node, label, button } = sppUi;
        const view = panel({ kind: 'diagnostics', title: 'diagnostics.title', symbol: 'report' });
        const entries = recent.slice();
        if (selected && !entries.includes(selected)) entries.unshift(selected);
        const help = node('p', 'muted log-help');
        view.body.append(help);
        const updateHelp = () => { help.textContent = tr('diagnostics.privacy', { count: limit }); };
        updateHelp();
        if (!entries.length) {
            view.refresh = updateHelp;
            view.body.prepend(label('p', 'message', 'diagnostics.empty'));
            view.open(view.cancel('shop.close'));
            return;
        }
        const picker = node('select', 'log-picker');
        view.body.classList.add('log-body');
        const field = node('label', 'field log-selection');
        field.append(label('span', 'field-label', 'diagnostics.choose'), picker);
        view.body.insertBefore(field, help);
        const output = view.field('diagnostics.preview', { type: 'textarea', readOnly: true });
        output.parentElement.classList.add('log-content');
        output.className = 'log-preview';
        output.wrap = 'soft';
        const hint = label('p', 'log-manual', 'diagnostics.manual');
        hint.setAttribute('role', 'status');
        hint.hidden = true;
        view.body.append(hint);
        function showHint(visible) {
            hint.hidden = !visible;
            view.body.classList.toggle('manual-copy', visible);
        }
        function manual() {
            showHint(true);
            output.focus();
            output.select();
        }
        if (!fallback) {
            const clear = button('diagnostics.clear', () => { recent.length = 0; view.close(); }, 'quiet danger-link', 'trash');
            view.actions.append(clear);
        }
        view.cancel('shop.close');
        const copy = copyButton(null, { primary: true, manual, copied: () => showHint(false) });
        view.actions.append(copy);
        for (let i = 0; i < entries.length; i++) {
            const option = node('option');
            option.value = String(i);
            picker.append(option);
        }
        view.refresh = () => {
            updateHelp();
            entries.forEach((entry, i) => {
                const { timeUTC, httpStatus, apiCode, repeats } = entry.data;
                const time = new Date(timeUTC).toLocaleTimeString(uiLanguage, { hourCycle: 'h23' });
                const code = httpStatus >= 400 ? 'HTTP ' + httpStatus : apiCode ? '#' + apiCode : '';
                const parts = [time, code, repeats ? '×' + repeats : '', tr(entry.safe.key, entry.safe.params)];
                picker.options[i].textContent = parts.filter(Boolean).join(' · ');
            });
        };
        function choose() {
            const entry = entries[picker.selectedIndex];
            output.value = serialize(entry);
            output.scrollTop = output.scrollLeft = 0;
            showHint(false);
            bind(copy, entry);
        }
        picker.selectedIndex = Math.max(0, entries.indexOf(selected));
        picker.addEventListener('change', choose);
        view.refresh();
        choose();
        view.open(fallback ? output : copy);
        if (fallback) manual();
    }

    return { start, record, copyButton, bind, open: () => open() };
})();
