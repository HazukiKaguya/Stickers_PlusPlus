// 独立的界面层不改写论坛的 alert、confirm、prompt 或样式。只在需要提示时创建。
const sppUi = (() => {
    const icons = {
        rotate: 'M20 4v6h-6M20 10a8.5 8.5 0 1 0 .2 5',
        crop: 'M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13',
        mosaic: 'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18M4 4l4 4m2 2 4 4m2 2 4 4M4 20l4-4M16 8l4-4',
        cover: 'M3 6h18v12H3ZM6 9h12M6 12h12M6 15h12',
        arrow: 'M4 20 20 4M7 4h13v13',
        rect: 'M3 5h18v14H3Z',
        pen: 'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4M4 16l4 4',
        text: 'M4 8V4h16v4M12 4v16M8 20h8',
        minus: 'M5 12h14',
        plus: 'M5 12h14M12 5v14',
        move: 'M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4',
        undo: 'M10 5 4 11l6 6M4 11h10q6 0 6 7',
        redo: 'M14 5l6 6-6 6m6-6H10q-6 0-6 7',
        music: 'M10 16V5l10-2v11M10 9l10-2M10 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0ZM20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
        video: 'M4 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm12 5 6-4v12l-6-4Z',
        quote: 'M10 5Q4 7 4 13v5h6v-6H6M20 5q-6 2-6 8v5h6v-6h-4',
        lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM12 14v3',
        coin: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 8h4a2 2 0 1 1 0 4H9v5m0-5V8',
        alignLeft: 'M4 5h16M4 10h10M4 15h16M4 20h10',
        alignCenter: 'M4 5h16M7 10h10M4 15h16M7 20h10',
        alignRight: 'M4 5h16M10 10h10M4 15h16M10 20h10',
        highlighter: 'm9 12 8-9 5 5-9 8-4-4ZM9 12l-4 4 4 4 4-4M6 17l-4 4h5l1-2',
        palette: 'M12 3a9 9 0 1 0 0 18c2 0 2.4-1.8 1.6-3.2-.9-1.6.1-3.3 2-3.3H17c3 0 4-1.6 4-4C21 6.6 17 3 12 3ZM7 12h.3M9 8h.3M13 7h.3M17 10h.3',
        monitor: 'M3 4h18v13H3zM12 17v3M8 20h8',
        sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
        moon: 'M20.9 13.2A9 9 0 1 1 10.8 3.1a7.4 7.4 0 0 0 10.1 10.1Z',
        erase: 'M3 13 13 3a1 1 0 0 1 2 0l6 6a1.5 1.5 0 0 1 0 2l-9 9H8l-5-5a1 1 0 0 1 0-2Zm4-4 9 8M12 20h9',
        settings: 'M10 3h4l.6 2.4 1.8 1 2.4-.6 2 3.4-1.8 1.8v2l1.8 1.8-2 3.4-2.4-.6-1.8 1L14 21h-4l-.6-2.4-1.8-1-2.4.6-2-3.4L5 13v-2L3.2 9.2l2-3.4 2.4.6 1.8-1L10 3ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
        star: 'M12 3l2.8 5.6 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 2.9 1.1-6.2L3 9.5l6.2-.9L12 3Z',
        code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
        shuffle: 'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3m4-6q2-3 5-3h2m-3-3 3 3-3 3',
        shop: 'M4 11v9h16v-9M5 4h14l3 6q-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0L5 4Zm5 16v-5h4v5',
        reset: 'M4 5v6h6M4 11a8 8 0 1 1 1 6',
        sliders: 'M4 7h6m4 0h6M4 17h10m4 0h2M14 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
        server: 'M5 3h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 13h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM7 7h1m-1 10h1',
        download: 'M12 3v12m-5-5 5 5 5-5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
        report: 'M8 3h8v4H8zM8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M8 12h8M8 16h5',
        close: 'M6 6l12 12M6 18L18 6',
        check: 'M4 12l5 5L20 6',
        add: 'M12 5v14M5 12h14',
        first: 'M6 5v14M18 5l-7 7 7 7',
        last: 'M18 5v14M6 5l7 7-7 7',
        previous: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
        search: 'M20 20l-4.5-4.5M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z',
        refresh: 'M20 10a8 8 0 1 0-.6 5M20 4v6h-6',
        grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
        image: 'M4 3.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM3 16l5-5 6 6m-2-2 4-4 5 5M16 7.5h.01',
        sticker: 'M13 21H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v4l-8 8Zm0 0v-4a4 4 0 0 1 4-4h4M8 9h.01M15 9h.01M8 13q1.7 1.7 3.2 1',
        upload: 'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
        cloud: 'M7 19h11a4.5 4.5 0 1 0-.5-9A6.5 6.5 0 0 0 5 8.7 5.3 5.3 0 0 0 7 19Z',
        link: 'M9.5 14.5l5-5M8 10l-3 3a4.2 4.2 0 0 0 6 6l3-3M16 14l3-3a4.2 4.2 0 0 0-6-6l-3 3',
        edit: 'M16 4l4 4M4 20l5-1L21 7a1 1 0 0 0 0-1l-3-3a1 1 0 0 0-1 0L5 15l-1 5Z',
        copy: 'M9 8h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM4 16V4a1 1 0 0 1 1-1h10',
        trash: 'M3 6h18M9 6V3h6v3M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
        warning: 'M10.2 4a2.1 2.1 0 0 1 3.6 0l8 14a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3l8-14ZM12 9v4m0 4h.01',
        info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9h.01',
        user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
        logout: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5'
    };
    function node(tag, name, text) {
        const el = document.createElement(tag);
        if (name) el.className = name;
        if (text != null) el.textContent = text;
        return el;
    }
    function icon(name) {
        const result = node('span', 'icon');
        result.setAttribute('aria-hidden', 'true');
        result.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>';
        return result;
    }
    function label(tag, name, key) {
        const el = node(tag, name, tr(key));
        el.dataset.sppText = key;
        return el;
    }
    function button(key, action, variant = '', symbol, iconOnly = false) {
        const el = node('button', 'button ' + variant);
        el.type = 'button';
        if (symbol) el.append(icon(symbol));
        if (iconOnly) {
            el.dataset.sppTitle = key;
            el.title = tr(key);
            el.setAttribute('aria-label', el.title);
        } else el.append(label('span', '', key));
        el.addEventListener('click', action);
        return el;
    }

    // 顶层窗口使用插件自己的样式。凭据表单另用封闭的影子树，避免论坛表单自动扫描。
    const stack = [];
    const notices = new WeakMap();
    let common, serial = 0, previousOverflow;
    function surface(privateForm = false) {
        if (!privateForm && common?.host.isConnected) return common;
        const host = node('div');
        if (!privateForm) host.id = 'stickerpp-ui';
        host.style.cssText = 'all:initial!important;display:contents!important';
        sppAppearance.paint(host);
        const root = host.attachShadow({ mode: privateForm ? 'closed' : 'open' });
        root.append(node('style', '', stickerDialogCss));
        document.body.append(host);
        if (!privateForm) common = root;
        return root;
    }
    const top = () => stack[stack.length - 1];
    function notice(message, level = 'info', duration = 4400, details) {
        const text = uiText(message);
        const parent = top()?.dialog || surface();
        let tray = Array.from(parent.children).find(el => el.classList.contains('notices'));
        if (!tray) {
            tray = node('div', 'notices');
            parent.append(tray);
        }
        if (tray.lastChild?.querySelector('.notice-text')?.textContent === text) {
            if (level !== 'error') return;
            // 相同报错只留下最新的提示条，复制按钮仍与这一次的实际请求对应。
            tray.lastChild.remove();
        }
        const report = level === 'error' || message?.reason
            ? sppDiagnostics.record(message, details?.source || 'notice', details) : null;
        const item = node('div', 'notice ' + level);
        notices.set(item, message);
        item.lang = uiLanguage;
        item.setAttribute('role', level === 'error' ? 'alert' : 'status');
        let timer;
        function dismiss() { clearTimeout(timer); item.remove(); }
        function resume() { clearTimeout(timer); timer = setTimeout(dismiss, duration); }
        item.append(icon(level === 'success' ? 'check' : level === 'error' ? 'warning' : 'info'),
            node('span', 'notice-text', text), button('shop.close', dismiss, 'quiet square', 'close', true));
        if (report) {
            item.classList.add('with-log');
            item.append(sppDiagnostics.copyButton(report));
        }
        item.addEventListener('mouseenter', () => clearTimeout(timer));
        item.addEventListener('focusin', () => clearTimeout(timer));
        item.addEventListener('mouseleave', resume);
        item.addEventListener('focusout', resume);
        if (tray.childElementCount >= 3) tray.firstChild.remove();
        tray.append(item);
        resume();
        return dismiss;
    }
    const success = message => notice(message || 'common.doneT', 'success');
    const failure = (message, details) => notice(message || 'common.errT', 'error', 10000, details);

    function panel({ title, kind, symbol = 'sticker', danger = false, privateForm = false }) {
        const root = surface(privateForm);
        const dialog = node('dialog', 'modal ' + (danger ? 'danger' : ''));
        dialog.dataset.kind = kind;
        dialog.lang = uiLanguage;
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('role', danger ? 'alertdialog' : 'dialog');
        const heading = label('h2', '', title);
        heading.id = 'spp-title-' + (++serial);
        dialog.setAttribute('aria-labelledby', heading.id);
        const header = node('header', 'heading');
        const mark = node('span', 'mark');
        mark.append(icon(symbol));
        const closeButton = button('shop.close', () => close(), 'quiet square stickerpp-close-shop', 'close', true);
        header.append(mark, heading, closeButton);
        const sheet = node('div', 'sheet');
        const body = node('div', 'body');
        const actions = node('footer', 'actions');
        const feedback = node('div', 'error-feedback');
        const errorBox = node('div', 'error-box');
        const copyError = sppDiagnostics.copyButton(null);
        errorBox.id = 'spp-error-' + serial;
        errorBox.setAttribute('role', 'alert');
        feedback.hidden = errorBox.hidden = true;
        feedback.append(errorBox, copyError);
        sheet.append(header, body, feedback, actions);
        dialog.append(sheet);
        let opener, shade, primary, busy = false, request, lastError, currentReply;
        const view = { dialog, sheet, header, body, actions, closeButton, open, close, field, accept, cancel, error, send, mount,
            refreshError() { errorBox.textContent = uiText(lastError); },
            get active() { return dialog.isConnected && stack.includes(view); } };
        function error(message, control, exception) {
            lastError = message;
            view.refreshError();
            feedback.hidden = errorBox.hidden = !message;
            sppDiagnostics.bind(copyError, sppDiagnostics.record(message, kind, { trace: currentReply, exception }));
            for (const old of body.querySelectorAll('[aria-invalid]')) {
                old.removeAttribute('aria-invalid');
                old.removeAttribute('aria-errormessage');
            }
            if (control) {
                control.setAttribute('aria-invalid', 'true');
                control.setAttribute('aria-errormessage', errorBox.id);
                control.focus();
            }
        }
        function field(key, options = {}) {
            const { type = 'text', value = '', placeholder = '', hint, readOnly = false } = options;
            const wrapper = node('label', 'field');
            const control = node(type === 'textarea' ? 'textarea' : 'input');
            if (type !== 'textarea') control.type = type;
            control.autocomplete = 'off';
            control.spellcheck = false;
            control.readOnly = readOnly;
            control.placeholder = placeholder;
            control.value = value;
            wrapper.append(label('span', 'field-label', key), control);
            if (hint) wrapper.append(label('span', 'muted', hint));
            body.append(wrapper);
            return control;
        }
        function accept(key, fn, variant = danger ? 'destructive' : 'primary', symbol) {
            primary = button(key, () => {
                if (top() !== view || busy) return;
                error('');
                try { fn(); } catch (exception) {
                    if (view.active) error('common.errT', null, exception);
                    else failure('common.errT', { exception });
                }
            }, variant, symbol);
            primary.dataset.action = 'accept';
            actions.append(primary);
            return primary;
        }
        function cancel(key = 'ui.cancel') {
            const b = button(key, () => close());
            b.dataset.action = 'cancel';
            actions.append(b);
            return b;
        }
        // 让已有的共享设置控件进入模态层，无需复制节点、重绑事件或加入论坛表单。
        function mount(content) {
            const slot = node('slot');
            slot.name = 'spp-content-' + serial;
            body.append(slot);
            content.slot = slot.name;
            root.host.append(content);
            content.hidden = false;
        }
        function open(initial) {
            if (view.active) return;
            opener = top()?.dialog.getRootNode().activeElement || document.activeElement;
            (top()?.dialog || common)?.querySelector('.notices')?.replaceChildren();
            if (!stack.length) {
                const style = document.documentElement.style;
                previousOverflow = [style.getPropertyValue('overflow'), style.getPropertyPriority('overflow')];
                style.setProperty('overflow', 'hidden', 'important');
            }
            stack.push(view);
            root.append(dialog);
            if (dialog.showModal) dialog.showModal();
            else {
                shade = node('div', 'shade');
                dialog.before(shade);
                dialog.setAttribute('open', '');
                shade.addEventListener('click', () => close());
                document.addEventListener('focusin', containFocus, true);
            }
            (initial || closeButton).focus({ preventScroll: true });
            return view;
        }
        function containFocus(event) {
            if (top() === view && event.target !== root.host && !event.composedPath().includes(dialog)) closeButton.focus();
        }
        function close() {
            if (top() !== view) return;
            stack.pop();
            request?.abort?.();
            view.onClose?.();
            if (shade) {
                document.removeEventListener('focusin', containFocus, true);
                shade.remove();
            }
            if (privateForm) for (const input of dialog.querySelectorAll('input')) input.value = '';
            if (dialog.open && dialog.close) dialog.close();
            dialog.remove();
            if (privateForm) root.host.remove();
            if (!stack.length) {
                const style = document.documentElement.style;
                if (style.overflow === 'hidden') style.setProperty('overflow', ...previousOverflow);
            }
            if (opener?.isConnected && view.restoreFocus !== false) opener.focus({ preventScroll: true });
            else top()?.closeButton.focus({ preventScroll: true });
            view.afterClose?.();
        }
        // 表单可在请求中关闭。关闭后的返回值不会再改动下一次打开的窗口或账号。
        function send(action, options, done) {
            if (busy || !view.active) return;
            const measure = sppDiagnostics.start(action);
            busy = true;
            dialog.setAttribute('aria-busy', 'true');
            if (primary) primary.disabled = true;
            function finish(fn, value, xhr, status) {
                if (!view.active) return;
                busy = false;
                request = null;
                dialog.removeAttribute('aria-busy');
                if (primary) primary.disabled = false;
                // 只为当前响应处理期间产生的错误附加耗时，避免下一次本地校验沿用它。
                const previous = currentReply;
                currentReply = measure(xhr, status);
                try { fn(value); }
                catch (exception) { error('common.errT', null, exception); }
                finally { currentReply = previous; }
            }
            try {
                request = $.ajax({ type: 'POST', dataType: 'json', timeout: 20000, ...options });
                request.done((value, status, xhr) => finish(done, value, xhr, status))
                    .fail((xhr, status) => finish(error, requestProblem(action, { xhr, status }), xhr, status));
            } catch { finish(error, requestProblem(action, { reason: 'error.network' })); }
        }
        let outside = false;
        dialog.addEventListener('pointerdown', e => { outside = e.target === dialog; });
        dialog.addEventListener('click', e => {
            if (outside && e.target === dialog) close();
            outside = false;
        });
        dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
        dialog.addEventListener('close', () => { if (view.active) close(); });
        dialog.addEventListener('keydown', event => {
            event.stopPropagation();
            if (event.isComposing || event.defaultPrevented || top() !== view) return;
            if (event.key === 'Escape') { event.preventDefault(); close(); return; }
            if (event.key === 'Enter' && primary && (event.target.matches('input:not([type="checkbox"]):not([type="file"])') ||
                (event.target.matches('textarea') && (event.ctrlKey || event.metaKey)))) {
                event.preventDefault();
                primary.click();
            }
            if (event.key !== 'Tab') return;
            const list = Array.from(dialog.querySelectorAll('button:enabled, input:enabled, textarea:enabled, select:enabled, a[href], summary, iframe, [tabindex="0"]'))
                .filter(el => !el.closest('[hidden]') && !el.parentElement.closest('details:not([open]) > :not(summary)'));
            const edge = event.shiftKey ? list[0] : list[list.length - 1];
            if (event.target === edge) {
                event.preventDefault();
                (event.shiftKey ? list[list.length - 1] : list[0]).focus();
            }
        });
        for (const type of ['keyup', 'keypress', 'input', 'paste', 'click', 'submit']) {
            dialog.addEventListener(type, e => e.stopPropagation());
        }
        return view;
    }

    function thumbnail(url, name, alt = '') {
        const wrap = node('span', 'thumbnail loading ' + name);
        const missing = () => {
            wrap.classList.remove('loading');
            wrap.classList.add('unavailable');
            wrap.dataset.sppTitle = 'ui.imageUnavailable';
            wrap.title = tr('ui.imageUnavailable');
            wrap.replaceChildren(icon('image'));
        };
        if (typeof url === 'string' && /^(?:https?:)?\/\//i.test(url)) {
            const image = node('img');
            image.alt = alt;
            image.loading = 'lazy';
            image.decoding = 'async';
            image.referrerPolicy = 'no-referrer';
            image.onerror = missing;
            image.onload = () => wrap.classList.remove('loading');
            image.src = url;
            wrap.append(image);
        } else missing();
        return wrap;
    }
    function ask({ title, message, params, action, danger = true, symbol, done }) {
        const view = panel({ title, kind: 'confirm', danger, symbol: symbol || (danger ? 'warning' : 'info') });
        const text = node('p', 'message');
        text.id = 'spp-confirm-' + serial;
        view.dialog.setAttribute('aria-describedby', text.id);
        view.body.append(text);
        view.refresh = () => { text.textContent = tr(message, params); };
        view.refresh();
        const cancel = view.cancel();
        view.accept(action, () => { view.close(); done(); });
        return view.open(cancel);
    }
    function retheme() {
        // 封闭的账号弹窗也要跟随外观，无需关闭窗口或替换正在输入的字段。
        for (const root of new Set([common, ...stack.map(view => view.dialog.getRootNode())])) {
            if (root?.host) sppAppearance.paint(root.host);
        }
    }
    function refresh() {
        for (const view of stack) {
            translateControls(view.dialog);
            view.refreshError();
            view.refresh?.();
        }
        for (const root of new Set([common, ...stack.map(view => view.dialog.getRootNode())])) {
            if (!root) continue;
            for (const item of root.querySelectorAll('.notice')) {
                translateControls(item);
                item.querySelector('.notice-text').textContent = uiText(notices.get(item));
            }
        }
    }
    return { node, button, label, icon, thumbnail, panel, ask, notice, failure, success, refresh, retheme };
})();
