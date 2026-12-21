// 只把论坛原始字段作为编辑器标识。弹窗复用同一节点时可以复用草稿和事件绑定。
const fieldStates = new WeakMap();
const ownedControls = new WeakSet();
const hiddenForumButtons = new WeakSet();
const frameSelector = 'iframe#e_iframe, iframe[name="iframe"]';
const pluginFields = '.stickerpp-container, .stickerpp-output, .stickerpp-md-source, #StickerPP-shop-dialog';
const editorSelector = 'textarea, input#fastpostmessage';
const fastPostHints = new WeakMap();
let nextEditorId = 0;

// Discuz! 触屏版的单行框用 value 模拟占位。游客聚焦时只弹出登录提示，
// 有回复权限时才显示提交行。保留原控件、注册的事件和原表单的序列化方式。
function openFastPost(area) {
    if (area.id !== 'fastpostmessage' || area.name !== 'message' || area.type !== 'text' ||
        area.form?.id !== 'fastpostform') return false;
    const line = area.form.querySelector('#fastpostsubmitline');
    const submit = area.form.querySelector('#fastpostsubmit');
    const hint = area.getAttribute('color') === 'gray' || area.classList.contains('grey');
    if (hint && area.defaultValue && !fastPostHints.has(area)) fastPostHints.set(area, area.defaultValue);
    if (!submit || submit.disabled || submit.hidden) return false;
    if (!line) return !hint && getComputedStyle(submit).display !== 'none';
    return !line.hidden && line.getAttribute('aria-hidden') !== 'true' && getComputedStyle(line).display !== 'none';
}

function fastPostIsHint(area) {
    return (area.getAttribute('color') === 'gray' || area.classList.contains('grey')) &&
        area.value === (fastPostHints.get(area) || area.defaultValue);
}

function writableField(area) {
    if (!area.isConnected || area.matches(':disabled, [readonly]') || area.closest('[inert], ' + pluginFields)) return false;
    if (isBangumiSite()) return isBangumiEditor(area);
    return area.localName === 'textarea' || (area.localName === 'input' && openFastPost(area));
}

function canEdit(state) {
    return state.mounted && writableField(state.textArea);
}

function hiddenField(area, state) {
    if (area.closest('[hidden], [aria-hidden="true"]')) return true;
    // 切换 Markdown 或富文本时，插件会主动隐藏原始提交字段。
    if (state?.visual || state?.markdown) return false;
    const css = window.getComputedStyle(area);
    return css.display === 'none' || css.visibility === 'hidden';
}

function isVisibleEditor(state) {
    if (!canEdit(state)) return false;
    const target = state.frame || (state.visual ? state.editor : state.markdown ? state.source : state.textArea);
    if (!target.isConnected || target.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    if (target.checkVisibility) return target.checkVisibility({ visibilityProperty: true });
    for (let el = target; el; el = el.parentElement) {
        const css = window.getComputedStyle(el);
        if (css.display === 'none' || css.visibility === 'hidden') return false;
    }
    return true;
}

function chooseEditor(candidates) {
    if (candidates.length === 1) return candidates[0];
    return candidates.includes(activeEditor) ? activeEditor : null;
}

function focusComposer(state) {
    const target = state.markdown ? state.source : state.visual ? state.editor : state.textArea;
    target.focus();
    if (state.visual && state.savedRange && target.contains(state.savedRange.commonAncestorContainer)) {
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(state.savedRange.cloneRange());
    }
    // 某些浏览器不会滚动已经聚焦的编辑器，例如从上方楼层快速返回回复框时。
    const bounds = target.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
        target.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    }
}

function updateForumButtons() {
    for (const button of document.querySelectorAll('[id="editor-button"]')) {
        const form = button.closest('form');
        const hide = editors.some(item => item.visual && (!form || item.textArea.form === form));
        if (hide && !button.hidden) {
            hiddenForumButtons.add(button);
            button.hidden = true;
        } else if (!hide && hiddenForumButtons.delete(button)) button.hidden = false;
    }
}

function nativeFrame(area) {
    if (area.localName !== 'textarea') return null;
    const scope = area.form || document;
    const frame = Array.from(scope.querySelectorAll(frameSelector)).find(el => el.closest('form') === area.form);
    if (!frame?.contentDocument) return null;
    const fields = Array.from(scope.querySelectorAll('textarea')).filter(el => el.form === area.form && writableField(el));
    const target = fields.find(el => el.id === 'e_textarea') || fields.find(el => el.name === 'message') ||
        (fields.length === 1 ? fields[0] : null);
    return area === target ? frame : null;
}

function bindFrame(state, frame) {
    if (frame === state.frame) return;
    state.unbindFrame?.();
    state.frame = frame;
    $(state.container).find('.stickerpp-convert-controls').toggle(!frame);
    if (!frame) return;
    let doc;
    function activate() { activeEditor = state; }
    function transfer(event) {
        if (doc?.body?.contains(event.target) && !event.target.closest?.('input, textarea, [contenteditable=false]')) {
            transferImage(event, state);
        }
    }
    function detach() {
        doc?.removeEventListener('focusin', activate);
        for (const type of ['paste','dragover','drop']) doc?.removeEventListener(type, transfer, true);
    }
    function listen() {
        detach();
        doc = frame.contentDocument;
        doc?.addEventListener('focusin', activate);
        for (const type of ['paste','dragover','drop']) doc?.addEventListener(type, transfer, true);
    }
    frame.addEventListener('focus', activate);
    frame.addEventListener('load', listen);
    listen();
    state.unbindFrame = () => {
        detach();
        frame.removeEventListener('focus', activate);
        frame.removeEventListener('load', listen);
        state.unbindFrame = null;
    };
}

// KF 的额外上传入口仅在同一表单有唯一编辑器和唯一锚点时显示。
function updateUploadButtons() {
    if (!isKF && !isKfMobile) return;
    const selector = isKfMobile ? '[id="smileDropdownBtn"]' : '[name="Submit"]:not([value="全站搜索"])';
    for (const state of editors) {
        const form = state.textArea.form;
        const single = !editors.some(other => other !== state && other.textArea.form === form);
        const anchors = single ? Array.from((form || document).querySelectorAll(selector))
            .filter(el => el.closest('form') === form) : [];
        // 绯月手机皮肤的快捷回复有独立的宽按钮，旁边再放上传会让长译文换行。
        // 旧版的表情下拉菜单仍可使用它自己的上传入口。
        const native = anchors.length === 1 ? anchors[0] : null;
        const anchor = native && !native.closest('.k_fp_submit,.k_fp_btn') && (!isMobile || isKfMobile) ? native : null;
        $(state.container).find('.stickerpp-user-t').toggle(!anchor);
        if (!anchor) {
            state.extra?.remove();
            continue;
        }
        if (!state.extra) {
            const button = state.extra = document.createElement('button');
            button.type = 'button';
            button.className = 'stickerpp-upload-extra ' + (isKfMobile ? 'upload-image-btn' : 'stickerpp-user-pt');
            button.dataset.sppTitle = button.dataset.sppValue = 'toolbar.upload';
            button.append(sppUi.icon('image'), sppUi.label('span', 'spp-upload-caption', 'toolbar.upload'));
            ownedControls.add(state.extra);
            state.extra.addEventListener('click', () => { activeEditor = state; state.picker.click(); });
        }
        sppAppearance.paint(state.extra);
        translateControls(state.extra);
        if (anchor.nextElementSibling !== state.extra) anchor.after(state.extra);
    }
}

function unmountEditor(state) {
    state.mounted = false;
    state.form = null;
    editors.splice(editors.indexOf(state), 1);
    if (activeEditor === state) activeEditor = null;
    if (richHistory?.source === state.textArea) richHistory = {};
    clearTimeout(state.previewTimer);
    bindFrame(state, null);
    state.toolbar.unmount();
    $(state.container).find('.stickerpp-smile-panel').remove();
    state.container.remove();
    state.tools.remove();
    state.extra?.remove();
    if (state.markdown || state.visual) state.textArea.style.display = state.originalDisplay;
}

function watchEditorFields(start) {
    let started = false;
    // 在论坛处理粘贴之前接管图片，纯文本、插件弹窗及无关输入框仍走原生流程。
    function transfer(event) {
        const target = event.target;
        if (!target?.nodeType) return;
        const state = editors.find(s => target === s.textArea || (s.markdown && target === s.source) ||
            (s.visual && s.editor.contains(target)));
        if (state) transferImage(event, state);
    }
    for (const type of ['paste','dragover','drop']) window.addEventListener(type,transfer,true);
    function reconcile(fields) {
        let changed = false;
        const hadEditors = editors.length > 0;
        // 新出现的正文提交字段可能取代原先唯一的备注框，不能把一个 iframe 绑定两次。
        for (const state of editors) if (state.frame) fields.add(state.textArea);
        for (const area of fields) {
            let state = fieldStates.get(area);
            const mounting = !state?.mounted;
            const writable = writableField(area);
            const frame = writable && nativeFrame(area);
            if (!writable || (!frame && hiddenField(area, state))) {
                if (state?.mounted) { unmountEditor(state); changed = true; }
                continue;
            }
            if (!started) {
                started = true;
                start();
            }
            if (!state) {
                state = createContainer(area, nextEditorId++);
                fieldStates.set(area, state);
                ownedControls.add(state.container);
                ownedControls.add(state.tools);
                state.originalDisplay = area.style.display;
                editors.push(state);
                state.mounted = true;
                bindFrame(state, frame);
                if (customize.realedit && !frame && !isMQ && !state.singleLine) setVisual(state, true);
                changed = true;
            } else {
                if (!state.mounted) {
                    state.mounted = true;
                    editors.push(state);
                    translateControls(state.container);
                    translateControls(state.tools);
                    $(state.container).find('.stickerpp-links').html(getSubMenuHtml());
                    keepForumChange(state);
                    if (state.visual || state.markdown) $(area).hide();
                    changed = true;
                }
                if (!state.markdown && !state.visual) bindFrame(state, frame);
                if (state.container !== area.previousElementSibling) { area.before(state.container); changed = true; }
                if (state.tools !== area.nextElementSibling) { area.after(state.tools); changed = true; }
            }
            if (mounting) {
                sppAppearance.paint(state.container);
                sppAppearance.paint(state.tools);
                state.toolbar.mount();
                if (state.singleLine && document.activeElement === area) area.scrollIntoView?.({ block: 'nearest' });
            }
            if (state.form !== area.form) { state.form = area.form; changed = true; }
            if (document.activeElement === area || (frame && document.activeElement === frame)) activeEditor = state;
        }
        if (!changed) return;
        updateAccountStatus();
        updateUploadButtons();
        updateForumButtons();
        if (isBangumiSite() && hadEditors !== !!editors.length) mascot.update();
        else mascot.observeEditors();
        if (!editors.length) stickerImages.schedule(true);
        else if (!hadEditors) stickerImages.schedule();
    }

    reconcile(new Set(document.querySelectorAll(editorSelector)));
    // 祖先样式改变也可能使原先隐藏的输入框可用，聚焦时补查该字段。
    document.addEventListener('focusin', event => {
        const area = event.target;
        if (area.matches?.(editorSelector) && !fieldStates.get(area)?.mounted && !area.closest(pluginFields)) {
            reconcile(new Set([area]));
        }
    });
    if (typeof MutationObserver !== 'function') return;
    // 仅检查本批发生变化的字段和子树。不扫描帖子正文中的每一次输入或贴纸加载。
    const observer = new MutationObserver(records => {
        if (typeof document === 'undefined' || !document.body) return;
        const fields = new Set();
        const controls = '.stickerpp-container, .stickerpp-output, .stickerpp-upload-extra';
        function collect(node, parent) {
            if (node.nodeType !== 1 || ownedControls.has(node)) return;
            if (node.matches(editorSelector) || fieldStates.has(node)) {
                if (fieldStates.has(node) || !node.closest(pluginFields)) fields.add(node);
                return;
            }
            if (node.id === 'fastpostsubmitline' || node.id === 'fastpostsubmit') {
                const input = (node.closest('form') || parent.closest('form'))?.querySelector('input#fastpostmessage');
                if (input) fields.add(input);
                return;
            }
            if (node.matches(frameSelector)) {
                const scope = parent.closest('form') || document;
                for (const area of scope.querySelectorAll('textarea')) {
                    if (!area.closest(pluginFields)) fields.add(area);
                }
                return;
            }
            // 有些论坛直接复制已挂载的表单。克隆出的工具栏没有绑定，必须去掉重复 ID。
            if (node.matches(controls)) {
                if (!node.isConnected) return;
                const area = node.nextElementSibling;
                if (area?.localName === 'textarea' && node.querySelector('.stickerpp-md-mode:checked, .realeditclick:checked')) {
                    area.style.display = '';
                }
                node.remove();
                return;
            }
            if (!node.childElementCount || node.matches(pluginFields)) return;
            for (const child of node.querySelectorAll(editorSelector + ', ' + controls + ', ' + frameSelector)) {
                collect(child, child.parentElement || parent);
            }
        }
        for (const record of records) {
            const el = record.target;
            if (record.type === 'attributes') {
                if (el.localName === 'textarea' || el.id === 'fastpostmessage' ||
                    el.id === 'fastpostsubmitline' || el.id === 'fastpostsubmit' ||
                    (el.localName === 'fieldset' && record.attributeName === 'disabled') ||
                    ['hidden', 'aria-hidden', 'inert'].includes(record.attributeName)) collect(el, el);
                continue;
            }
            if (el.closest(pluginFields)) continue;
            for (const node of record.removedNodes) collect(node, el);
            for (const node of record.addedNodes) collect(node, el);
        }
        if (fields.size) reconcile(fields);
    });
    observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ['disabled', 'readonly', 'hidden', 'inert', 'aria-hidden', 'class', 'style', 'form']
    });
}
