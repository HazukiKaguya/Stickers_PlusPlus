// 论坛的原始 textarea 始终是提交字段。Markdown 原稿只存在于没有 name 的辅助编辑区。
const editors = [];
let activeEditor;

function insertTextCode(target, code, markdown) {
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    const selection = target.value.slice(start, end);
    let offset = code.length;
    // 选中内容时插入成对模板应包住原文，不能用一对空标签替换选区。
    const pair = /^(\[([a-z]+)(?:=[^\]]*)?\])(\[\/\2\])$/i.exec(code);
    const delimiters = ['**', '****', '~~~~', '<u></u>', '``'];
    if (selection && pair) {
        code = pair[1] + selection + pair[3];
        offset = pair[1].endsWith('=]') ? pair[1].length - 1 : code.length;
    } else if (selection && markdown && (code === '[]()' || code === '![]()')) {
        code = code.replace('[]', () => '[' + selection + ']');
        offset = code.length - 1;
    } else if (selection && markdown && (code === '> ' || code === '# ' || code === '---')) {
        code = code === '---' ? selection + '\n\n---\n' : selection.split('\n').map(line => code + line).join('\n');
        offset = code.length;
    } else if (selection && markdown && delimiters.includes(code)) {
        offset = Math.floor(code.length / 2);
        code = code.slice(0, offset) + selection + code.slice(offset);
        offset = code.length;
    } else if (markdown) {
        if (code === '[]()' || code === '![]()') offset--;
        else if (delimiters.includes(code)) offset = Math.floor(code.length / 2);
    } else if (!code.includes('[img]') && code.includes(']')) offset = code.indexOf(']') + 1;
    const next = target.value.slice(0, start) + code + target.value.slice(end);
    if (target.localName === 'input') {
        if (/[\r\n]/.test(next)) { sppUi.notice('editor.singleLine'); return; }
        if (target.maxLength >= 0 && next.length > target.maxLength) { sppUi.notice('editor.replyLimit'); return; }
    }
    target.value = next;
    target.setSelectionRange?.(start + offset, start + offset);
    target.dispatchEvent(new Event('input', { bubbles: true }));
}

function showPreview(state, visible) {
    state.previewToggle.checked = visible;
    state.preview.hidden = !visible;
    if (visible) renderPreview(state);
}

function reflectMode(state) {
    const plain = state.container.querySelector('.spp-plain');
    plain.setAttribute('aria-pressed', String(!state.visual && !state.markdown));
}

function syncPreviewSource(state) {
    const value = state.singleLine && fastPostIsHint(state.textArea) ? '' : state.textArea.value;
    if (state.output.textContent !== value) state.output.textContent = value;
    if (state.copySource.disabled !== !value) state.copySource.disabled = !value;
    return value;
}

async function copyPreviewSource(state) {
    if (!canEdit(state)) return;
    syncVisual(state);
    if (!syncMarkdown(state)) return;
    const value = syncPreviewSource(state);
    if (!value) return;
    try {
        await navigator.clipboard.writeText(value);
        sppUi.success('library.copied');
    } catch {
        // 剪贴板权限对话框可能一直开着，不能误选用户随后写的新草稿。
        if (!state.mounted || state.preview.hidden || state.output.textContent !== value) return;
        document.getSelection()?.selectAllChildren(state.output);
        sppUi.notice('convert.manualCopy');
    }
}

function renderPreview(state) {
    clearTimeout(state.previewTimer);
    if (state.preview.hidden) return;
    const value = syncPreviewSource(state);
    const previous = state.previewValue;
    if (previous === value) return;
    // 文末续写普通文字时保留已有图片、链接和媒体节点。可能改变标签或换行时仍完整解析。
    if (previous && value.startsWith(previous)) {
        const suffix = value.slice(previous.length);
        if (!/[\[\]\r\n\0]/.test(suffix) && !(isBangumiSite() && suffix.includes(')'))) {
            const tail = state.rendered.lastChild;
            if (tail?.nodeType === 3) tail.appendData(suffix);
            else state.rendered.append(suffix);
            state.previewValue = value;
            return;
        }
    }
    state.rendered.innerHTML = bb2html(value, state.textArea);
    if (isBangumiSite()) {
        for (const mask of state.rendered.querySelectorAll('[data-bb-tag="mask"]')) mask.tabIndex = 0;
    }
    // 论坛附件和表情的实际地址可能变化，不能单凭原文复用上次的预览。
    state.previewValue = /\[(?:upload=|attachment=|s:)\d+\]/i.test(value) ? null : value;
    for (const link of state.rendered.querySelectorAll('a')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    }
}

function queuePreview(state) {
    if (state.preview.hidden) return;
    syncPreviewSource(state);
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => renderPreview(state), 120);
}

function writeOutput(state, value) {
    state.written = value;
    if (state.textArea.value !== value) {
        state.textArea.value = value;
        // 原始文本框的 input 监听器会同步源码并安排预览。
        state.textArea.dispatchEvent(new Event('input', { bubbles: true }));
        return;
    }
    queuePreview(state);
}

// 引用、附件、站点草稿恢复及 AJAX 发帖后的清空都可能直接改写原字段。
// 发现外部修改时交还原字段，保留一份仅供复制的旧稿，不用旧编辑器内容覆盖它。
function keepForumChange(state) {
    if (state.pendingReply) return false;
    if ((!state.visual && !state.markdown) || state.written === state.textArea.value) return false;
    const draft = state.markdown ? state.source.value : html2bb(state.editor);
    state.previous.querySelector('pre').textContent = draft;
    state.previous.open = false;
    state.previous.hidden = !draft;
    state.markdown = state.visual = state.failed = false;
    state.mdToggle.checked = state.toggle.checked = false;
    reflectMode(state);
    state.mdBox.hidden = state.warning.hidden = true;
    state.source?.setCustomValidity('');
    state.converted = state.savedRange = null;
    $(state.panel).hide();
    $(state.textArea).show();
    updateForumButtons();
    queuePreview(state);
    return true;
}

function syncVisual(state) {
    if (state.pendingReply || !state.visual || keepForumChange(state)) return;
    const html = state.editor.innerHTML;
    if (state.lastHtml === html) return;
    // 从预览直接返回，或撤销到打开时的内容时，保留原稿中的空格、大小写及论坛专有标签。
    const text = html === state.initialHtml ? state.initialSource : html2bb(state.editor);
    state.lastHtml = html;
    writeOutput(state, text);
}

function syncMarkdown(state) {
    if (state.pendingReply || !state.markdown || keepForumChange(state)) return true;
    const draft = state.source.value;
    if (state.converted?.source === draft && !state.failed && state.textArea.value === state.converted.output) return true;
    // 原生回复框生成的 BBCode 引用保留原样，避免把楼层中的星号等再次解析为 Markdown。
    const prefix = state.converted?.prefix && draft.startsWith(state.converted.prefix) ? state.converted.prefix : '';
    const content = draft.slice(prefix.length);
    let output;
    try {
        output = markdownToBBCode(content);
        if (content.trim() && !output.trim()) throw new Error(tr('convert.failed'));
        output = prefix + output;
    } catch (error) {
        const key = error.message === tr('convert.codeEnd') ? 'convert.codeEnd' : 'convert.failed';
        if (!state.failed || state.warning.dataset.sppText !== key) {
            const report = sppDiagnostics.record(key, 'editor', { exception: error });
            if (!state.copyError) {
                state.copyError = sppDiagnostics.copyButton(report, { inline: true });
                state.warning.after(state.copyError);
            } else sppDiagnostics.bind(state.copyError, report);
        }
        state.failed = true;
        state.warning.dataset.sppText = key;
        state.warning.textContent = tr(state.warning.dataset.sppText);
        state.warning.hidden = false;
        state.source.setCustomValidity(state.warning.textContent);
        writeOutput(state, '');
        return false;
    }
    state.failed = false;
    state.warning.hidden = true;
    state.source.setCustomValidity('');
    state.converted = { source: draft, output, prefix };
    writeOutput(state, output);
    return true;
}

// 在站点提交处理函数序列化表单前再同步一次，覆盖输入法和直接修改 DOM 的情形。
function syncSubmittedEditors(event) {
    for (const state of editors) {
        if (state.textArea.form !== event.target || !canEdit(state)) continue;
        syncVisual(state);
        if (!syncMarkdown(state)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            state.source.focus();
            return;
        }
    }
}

function setVisual(state, enabled) {
    if (state.singleLine && enabled) { state.toggle.checked = false; return false; }
    state.savedRange = null;
    if (enabled) {
        if (state.markdown && !setMarkdown(state, false)) {
            state.toggle.checked = false;
            return false;
        }
        state.initialSource = state.textArea.value;
        state.written = state.initialSource;
        state.editor.innerHTML = bb2html(state.initialSource, state.textArea);
        state.lastHtml = state.initialHtml = state.editor.innerHTML;
    } else {
        syncVisual(state);
    }
    state.visual = enabled;
    state.toggle.checked = enabled;
    reflectMode(state);
    $(state.panel).toggle(enabled);
    $(state.textArea).toggle(!enabled && !state.markdown);
    updateForumButtons();
    queuePreview(state);
    return true;
}

function setMarkdown(state, enabled, restore = false) {
    if (state.singleLine && enabled) { state.mdToggle.checked = false; return false; }
    if (enabled) {
        if (state.visual) setVisual(state, false);
        if (!state.source) {
            const source = document.createElement('textarea');
            source.className = 'stickerpp-md-source';
            source.rows = Math.max(state.textArea.rows, 8);
            source.setAttribute('aria-label', 'Markdown');
            state.source = source;
            state.mdBox.appendChild(source);
            source.addEventListener('focus', () => { activeEditor = state; });
            source.addEventListener('input', event => {
                // 外层论坛的 input 监听器只应收到已转换的原始提交字段。
                event.stopPropagation();
                syncMarkdown(state);
            });
            source.addEventListener('paste', state.pasteImage);
        }
        state.source.value = state.converted?.output === state.textArea.value ? state.converted.source : state.textArea.value;
        state.written = state.textArea.value;
    } else if (!restore && !syncMarkdown(state)) {
        state.mdToggle.checked = true;
        return false;
    }
    state.markdown = enabled;
    state.mdToggle.checked = enabled;
    reflectMode(state);
    state.mdBox.hidden = !enabled;
    $(state.textArea).toggle(!enabled);
    if (enabled) {
        syncMarkdown(state);
        showPreview(state, true);
        state.source.focus({ preventScroll: true });
    } else {
        if (restore) {
            state.source.setCustomValidity('');
            state.warning.hidden = true;
            state.failed = false;
            state.converted = null;
            writeOutput(state, state.source.value);
            showPreview(state, false);
        }
        state.textArea.focus({ preventScroll: true });
    }
    return true;
}

function bindComposer($container, state, pasteImage) {
    state.pasteImage = pasteImage;
    state.mdToggle = $container.find('.stickerpp-md-mode')[0];
    state.previewToggle = $container.find('.stickerpp-preview-toggle')[0];
    const area = state.textArea;
    const tools = document.createElement('div');
    state.tools = tools;
    tools.className = 'stickerpp-output';
    tools.innerHTML = '<details class="stickerpp-previous" hidden><summary data-spp-text="convert.external"></summary><pre style="white-space:pre-wrap"></pre></details>' +
        '<div class="stickerpp-md-box" hidden>' +
        '<div class="stickerpp-md-help"><span data-spp-text="convert.hint"></span> ' +
        '<button type="button" class="stickerpp-md-restore" data-spp-text="convert.restore"></button></div>' +
        '<div class="stickerpp-warning" role="alert" hidden></div></div>' +
        '<section class="stickerpp-preview" hidden><strong data-spp-text="convert.preview"></strong>' +
        '<div class="stickerpp-rendered"></div><div class="spp-source-head"><strong data-spp-text="convert.output"></strong></div>' +
        '<pre class="stickerpp-bb-source"></pre></section>';
    area.after(tools);
    translateControls(tools);
    state.mdBox = tools.querySelector('.stickerpp-md-box');
    state.warning = tools.querySelector('.stickerpp-warning');
    state.preview = tools.querySelector('.stickerpp-preview');
    state.rendered = tools.querySelector('.stickerpp-rendered');
    state.output = state.preview.querySelector('.stickerpp-bb-source');
    state.copySource = sppUi.button('convert.copy', () => copyPreviewSource(state), 'spp-copy-source', 'copy');
    state.preview.querySelector('.spp-source-head').append(state.copySource);
    state.previous = tools.querySelector('.stickerpp-previous');
    state.mdToggle.addEventListener('change', () => {
        const leaveVisual = state.visual && state.mdToggle.checked;
        if (setMarkdown(state, state.mdToggle.checked) && leaveVisual) saveConfig({ realedit: false });
    });
    tools.querySelector('.stickerpp-md-restore').addEventListener('click', () => setMarkdown(state, false, true));
    state.previewToggle.addEventListener('change', () => {
        syncVisual(state);
        syncMarkdown(state);
        showPreview(state, state.previewToggle.checked);
    });
    function activate() { if (state.mounted) activeEditor = state; }
    area.addEventListener('focus', activate);
    // 仍由原论坛字段执行 required / 长度 / 自定义校验。浏览器不能聚焦被隐藏的原字段。
    let dismissValidation;
    area.addEventListener('invalid', event => {
        if (event.defaultPrevented || (!state.visual && !state.markdown) || !isVisibleEditor(state)) return;
        event.preventDefault();
        focusComposer(state);
        if (!state.failed) {
            dismissValidation?.();
            dismissValidation = sppUi.failure(area.validity.valueMissing ? 'editor.required' : 'editor.invalidContent', { source: 'editor' });
        }
    });
    state.container.addEventListener('focusin', activate);
    state.container.addEventListener('pointerdown', activate);
    state.container.addEventListener('click', activate, true);
    area.addEventListener('input', () => {
        if (dismissValidation && area.validity.valid) {
            dismissValidation();
            dismissValidation = null;
        }
        if (state.mounted && !keepForumChange(state)) queuePreview(state);
    });
    area.addEventListener('change', () => { if (state.mounted) keepForumChange(state); });
    state.editor.addEventListener('input', () => syncVisual(state));
    bindRichToolbar($container, state);
}

function resetEditors(event) {
    queueMicrotask(() => {
        if (event.defaultPrevented) return;
        for (const state of editors) {
            if (state.textArea.form !== event.target || state.frame) continue;
            state.converted = null;
            if (state.markdown) {
                state.source.value = state.textArea.value;
                setMarkdown(state, false, true);
            }
            if (state.visual) setVisual(state, true);
            showPreview(state, false);
        }
    });
}

function insertInEditor(state, root, code, url) {
    const doc = root.ownerDocument;
    const smile = code && isBangumiSite() && bangumiSmileUrl(code);
    const node = code && !smile ? doc.createTextNode(code) : doc.createElement('img');
    if (smile) {
        node.src = smile;
        node.dataset.bgmCode = node.alt = code;
    } else if (!code) {
        node.src = url;
        node.alt = '';
        node.style.maxWidth = '400px';
    }
    const selection = doc.getSelection();
    let range = selection && selection.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !root.contains(range.commonAncestorContainer)) range = state.savedRange;
    if (range && root.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(node);
    } else {
        root.appendChild(node);
    }
    const caret = doc.createRange();
    caret.setStartAfter(node);
    caret.collapse(true);
    if (state.visual) state.savedRange = caret.cloneRange();
    // 图片上传期间用户可能已在另一个编辑框输入，不能抢走它的选区。
    if (selection && (!activeEditor || activeEditor === state)) {
        selection.removeAllRanges();
        selection.addRange(caret);
    }
    root.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
}

function insertSticker(state, url, code, bbcode, menuKey) {
    if (!canEdit(state)) return;
    const frameDoc = state.frame && state.frame.contentDocument;
    if (frameDoc && frameDoc.body) {
        insertInEditor(state, frameDoc.body, code, url);
    } else if (state.visual) {
        insertInEditor(state, state.editor, code, url);
        syncVisual(state);
    } else {
        const markdown = state.markdown || customize.markdown;
        const markdownUrl = url?.replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
        const image = markdown ? '![](' + markdownUrl + ')' : bbcode || '[img]' + url + '[/img]';
        const mdShortcut = menuKey === 'Markdown' || (menuKey !== 'Shortcut' && markdown);
        if (state.singleLine && fastPostIsHint(state.textArea)) {
            const hint = state.textArea.value;
            if (activeEditor === state) state.textArea.focus({ preventScroll: true });
            if (state.textArea.value === hint) state.textArea.value = '';
        }
        insertTextCode(state.markdown ? state.source : state.textArea, code || image, mdShortcut);
    }
}
