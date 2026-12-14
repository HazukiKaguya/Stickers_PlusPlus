// PHPWind 的楼层按钮和正文可能分属两个 form。由论坛生成标题或引用，
// 仅在能确定它写入了一段完整引用时合并现有草稿，不解析或执行 onclick 的参数。
const handledReplies = new WeakSet();

function replyEditor(control) {
    const candidates = editors.filter(item => item.textArea.name === 'atc_content' &&
        item.textArea.form && !item.frame && isVisibleEditor(item));
    const own = control.form || control.closest('form');
    const same = candidates.filter(item => item.textArea.form === own);
    if (same.length) return chooseEditor(same);
    const primary = candidates.filter(item => item.textArea.form.name === 'FORM');
    return chooseEditor(primary.length ? primary : candidates);
}

function replyPrefix(value, draft) {
    // 有的皮肤覆盖整框，有的已把原文接到引用后面。只保留一份草稿。
    const prefix = draft && value.endsWith(draft) ? value.slice(0, -draft.length) : value;
    const block = prefix.trim();
    if (!/^\[quote(?:=[^\]\r\n]*)?\][\s\S]*\[\/quote\]$/i.test(block)) return null;
    if (draft.trimStart().startsWith(block)) return '';
    return prefix.endsWith('\n') ? prefix : prefix + '\n';
}

function finishNativeReply(state, draft, selection) {
    const area = state.textArea;
    if (!canEdit(state)) return;
    if (area.value === draft) {
        // 手机版常常只修改标题。此时不能另造一个引用或切掉 Markdown 模式。
        if (state.markdown || state.visual) focusComposer(state);
        return;
    }
    const prefix = replyPrefix(area.value, draft);
    if (prefix === null) {
        // 原站有其他业务逻辑时保留它的结果，沿用已有的草稿恢复入口。
        keepForumChange(state);
        focusComposer(state);
        return;
    }
    const merged = prefix + draft;
    if (state.markdown && prefix) {
        const source = state.source;
        source.value = prefix + source.value;
        state.converted = { source: source.value, output: merged, prefix: prefix + (state.converted?.prefix || '') };
    } else if (state.visual && prefix) {
        // 在现有节点前插入经过 BBCode 解析和转义的引用，保留选区和用户已编辑的内容。
        state.editor.insertAdjacentHTML('afterbegin', bb2html(prefix, area));
        state.initialHtml = state.lastHtml = state.editor.innerHTML;
        state.initialSource = merged;
        if (!state.savedRange || !state.editor.contains(state.savedRange.commonAncestorContainer)) {
            const range = document.createRange();
            range.selectNodeContents(state.editor);
            range.collapse(false);
            state.savedRange = range;
        }
    }
    state.written = area.value = merged;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    focusComposer(state);
    if (selection && !state.visual) {
        const target = state.markdown ? state.source : area;
        target.setSelectionRange(prefix.length + selection[0], prefix.length + selection[1], selection[2]);
    }
}

function prepareNativeReply(event) {
    const control = event.target.closest?.('a[onclick],button[onclick]');
    if (!control || !/^\s*(?:return\s+)?(?:window\.)?postreply\s*\(/i.test(control.getAttribute('onclick'))) return false;
    const state = replyEditor(control);
    if (!state || state.pendingReply) return false;
    handledReplies.add(event);
    syncVisual(state);
    if (!syncMarkdown(state)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        focusComposer(state);
        return true;
    }
    const draft = state.textArea.value;
    const target = state.markdown ? state.source : state.textArea;
    const selection = state.visual ? null : [target.selectionStart, target.selectionEnd, target.selectionDirection];
    // 等待原站同步事件写完。原站可能停止冒泡，也可能在写入时触发 input。
    function finish() {
        if (state.pendingReply !== finish) return;
        state.pendingReply = null;
        clearTimeout(fallback);
        control.removeEventListener('click', finish);
        finishNativeReply(state, draft, selection);
    }
    state.pendingReply = finish;
    control.addEventListener('click', finish);
    const fallback = setTimeout(finish, 0);
    return true;
}
