// 正文、预览和编辑器工具栏共用同一套链接规则。协议检查与 HTML 转义相互独立。
function isSafeBBUrl(value, link = false) {
    if (typeof value !== 'string' || /[\x00-\x1f\x7f<>"\\]/.test(value)) return false;
    const url = value.trim();
    if (link && /^mailto:[^@\s?]+@[^@\s?]+(?:\?[^\s]*)?$/i.test(url)) return true;
    if (!/^(?:https?:\/\/[^/?#\s]|\.\.?\/|[/?#])/i.test(url)) return false;
    try {
        const parsed = new URL(url, 'https://forum.example/');
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

// 只在遇到配对的结束标签后才生成 HTML，避免浏览器自动修补未闭合的 BBCode。
function bb2html(str, textArea) {
    const source = String(str ?? '');
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    const stack = [{ tag: '', parts: [] }];
    const token = /\[(?:s:(\d+)|(\/?)([a-z][a-z0-9]*|\*)(?:=([^\[\]\r\n]*))?)\]/gi;
    const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const current = () => stack[stack.length - 1];

    function append(html, tag = '') {
        const parent = current();
        // 表格的结构元素中不能插入任意 HTML，否则浏览器会将文字移到表格前面。
        if ((parent.tag === 'table' && tag !== 'tr') ||
            (parent.tag === 'tr' && tag !== 'td' && tag !== 'th')) {
            if (html.trim()) parent.invalid = true;
        }
        parent.parts.push(html);
    }

    function text(raw) {
        if (!raw) return;
        const parent = current().tag;
        if (parent === 'table' || parent === 'tr' || (parent === 'list' && !raw.trim())) {
            append(escape(raw));
        } else {
            let html = escape(raw).replace(/\r\n?|\n/g, '<br data-bb-tag="br">');
            if (bangumi && raw.includes('(bgm')) {
                html = html.replace(/\(bgm\d{2,3}\)/g, code => {
                    const src = bangumiSmileUrl(code);
                    return src ? '<img src="' + src + '" data-bgm-code="' + code + '" alt="' + code + '">' : code;
                });
            }
            append(html);
        }
    }

    function forumImage(tag, id) {
        // 上传预览可能使用本地 blob 或文件图标，只接受论坛辅助函数生成的图片地址。
        if (typeof document === 'undefined' || !document.createElement) return '';
        try {
            const preview = tag === 's' ? smilepath(id) : attpath(id, tag, textArea);
            if (!preview) return '';
            const template = document.createElement('template');
            template.innerHTML = preview;
            const src = template.content.querySelector('img')?.getAttribute('src');
            if (!src) return '';
            const local = (tag === 'upload' && /^blob:/i.test(src)) ||
                (typeof uploadfile === 'string' && src === uploadfile);
            const relative = !/^[a-z][a-z\d+.-]*:/i.test(src.trim());
            if (!local && !isSafeBBUrl(relative ? './' + src : src)) return '';
            const marker = tag === 's' ? 'smile="' + id + '"' : 'type="' + tag + '_' + id + '" width="240"';
            return '<img src="' + escape(src) + '" ' + marker + '>';
        } catch {
            // 不支持对应论坛接口时，保留原贴中的附件和表情编号。
            return '';
        }
    }

    function render(node, end) {
        const { tag, arg, parts, start } = node;
        const hasArg = arg !== undefined;
        const value = hasArg ? escape(arg) : '';
        const attrs = ' data-bb-tag="' + tag + '"' + (hasArg ? ' data-bb-arg="' + value + '"' : '');
        const body = parts.join('');
        const raw = () => source.slice(start, end);

        if (/^(b|i|u|strike|sub|sup)$/.test(tag)) return '<' + tag + '>' + body + '</' + tag + '>';
        if (bangumi && tag === 's') return '<s>' + body + '</s>';
        if (bangumi && tag === 'mask') return '<span' + attrs + '>' + body + '</span>';
        if (/^(blockquote|h[1-6]|tr|li)$/.test(tag)) return '<' + tag + attrs + '>' + body + '</' + tag + '>';
        if (/^(quote|sell|hide|collapse|spoiler)$/.test(tag)) {
            const legend = tag + (hasArg ? '=' + value : ':');
            return '<fieldset' + attrs + '><legend>' + legend + '</legend>' + body + '</fieldset>';
        }
        switch (tag) {
            case 'pre':
                return '<pre' + attrs + '><span>' + escape(raw()) + '</span></pre>';
            case 'code': {
                const language = arg && /^[\w#+.-]+$/.test(arg) ? ' class="language-' + value + '"' : '';
                return '<pre' + attrs + '><code' + language + '>' + escape(raw()) + '</code></pre>';
            }
            case 'url':
            case 'email': {
                let href = (arg ?? raw()).trim();
                if (tag === 'email' && !/^mailto:/i.test(href)) href = 'mailto:' + href;
                if (!isSafeBBUrl(href, true)) return '';
                const plain = hasArg ? '' : ' data-bb-plain="1"';
                return '<a href="' + escape(href) + '"' + attrs + plain + '>' + (hasArg ? body : escape(raw())) + '</a>';
            }
            case 'img': {
                const src = raw().trim();
                if (!isSafeBBUrl(src)) return '';
                const size = hasArg && /^(\d{1,5})(?:[,x](\d{1,5}))?$/i.exec(arg);
                if (hasArg && !size) return '';
                const width = size ? ' width="' + size[1] + '"' : '';
                const height = size && size[2] ? ' height="' + size[2] + '"' : '';
                return '<img src="' + escape(src) + '"' + attrs + width + height + '>';
            }
            case 'audio':
            case 'video': {
                const src = raw().trim();
                if (!isSafeBBUrl(src)) return '';
                const hint = typeof tr === 'function' ? tr(tag === 'audio' ? 'editor.audioFallback' : 'editor.videoFallback') : '';
                return '<' + tag + ' src="' + escape(src) + '"' + attrs + ' controls preload="none">' +
                    escape(hint) + '</' + tag + '>';
            }
            case 'size':
            case 'font':
            case 'color':
            case 'backcolor': {
                if (!arg || (tag === 'size' && !/^\d+$/.test(arg))) return '';
                if (bangumi && tag === 'size') {
                    if (!(Number(arg) >= 1 && Number(arg) <= 49)) return '';
                    return '<span style="font-size:' + value + 'px"' + attrs + '>' + body + '</span>';
                }
                if ((tag === 'color' || tag === 'backcolor') &&
                    !/^(?:#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,%+\s/-]+\))$/i.test(arg)) return '';
                const style = tag === 'backcolor' ? 'style="background-color:' + value + '"'
                    : (tag === 'font' ? 'face' : tag) + '="' + value + '"';
                return '<font ' + style + attrs + '>' + body + '</font>';
            }
            case 'align':
                if (!arg || !/^(left|center|right|justify)$/i.test(arg)) return '';
                return '<div align="' + value + '"' + attrs + '>' + body + '</div>';
            case 'list':
                if (!hasArg) return '<ul' + attrs + '>' + body + '</ul>';
                if (!/^[1aAiI]$/.test(arg)) return '';
                return '<ol type="' + value + '"' + attrs + '>' + body + '</ol>';
            case '*':
                return '<li data-bb-marker="*"' + attrs + '>' + body + '</li>';
            case 'table':
                if (hasArg && !/^\d{1,5}%?$/.test(arg)) return '';
                return '<table class="t" cellspacing="0"' + (hasArg ? ' width="' + value + '"' : '') + attrs + '>' + body + '</table>';
            case 'td':
            case 'th': {
                const spans = hasArg && /^(\d{1,3}),(\d{1,3})(?:,(\d{1,5}%?))?$/.exec(arg);
                if (hasArg && !spans) return '';
                const dimensions = spans ? ' colspan="' + spans[1] + '" rowspan="' + spans[2] + '"' +
                    (spans[3] ? ' width="' + spans[3] + '"' : '') : '';
                return '<' + tag + attrs + dimensions + '>' + body + '</' + tag + '>';
            }
            default:
                return '';
        }
    }

    function close(end, next) {
        const node = stack.pop();
        const html = !node.invalid && render(node, end);
        if (html) append(html, node.tag);
        else text(source.slice(node.open, next));
    }

    let cursor = 0, match;
    while ((match = token.exec(source))) {
        text(source.slice(cursor, match.index));
        cursor = token.lastIndex;
        const [raw, smile, closing, name, attribute] = match;
        if (smile) {
            const image = forumImage('s', smile);
            if (image) append(image);
            else text(raw);
            continue;
        }
        const tag = name.toLowerCase();
        const hasArg = attribute !== undefined;
        if (current().tag === '*' && ((closing && tag === 'list') || (!closing && (tag === '*' || tag === 'li')))) {
            close(match.index, match.index);
        }
        if (closing) {
            if (current().tag === tag && !hasArg) close(match.index, cursor);
            else text(raw);
            continue;
        }
        if (tag === 'hr' && !hasArg) {
            append('<hr data-bb-tag="hr">');
            continue;
        }
        if ((tag === 'upload' || tag === 'attachment') && /^\d+$/.test(attribute)) {
            const image = forumImage(tag, attribute);
            if (image) append(image);
            else text(raw);
            continue;
        }

        const parent = current().tag;
        const simple = !hasArg && (/^(b|i|u|strike|sub|sup|blockquote|h[1-6]|pre|li|\*|tr|audio|video)$/.test(tag) ||
            (bangumi && (tag === 's' || tag === 'mask')));
        const configurable = /^(quote|code|sell|hide|collapse|spoiler|url|email|img|size|font|color|backcolor|align|list|table|td|th)$/.test(tag);
        if ((!simple && !configurable) ||
            ((tag === 'li' || tag === '*') && parent !== 'list') ||
            (tag === 'tr' && parent !== 'table') || ((tag === 'th' || tag === 'td') && parent !== 'tr')) {
            text(raw);
            continue;
        }
        // 极深嵌套原样保留，避免生成会被浏览器截断的 DOM。
        if (stack.length >= 128) {
            text(source.slice(match.index));
            cursor = source.length;
            break;
        }
        const arg = attribute?.replace(/^(["'])(.*)\1$/, '$2');
        stack.push({ tag, arg, open: match.index, start: cursor, parts: [] });

        // 代码块、媒体地址和无参数链接的正文是原文，其中的方括号不触发嵌套解析。
        if (/^(code|pre|img|audio|video)$/.test(tag) || (!hasArg && (tag === 'url' || tag === 'email'))) {
            const end = new RegExp('\\[/' + tag + '\\]', 'ig');
            end.lastIndex = cursor;
            const found = end.exec(source);
            if (!found) break;
            close(found.index, end.lastIndex);
            cursor = token.lastIndex = end.lastIndex;
        }
    }
    if (stack.length > 1) {
        cursor = stack[1].open;
        stack.length = 1;
    }
    text(source.slice(cursor));
    return stack[0].parts.join('');
}
