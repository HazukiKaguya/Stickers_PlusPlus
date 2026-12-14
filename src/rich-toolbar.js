// 浏览器的原生撤销栈由同一文档共享。工具栏只撤销当前编辑器连续产生的改动，
// 其他输入框开始编辑后，不再从本工具栏操作它们的历史。
let richHistory;

function bindRichToolbar($container, state) {
    const editor = state.editor;
    const doc = editor.ownerDocument;
    const bar = $container.find('.StickerPPHtmlediterF')[0];
    if (!richHistory) {
        richHistory = {};
        doc.addEventListener('input', event => {
            // syncVisual 也会在隐藏的源文本框派发 input，它没有产生另一条撤销记录。
            if (event.target.id === 'stickerpp-ui' || (!event.isTrusted && event.target === richHistory.source)) return;
            if (event.target !== richHistory.owner) richHistory.owner = null;
            else if (event.inputType === 'historyUndo') richHistory.redo++;
            else if (event.inputType === 'historyRedo') richHistory.redo--;
            else richHistory.redo = 0;
        }, true);
    }
    function startEdit() {
        if (richHistory.owner !== editor) {
            richHistory = { owner: editor, source: state.textArea, initial: editor.innerHTML, redo: 0 };
        }
    }
    state.toggle?.addEventListener('change', () => {
        if (richHistory.owner === editor) richHistory.owner = null;
    });
    // 回车、输入法上屏及键盘撤销交给浏览器，避免再插入一次换行。
    editor.addEventListener('beforeinput', event => {
        if (state.visual && !/^history/.test(event.inputType)) startEdit();
    });

    function remember() {
        const selection = doc.getSelection();
        const range = selection?.rangeCount && selection.getRangeAt(0);
        if (state.visual && range && editor.contains(range.commonAncestorContainer)) {
            state.savedRange = range.cloneRange();
        }
    }
    function restore() {
        const selection = doc.getSelection();
        if (!selection) return null;
        let range = state.savedRange;
        if (!range || !editor.contains(range.commonAncestorContainer)) {
            range = doc.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
        }
        editor.focus({ preventScroll: true });
        if (doc.activeElement !== editor) return null;
        selection.removeAllRanges();
        selection.addRange(range);
        return range;
    }
    editor.addEventListener('blur', remember);
    bar.addEventListener('mousedown', event => {
        if (!state.visual) return;
        remember();
        if (event.target.closest('button')) event.preventDefault();
    });

    function command(name, value) {
        if (name === 'undo' || name === 'redo') {
            if (richHistory.owner !== editor) return false;
            if (name === 'undo' ? editor.innerHTML === richHistory.initial : !richHistory.redo) return false;
        } else startEdit();
        return doc.execCommand?.(name, false, value);
    }

    function insert(node, block = false) {
        const range = restore();
        if (!range) return;
        // Chromium 会把可编辑块的首尾合并到相邻段落，插入完成后再开放编辑。
        if (block) node.setAttribute('contenteditable', 'false');
        node.setAttribute('data-spp-inserting', '');
        const native = command('insertHTML', node.outerHTML);
        let inserted = editor.querySelector('[data-spp-inserting]');
        if (!inserted && !native) {
            range.deleteContents();
            range.insertNode(node);
            inserted = node;
        }
        if (!inserted) return;
        inserted.removeAttribute('data-spp-inserting');
        inserted.removeAttribute('contenteditable');
        if (block && !inserted.nextSibling) {
            const tail = doc.createElement('br');
            tail.setAttribute('data-spp-tail', '');
            inserted.after(tail);
        }
        const caret = doc.createRange();
        caret.setStartAfter(inserted);
        caret.collapse(true);
        state.savedRange = caret;
        restore();
        if (!native) editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function insertBlock(tag, text) {
        const code = tag === 'code';
        const block = doc.createElement(code ? 'pre' : 'fieldset');
        block.dataset.bbTag = tag;
        const labels = { quote: 'editor.quoteText', code: 'editor.codeText', hide: 'editor.hideText', sell: 'editor.sellText' };
        const content = text || tr(labels[tag]);
        if (code) {
            block.appendChild(doc.createElement('code')).textContent = content;
        } else {
            const arg = tag === 'sell' ? '10' : tag === 'hide' ? '300' : '';
            if (arg) block.dataset.bbArg = arg;
            block.appendChild(doc.createElement('legend')).textContent = tag + (arg ? '=' + arg : ':');
            content.split(/\r\n?|\n/).forEach((line, i) => {
                if (i) block.appendChild(doc.createElement('br'));
                block.append(line);
            });
        }
        insert(block, true);
    }

    function selectedText(range) {
        if (range.collapsed) return '';
        // 直接读取文本节点保留连续空格。跨段落时使用浏览器的可见行边界。
        if (range.commonAncestorContainer.nodeType === 3) return range.toString();
        const fragment = range.cloneContents();
        if (fragment.querySelector('p, div, li, pre, blockquote, fieldset')) return doc.getSelection().toString();
        for (const br of fragment.querySelectorAll('br')) br.replaceWith('\n');
        return fragment.textContent;
    }

    function insertResource(kind, text) {
        // 对话框获得焦点会触发富文本失焦。先写回论坛可能直接修改过的 DOM，再记录草稿。
        syncVisual(state);
        if (!state.visual) return;
        const link = kind === 'link';
        const useSelection = link && text.length > 0;
        const [title, urlLabel] = {
            link: ['editor.link', 'editor.linkUrl'], image: ['editor.image', 'editor.imageUrl'],
            audio: ['editor.audio', 'editor.audioUrl'], video: ['editor.video', 'editor.videoUrl']
        }[kind];
        const view = sppUi.panel({ title, kind: 'resource', symbol: link ? 'link' : 'image' });
        const address = view.field(useSelection ? 'editor.selectedUrl' : urlLabel, {
            type: 'url', placeholder: 'https://'
        });
        const caption = link && !useSelection && view.field('editor.linkText');
        const draft = state.textArea.value;
        view.cancel();
        view.accept('ui.insert', () => {
            const url = address.value.trim() || (useSelection && text.trim());
            if (!url || !isSafeBBUrl(url, link) || /[\[\]]/.test(url)) {
                view.error('editor.invalidUrl', address);
                return;
            }
            if (!canEdit(state) || !state.visual || state.textArea.value !== draft || editor.innerHTML !== state.lastHtml) {
                view.error('ui.changed');
                return;
            }
            view.close();
            if (link) {
                const a = doc.createElement('a');
                a.setAttribute('href', url);
                a.textContent = useSelection ? text : caption.value || url;
                insert(a);
            } else insertMedia(kind, url);
            remember();
            syncVisual(state);
        });
        view.open(address);
    }

    function insertMedia(kind, url) {
        const node = doc.createElement(kind === 'image' ? 'img' : kind);
        if (kind === 'audio' || kind === 'video') {
            if (kind === 'audio') {
                const song = /^https?:\/\/music\.163\.com\/(?:#\/)?song\?id=(\d+)/i.exec(url);
                const xiami = /^https?:\/\/www\.xiami\.com\/song\/(\w+)/i.exec(url);
                if (song) url = 'https://music.miaola.work/163/' + song[1] + '.mp3';
                else if (xiami) url = 'https://music.miaola.work/xiami/' + xiami[1] + '.mp3';
            } else {
                const youtube = /^https?:\/\/(?:(?:www\.)?youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/i.exec(url);
                if (youtube) url = 'https://video.miaola.work/youtube/' + youtube[1];
            }
            node.controls = true;
            node.preload = 'none';
            node.textContent = tr(kind === 'audio' ? 'editor.audioFallback' : 'editor.videoFallback');
        }
        node.setAttribute('src', url);
        insert(node);
    }

    function apply(control) {
        if (!state.visual) return;
        remember();
        const range = restore();
        if (!range) return;
        const [action, value] = control.dataset.edit.split(':');
        if (/^(quote|code|sell|hide)$/.test(action)) {
            insertBlock(action, selectedText(range));
        } else if (/^(link|image|audio|video)$/.test(action)) {
            insertResource(action, action === 'link' ? selectedText(range) : '');
            return;
        } else if (action === 'hr') {
            const rule = doc.createElement('hr');
            rule.dataset.bbTag = 'hr';
            insert(rule);
        } else {
            command(action, control.type === 'color' ? control.value : value);
        }
        remember();
        syncVisual(state);
    }
    bar.addEventListener('click', event => {
        const button = event.target.closest('button[data-edit]');
        if (!button) return;
        event.preventDefault();
        apply(button);
    });
    bar.addEventListener('change', event => {
        if (event.target.matches('input[type="color"][data-edit]')) apply(event.target);
    });
}
