// 菜单与编辑器一一对应。偏好设置在页面内共用一个窗口。
const toolbarIcons = new Map();
function toolbarIcon(name) {
    if (!toolbarIcons.has(name)) toolbarIcons.set(name, sppUi.icon(name).outerHTML);
    return toolbarIcons.get(name);
}
function toolButton(name, key, icon, more = false) {
    const short = { t: 'toolbar.shortUpload', i: 'toolbar.shortManage', y: 'toolbar.shortCloud', g: 'toolbar.shortPacks' }[name];
    return `<button type="button" class="spp-button stickerpp-user-${name}" data-spp-title="${key}" data-spp-value="${key}">
        ${toolbarIcon(icon)}<span class="spp-caption" data-spp-text="${key}"></span>${short ? `<span class="spp-short" data-spp-text="${short}"></span>` : ''}${more ? toolbarIcon('down') : ''}</button>`;
}

function getSubMenuHtml() {
    const links = document.createElement('div');
    const order = ['Userimg', 'Bangumi', 'Shortcut', 'Markdown', 'KfSmile', 'Kaomoji', 'Random'];
    const glyphs = { Shortcut: 'code', Userimg: 'star', Random: 'shuffle' };
    for (const key of new Set([...order, ...Object.keys(menus)])) {
        const data = menus[key];
        if (!data) continue;
        const link = document.createElement('a');
        link.className = 'stickerpp-sub-menu';
        link.href = '#';
        link.setAttribute('role', 'button');
        link.setAttribute('aria-expanded', 'false');
        link.dataset.key = key;
        link.title = data.desc || data.title;
        if (Object.hasOwn(glyphs, key)) link.append(sppUi.icon(glyphs[key]));
        link.append(sppUi.node('span', 'spp-name', data.title || key));
        links.append(link);
    }
    return links.innerHTML;
}

function toolbarMarkup(qufen) {
    return `<div class="stickerpp-menu" id="smilepndw${qufen}">
        <input type="file" class="stickerpp-user-p" id="stickerpp-user-p${qufen}" accept="image/*" hidden>
        <div class="spp-head">
            <div class="spp-actions">
                ${toolButton('t', 'toolbar.upload', 'image')}
                ${toolButton('i', 'toolbar.custom', 'sticker', true)}
                ${toolButton('y', 'toolbar.cloud', 'cloud', true)}
                ${toolButton('cfg', 'toolbar.settings', 'settings')}
                <button type="button" class="spp-compact-toggle" aria-expanded="true" aria-controls="spp-convert-${qufen}" data-spp-title="toolbar.collapseToolbar">
                    ${toolbarIcon('up')}<span data-spp-text="toolbar.collapseToolbar"></span>
                </button>
            </div>
            <div class="stickerpp-convert-controls" id="spp-convert-${qufen}">
                <div class="spp-modes" role="group" data-spp-title="toolbar.mode">
                    <button type="button" class="spp-plain" data-spp-text="toolbar.textMode" aria-pressed="true"></button>
                    <label data-spp-title="menu.markdownDesc"><input type="checkbox" class="stickerpp-md-mode" aria-label="Markdown → BBCode" id="spp-md-mode${qufen}"><span>Markdown<span class="spp-target"> → BBCode</span></span></label>
                    <label class="stickerpp-visual-label"><input type="checkbox" class="realeditclick" id="realedit${qufen}" value="realedit"><span data-spp-text="toolbar.richMode"></span></label>
                </div>
                <label class="spp-preview" data-spp-title="convert.preview"><input type="checkbox" class="stickerpp-preview-toggle" aria-labelledby="spp-preview-label-${qufen}"><span>${toolbarIcon('eye')}<span id="spp-preview-label-${qufen}" data-spp-text="toolbar.previewMode"></span></span></label>
            </div>
        </div>
        <div class="spp-rail">
            <button class="spp-arrow spp-back" type="button" data-spp-title="toolbar.previousGroups" hidden>${toolbarIcon('previous')}</button>
            <div class="stickerpp-links">${getSubMenuHtml()}</div>
            <button class="spp-arrow spp-forward" type="button" data-spp-title="toolbar.nextGroups" hidden>${toolbarIcon('next')}</button>
            ${toolButton('g','toolbar.packs','grid')}
        </div>
        <div class="spp-drawer" id="spp-drawer-${qufen}" hidden>
            <div class="spp-drawer-head">
                <strong class="spp-drawer-title" aria-live="polite"></strong>
                <span class="spp-drawer-count"></span>
                <button type="button" class="stickerpp-close-panel" data-spp-title="toolbar.closePanel">${toolbarIcon('up')}<span data-spp-text="toolbar.fold"></span></button>
            </div>
            <div class="stickerpp-diy-panel spp-tools" hidden>
                ${toolButton('c','toolbar.add','add')}
                ${toolButton('u','toolbar.edit','edit')}
                ${toolButton('r','toolbar.export','download')}
                ${toolButton('d','toolbar.delete','trash')}
                ${toolButton('diagnostics','diagnostics.title','report')}
            </div>
            <div class="stickerpp-acc-panel" hidden>
                <div class="stickerpp-account-status" role="status"></div>
                <div class="spp-tools">
                    ${toolButton('log','account.login','user')}
                    ${toolButton('reg','account.register','add')}
                    ${toolButton('img','account.bind','link')}
                    ${toolButton('ltc','account.upload','upload')}
                    ${toolButton('ctl','account.restore','download')}
                    ${toolButton('undo-restore','account.undo','reset')}
                    ${toolButton('out','account.logout','logout')}
                </div>
            </div>
            <div class="stickerpp-bqz-panel" hidden>
                <div class="spp-tools">
                    <label class="spp-find">${toolbarIcon('search')}<input type="search" form="spp-search-${qufen}" autocomplete="off" data-spp-placeholder="toolbar.searchGroups"></label>
                    ${toolButton('oln','packs.shop','shop')}
                    ${toolButton('loc','packs.local','grid')}
                    ${toolButton('raw','packs.submit','upload')}
                </div>
                <div class="spp-directory"></div>
                <p class="spp-no-groups" data-spp-text="toolbar.noGroups" hidden></p>
            </div>
        </div>
    </div>`;
}

// 用一行滚动条容纳任意数量的分组，窄屏可以直接滑动，也能从完整目录跳转。
function bindToolbar(state) {
    const { container, textArea, picker } = state;
    const $container = $(container);
    const find = selector => container.querySelector(selector);
    const drawer = find('.spp-drawer');
    const menu = find('.stickerpp-menu'), head = find('.spp-head');
    const compactToggle = find('.spp-compact-toggle');
    const strip = find('.stickerpp-links');
    const rail = find('.spp-rail');
    const back = find('.spp-back'), forward = find('.spp-forward');
    const directory = find('.spp-directory'), search = find('.spp-find input');
    const sections = [
        ['i', '.stickerpp-diy-panel', 'toolbar.custom'],
        ['y', '.stickerpp-acc-panel', 'toolbar.cloud'],
        ['g', '.stickerpp-bqz-panel', 'toolbar.packs']
    ].map(([key, selector, title]) => ({
        button: find('.stickerpp-user-' + key), panel: find(selector), title
    }));
    let active, observer;
    function edges() {
        // 箭头占用的宽度也计入可用空间，避免临界宽度来回显示或隐藏。
        const full = strip.clientWidth + back.offsetWidth + forward.offsetWidth;
        const overflow = full > 0 && strip.scrollWidth > full + 1;
        back.hidden = forward.hidden = !overflow;
        back.disabled = strip.scrollLeft <= 1;
        forward.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
        strip.classList.toggle('spp-more-left', overflow && !back.disabled);
        strip.classList.toggle('spp-more-right', overflow && !forward.disabled);
    }
    function reveal(link) {
        if (!link || !strip.clientWidth) return;
        const r = link.getBoundingClientRect(), bounds = strip.getBoundingClientRect();
        if (r.left < bounds.left) strip.scrollLeft += r.left - bounds.left - 4;
        else if (r.right > bounds.right) strip.scrollLeft += r.right - bounds.right + 4;
        edges();
    }
    function move(direction) {
        // 分组名的宽度随语言变化。翻页时从未完整展示的分组开始，避免留下半个名称。
        const bounds = strip.getBoundingClientRect();
        let item = direction > 0 ? strip.firstElementChild : strip.lastElementChild;
        if (direction > 0) {
            while (item && item.getBoundingClientRect().right <= bounds.right - 2) item = item.nextElementSibling;
        } else {
            while (item && item.getBoundingClientRect().left >= bounds.left + 2) item = item.previousElementSibling;
            if (item) {
                const limit = item.getBoundingClientRect().right - strip.clientWidth + 6;
                while (item.previousElementSibling && item.previousElementSibling.getBoundingClientRect().left >= limit) {
                    item = item.previousElementSibling;
                }
            }
        }
        const shift = item ? item.getBoundingClientRect().left - bounds.left - 3 : 0;
        strip.scrollLeft += direction * shift > 1 ? shift : direction * strip.clientWidth;
        edges();
    }
    back.addEventListener('click', () => move(-1));
    forward.addEventListener('click', () => move(1));
    strip.addEventListener('scroll', edges, { passive: true });
    strip.addEventListener('keydown', event => {
        const link = event.target.closest('a');
        if (!link) return;
        const targets = { ArrowLeft: link.previousElementSibling, ArrowRight: link.nextElementSibling,
            Home: strip.firstElementChild, End: strip.lastElementChild };
        if (event.key === ' ') { event.preventDefault(); link.click(); }
        else if (Object.hasOwn(targets, event.key)) {
            event.preventDefault();
            const next = targets[event.key];
            next?.focus({ preventScroll: true });
            reveal(next);
        }
    });

    function showDirectory() {
        const frag = document.createDocumentFragment();
        for (const link of strip.children) {
            const item = sppUi.node('button', 'spp-jump', link.textContent);
            item.type = 'button';
            item.dataset.group = link.dataset.key;
            item.title = link.title;
            frag.append(item);
        }
        directory.replaceChildren(frag);
        filter();
    }
    function filter() {
        const term = search.value.trim().normalize('NFKC').toLowerCase();
        let found = 0;
        for (const item of directory.children) {
            const data = menus[item.dataset.group];
            const haystack = [data.title, data.desc, data.group?.id].join(' ').normalize('NFKC').toLowerCase();
            item.hidden = !haystack.includes(term);
            if (!item.hidden) found++;
        }
        find('.spp-no-groups').hidden = found !== 0;
    }
    function jump(item) {
        if (!item) return;
        const link = Array.from(strip.children).find(el => el.dataset.key === item.dataset.group);
        if (!link) return;
        link.focus({ preventScroll: true });
        link.click();
    }
    directory.addEventListener('click', event => jump(event.target.closest('.spp-jump')));
    search.addEventListener('input', filter);
    search.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            jump(directory.querySelector('button:not([hidden])'));
        }
    });

    function collapse(focus = false) {
        const previous = active;
        if (previous) {
            previous.button.setAttribute('aria-expanded', 'false');
            previous.button.classList.remove('stickerpp-sub-menu-active');
        }
        active = null;
        drawer.hidden = true;
        for (const section of sections) section.panel.hidden = true;
        stickerImages.hidePanels($container);
        if (focus) previous?.button.focus({ preventScroll: true });
    }
    function caption() {
        if (!active) return;
        const data = menus[active.key];
        find('.spp-drawer-title').textContent = active.title ? tr(active.title) : data.title;
        const number = active.panel.classList.contains('spp-empty') ? 0 : active.panel.children.length;
        find('.spp-drawer-count').textContent = active.key && data.datatype !== 'plain' ? tr('shop.count', { count: number }) : '';
    }
    function select(button) {
        button.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-controls', drawer.id);
        button.classList.add('stickerpp-sub-menu-active');
    }
    function show(entry) {
        const closing = active?.button === entry.button && active.panel.isConnected;
        collapse();
        if (closing) return;
        active = entry;
        drawer.hidden = false;
        select(entry.button);
        entry.panel.hidden = false;
        if (entry.key) {
            if (!entry.panel.isConnected) drawer.append(entry.panel);
            entry.panel.style.display = 'block';
            stickerImages.observe(entry.panel);
            reveal(entry.button);
            if (entry.key === 'KfSmile' || LocalRaws.includes(menus[entry.key]?.group)) {
                try { localStorage.setItem('StickerPP:lastGroup', entry.key); } catch { /* 预加载偏好不影响插入。 */ }
            }
        } else if (entry.panel.contains(search)) {
            search.value = '';
            showDirectory();
        }
        caption();
    }
    for (const section of sections) {
        section.button.setAttribute('aria-expanded', 'false');
        section.button.setAttribute('aria-controls', drawer.id);
        section.button.addEventListener('click', event => {
            show(section);
            // 键盘和鼠标可以立即输入。触屏用户先看目录，点搜索框再唤起软键盘。
            if (active === section && section.panel.contains(search) &&
                (!event.detail || window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)) {
                search.focus({ preventScroll: true });
            }
        });
    }
    find('.stickerpp-close-panel').addEventListener('click', () => collapse(true));
    strip.addEventListener('click', event => {
        const button = event.target.closest('.stickerpp-sub-menu');
        if (!button) return;
        event.preventDefault();
        const key = button.dataset.key;
        if (!menus[key]) return;
        const old = Array.from(drawer.querySelectorAll('.stickerpp-smile-panel')).find(el => el.dataset.key === key);
        show({ key, button, panel: old || createSmilePanel(key) });
    });
    function escape(event) {
        if (event.key !== 'Escape' || event.isComposing || !active || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.target === search && search.value) {
            search.value = '';
            filter();
        } else collapse(find('.stickerpp-menu').contains(event.target));
    }
    container.addEventListener('keydown', escape);
    textArea.addEventListener('keydown', escape);
    state.tools.addEventListener('keydown', escape);

    function refresh() {
        if (active?.key && (!active.panel.isConnected || !active.button.isConnected)) {
            const key = active.key;
            const button = Array.from(strip.children).find(el => el.dataset.key === key);
            if (button && active.panel.isConnected) {
                active.button = button;
                select(button);
            } else {
                collapse();
                if (button && key === 'Userimg') show({ key, button, panel: createSmilePanel(key) });
            }
        }
        if (active?.panel.contains(search)) showDirectory();
        caption();
        edges();
        if (active?.key) reveal(active.button);
    }
    // 复用分组栏，避免重复控件或中断编辑器。折叠只改变排版，不切换发帖模式。
    function syncCompact() {
        const compact = siteControls.compact;
        if (menu.classList.contains('spp-compact') === compact) return;
        const focus = document.activeElement;
        if (compact) {
            collapse();
            head.prepend(rail);
            strip.scrollLeft = 0;
        } else head.after(rail);
        menu.classList.toggle('spp-compact', compact);
        compactToggle.setAttribute('aria-expanded', String(!compact));
        const key = compact ? 'toolbar.expandToolbar' : 'toolbar.collapseToolbar';
        compactToggle.dataset.sppTitle = compactToggle.querySelector('[data-spp-text]').dataset.sppText = key;
        translateControls(compactToggle);
        compactToggle.removeAttribute('lang'); // 继承工具栏语言，便于打开设置后即时切换。
        edges();
        if (rail.contains(focus)) {
            focus.focus({ preventScroll: true });
            if (strip.contains(focus)) reveal(focus);
        } else if (compact && (drawer.contains(focus) || find('.stickerpp-convert-controls').contains(focus))) {
            compactToggle.focus({ preventScroll: true });
        }
        if (active?.key) reveal(active.button);
    }
    compactToggle.addEventListener('click', () => saveCompactToolbar(!menu.classList.contains('spp-compact')));
    function mount() {
        syncCompact();
        if (typeof ResizeObserver === 'function') {
            observer = new ResizeObserver(edges);
            observer.observe(rail);
        } else window.addEventListener('resize', edges);
        refresh();
    }
    function unmount() {
        observer?.disconnect();
        window.removeEventListener('resize', edges);
        collapse();
    }
    state.toolbar = { mount, unmount, refresh, syncCompact };

    // 开始写正文时收起管理面板，贴纸面板可留着连续插入。
    function closeTools() { if (active?.title) collapse(); }
    textArea.addEventListener('focus', closeTools);
    state.editor.addEventListener('focus', closeTools);
    state.tools.addEventListener('focusin', closeTools);
    find('.stickerpp-convert-controls').addEventListener('click', closeTools, true);
    find('.spp-plain').addEventListener('click', () => {
        if (state.markdown && !setMarkdown(state, false)) return;
        if (state.visual) {
            setVisual(state, false);
            saveConfig({ realedit: false });
        }
        textArea.focus({ preventScroll: true });
    });

    $container.on('click', '.stickerpp-tile, .stickerpp-smile-text', function (e) {
        e.preventDefault();
        if (this.dataset.state === 'error') { stickerImages.retry(this); return; }
        if (this.dataset.state && this.dataset.state !== 'ready') return;
        const item = this.querySelector('img') || this;
        const group = this.closest('.stickerpp-smile-panel')?.dataset.key;
        insertSticker(state, item.dataset.src, item.dataset.code, null, group);
        if (!state.frame && !state.visual) {
            const target = state.markdown ? state.source : textArea;
            if (/(Mobile|MIDP)/i.test(navigator.userAgent)) target.blur(); else target.focus();
        }
    }).on(window.PointerEvent ? 'pointerenter' : 'mouseenter', '.stickerpp-smile', function (event) {
        $('.stickerpp-zoom-in').remove();
        // 部分手机在点击后会合成鼠标悬停，但不会触发离开事件，放大图会一直挡住工具栏。
        const pointer = event.originalEvent;
        if (pointer?.pointerType === 'touch' || pointer?.sourceCapabilities?.firesTouchEvents ||
            window.matchMedia?.('(any-hover: none)').matches) return;
        showZoomInImage($(this));
    }).on(window.PointerEvent ? 'pointerleave' : 'mouseleave', '.stickerpp-smile', function () {
        $('.stickerpp-zoom-in').remove();
    }).on('change', '.stickerpp-user-p', function (e) {
        if (this.files[0]) upimgfunc(this.files[0], state);
        this.value = '';
    }).on('click', '.stickerpp-user-t', function (e) {
        e.preventDefault(); picker.click();
    }).on('click', '.stickerpp-user-c, .spp-add-empty', function (e) {
        e.preventDefault(); stickerLibrary.add();
    }).on('click', '.stickerpp-user-r', function (e) {
        e.preventDefault(); stickerLibrary.exportList();
    }).on('click', '.stickerpp-user-u', function (e) {
        e.preventDefault(); stickerLibrary.edit();
    }).on('click', '.stickerpp-user-d', function (e) {
        e.preventDefault(); stickerLibrary.remove();
    }).on('click', '.stickerpp-user-ctl', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { ctlfunc() }
        else { sppUi.notice('common.notokenT') };
    }).on('click', '.stickerpp-user-undo-restore', function (e) {
        e.preventDefault();
        undoStickerRestore();
    }).on('click', '.stickerpp-user-ltc', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { ltcfunc() }
        else { sppUi.notice('common.notokenT') };
    }).on('click', '.stickerpp-user-log', function (e) {
        e.preventDefault();
        if (localStorage.logindata == null) { accountDialogs.login() }
        else { sppUi.notice('account.alreadySignedIn') };
    }).on('click', '.stickerpp-user-img', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { accountDialogs.checkLink() }
        else { sppUi.notice('account.linkSignIn') }
    }).on('click', '.stickerpp-user-reg', function (e) {
        e.preventDefault();
        if (localStorage.logindata == null) { accountDialogs.register() }
        else { sppUi.notice('account.switch'); }
    }).on('click', '.stickerpp-user-out', function (e) {
        e.preventDefault();
        accountDialogs.logout();
    }).on('click', '.stickerpp-user-loc', function (e) {
        e.preventDefault();
        preferencesWindow.open('packs');
    }).on('click', '.stickerpp-user-oln', function (e) {
        e.preventDefault();
        stickerShop.open();
    }).on('click', '.stickerpp-user-raw', function (e) {
        e.preventDefault(); stickerShop.submit();
    }).on('click', '.stickerpp-user-diagnostics', function (e) {
        e.preventDefault();
        sppDiagnostics.open();
    }).on('click', '.stickerpp-user-cfg', function (e) {
        e.preventDefault();
        preferencesWindow.open();
    }).on('click', '.realeditclick', function (e) {
        if (state.frame) {
            state.toggle.checked = false;
            sppUi.notice('editor.native');
            return;
        }
        if (setVisual(state, e.target.checked)) saveConfig({ realedit: state.visual });
    }).on('blur', '.StickerPPHtmlEditer', () => syncVisual(state));
}

function createContainer(textArea, qufen) {
    const $container = $(`<div class="stickerpp-container">
     ${toolbarMarkup(qufen)}
     <div class="StickerPPHtmlEditerP" id="Htmlediterpannel${qufen}" style="display:none" >
     <div class="StickerPPHtmlediterF" id="Htmlediter${qufen}">
         <button type="button" class="Heditm" data-edit="undo" data-spp-title="editor.undo">${toolbarIcon('undo')}</button>
         <button type="button" class="Heditm" data-edit="redo" data-spp-title="editor.redo">${toolbarIcon('redo')}</button>
         <button type="button" class="Heditms" data-edit="link" data-spp-title="editor.link">${toolbarIcon('link')}</button>
         <button type="button" class="Heditms" data-edit="image" data-spp-title="editor.image">${toolbarIcon('image')}</button>
         <button type="button" class="Heditms" data-edit="audio" data-spp-title="editor.audio">${toolbarIcon('music')}</button>
         <button type="button" class="Heditms" data-edit="video" data-spp-title="editor.video">${toolbarIcon('video')}</button>
         <button type="button" class="Heditm" data-edit="quote" data-spp-title="editor.quote">${toolbarIcon('quote')}</button>
         <button type="button" class="Heditm" data-edit="code" data-spp-title="editor.code" >${toolbarIcon('code')}</button>
         <button type="button" class="Heditm" data-edit="hide" data-spp-title="editor.hide">${toolbarIcon('lock')}</button>
         <button type="button" class="Heditm" data-edit="sell" data-spp-title="editor.sell">${toolbarIcon('coin')}</button>
         <button type="button" class="Heditm" data-edit="bold" data-spp-title="editor.bold"><b>B</b></button>
         <button type="button" class="Heditm" data-edit="italic" data-spp-title="editor.italic"><i><b>I</b></i></button>
         <button type="button" class="Heditm" data-edit="underline" data-spp-title="editor.underline"><u><b>U</b></u></button>
         <button type="button" class="Heditm" data-edit="strikeThrough" data-spp-title="editor.strike"><s><b>A</b></s></button>
         <button type="button" class="Heditm" data-edit="hr" data-spp-title="editor.hr" ><b>―</b></button>
         <label class="spp-color-tool" data-spp-title="editor.color"><b aria-hidden="true">A</b>
             <input class="Heditms" type="color" data-edit="foreColor" data-spp-title="editor.color"></label>
         <label class="spp-color-tool" data-spp-title="editor.highlight">${toolbarIcon('highlighter')}
             <input class="Heditms" type="color" value="#ffdf70" data-edit="backColor" data-spp-title="editor.highlight"></label>
         <button type="button" class="Heditm" data-edit="justifyLeft" data-spp-title="editor.left">${toolbarIcon('alignLeft')}</button>
         <button type="button" class="Heditm" data-edit="justifyCenter" data-spp-title="editor.center">${toolbarIcon('alignCenter')}</button>
         <button type="button" class="Heditm" data-edit="justifyRight" data-spp-title="editor.right">${toolbarIcon('alignRight')}</button>
         <button type="button" class="Heditm" data-edit="Subscript" data-spp-title="editor.sub">X<sub>2</sub></button>
         <button type="button" class="Heditm" data-edit="Superscript" data-spp-title="editor.sup">X<sup>2</sup></button>
         <span data-spp-title="editor.size">
         <button type="button" class="Heditm" data-edit="fontSize:1" data-spp-title="editor.sizeSmall">S</button>
         <button type="button" class="Heditm" data-edit="fontSize:3" data-spp-title="editor.sizeMedium">M</button>
         <button type="button" class="Heditm" data-edit="fontSize:5" data-spp-title="editor.sizeLarge">L</button>
         <button type="button" class="Heditm" data-edit="fontSize:7" data-spp-title="editor.sizeXL"><b>XL</b></button>
       </span>
         <button type="button" class="Heditm" data-edit="removeFormat" data-spp-title="editor.clear">${toolbarIcon('erase')}</button>
     </div>
     <div class="StickerPPHtmlEditer" id="Htmleditarea${qufen}" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="false" ></div>
     </div>
    </div>`).insertBefore(textArea);
    translateControls($container[0]);
    const state = {
        textArea, container: $container[0], picker: $container.find('.stickerpp-user-p')[0],
        singleLine: textArea.localName === 'input',
        frame: null, visual: false,
        editor: $container.find('.StickerPPHtmlEditer')[0],
        panel: $container.find('.StickerPPHtmlEditerP')[0],
        toggle: $container.find('.realeditclick')[0]
    };
    if (state.singleLine) {
        const modes = state.container.querySelector('.spp-modes');
        // 单行 input 会静默丢弃换行，避免给它启用多行编辑和自动转换。
        modes.hidden = true;
        modes.before(sppUi.label('span', 'spp-quick-label', 'toolbar.singleReply'));
    }
    bindComposer($container, state, pasteImage);
    bindToolbar(state);
    function pasteImage(event) {
        if (!canEdit(state)) return;
        const clipboard = event.clipboardData;
        if (!clipboard) return;
        const file = Array.from(clipboard.files || []).find(item => /^image\/(jpeg|png|gif|jpg|webp)$/i.test(item.type));
        if (!file) return;
        event.preventDefault();
        const name = Date.now() + '.' + file.type.split('/')[1];
        if (event.currentTarget === textArea) mascot.preview(file);
        upimgfunc(file, state, name);
    }
    textArea.addEventListener('paste', pasteImage);
    state.editor.addEventListener('paste', pasteImage);
    return state;
}
