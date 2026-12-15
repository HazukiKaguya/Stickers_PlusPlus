// 编辑器直接传容器节点，外部 HTML 片段在惰性模板中解析，不修改原稿 DOM。
function html2bb(input) {
    let root = input;
    if (typeof input === 'string') {
        const template = document.createElement('template');
        template.innerHTML = input;
        root = template.content;
    }
    if (!root) return '';
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    const editing = root.nodeType === 1 && root.getAttribute('contenteditable') === 'true';
    const omitted = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'head', 'title']);
    const blocks = new Set(['p', 'div', 'main', 'address', 'article', 'aside', 'header', 'footer', 'section',
        'figure', 'figcaption', 'blockquote', 'center', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'table', 'hr']);
    const inline = { strong: 'b', b: 'b', em: 'i', i: 'i', ins: 'u', u: 'u', del: 'strike', s: 'strike',
        strike: 'strike', sup: 'sup', sub: 'sub' };

    function wrap(tag, value, arg) {
        if (bangumi && tag === 'strike') tag = 's';
        return '[' + tag + (arg ? '=' + arg : '') + ']' + value + '[/' + tag + ']';
    }

    function argument(value) {
        return value && !/[\[\]\r\n]/.test(value) ? value : '';
    }

    function color(value) {
        if (!value || /^(transparent|inherit|initial|currentcolor|unset)$/i.test(value)) return '';
        const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(value);
        if (rgb) {
            if (rgb[4] != null && !Number(rgb[4])) return '';
            return '#' + rgb.slice(1, 4).map(n => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('');
        }
        return /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(value) ? value : '';
    }

    function fontSize(value) {
        if (!value) return '';
        const index = ['xx-small', 'x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'xxx-large'].indexOf(value);
        if (index >= 0) return String(Math.max(1, index));
        const match = /^([\d.]+)(pt|px)$/i.exec(value);
        if (!match) return '';
        const px = Number(match[1]) * (match[2] === 'pt' ? 4 / 3 : 1);
        return String(1 + [11.5, 14.5, 17, 21, 28, 40].filter(limit => px >= limit).length);
    }

    function formatted(el, value) {
        const tag = el.localName;
        if (Object.hasOwn(inline, tag) && !el.hasAttributes()) return wrap(inline[tag], value);
        const css = el.style;
        const attr = name => el.getAttribute(name) || '';
        const original = attr('data-bb-arg');
        const face = argument(css.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '') || attr('face'));
        let size = fontSize(css.fontSize) || (/^\d+$/.test(attr('size')) ? attr('size') : '');
        if (bangumi && size) {
            const px = /^([\d.]+)px$/i.exec(css.fontSize);
            size = px ? Math.max(1, Math.min(49, Math.round(+px[1]))) : bangumiFontSize(size);
        }
        const ink = attr('data-bb-tag') === 'color' && !css.color && attr('color') === original ?
            argument(original) : color(css.color || attr('color'));
        let background = color(css.backgroundColor || attr('bgcolor'));
        // CSSOM 会把 #abc 规范化为 rgb(170, 187, 204)，保留原本的写法。
        if (attr('data-bb-tag') === 'backcolor' && argument(original)) {
            const probe = el.ownerDocument.createElement('span');
            probe.style.color = original;
            if (probe.style.color && probe.style.color === css.backgroundColor) background = original;
        }
        const align = (tag === 'center' ? 'center' : css.textAlign || attr('align')).toLowerCase();
        const decoration = css.textDecorationLine || css.textDecoration || '';
        const formats = new Set();
        if (Object.hasOwn(inline, tag)) formats.add(inline[tag]);
        if (css.fontWeight === 'bold' || Number(css.fontWeight) >= 600) formats.add('b');
        if (/^(italic|oblique)/.test(css.fontStyle)) formats.add('i');
        if (/\bunderline\b/.test(decoration)) formats.add('u');
        if (/\bline-through\b/.test(decoration)) formats.add('strike');
        if (css.verticalAlign === 'super') formats.add('sup');
        if (css.verticalAlign === 'sub') formats.add('sub');
        for (const format of formats) value = wrap(format, value);
        if (size) value = wrap('size', value, size);
        if (ink) value = wrap('color', value, ink);
        if (face) value = wrap('font', value, face);
        if (background) value = wrap('backcolor', value, background);
        if (/^(left|center|right|justify)$/.test(align)) value = wrap('align', value, align);
        return value;
    }

    function image(el) {
        const smile = el.getAttribute('smile');
        if (smile && /^\d+$/.test(smile)) return '[s:' + smile + ']';
        const attachment = /^(attachment|upload)_(\d+)$/i.exec(el.getAttribute('type'));
        if (attachment) return '[' + attachment[1].toLowerCase() + '=' + attachment[2] + ']';
        const src = el.getAttribute('src');
        // 仅还原本站预览生成的表情，换图或粘贴的伪造标记按普通图片处理。
        const code = el.dataset.bgmCode;
        if (bangumi && code && src && src === bangumiSmileUrl(code)) return code;
        if (!src || !isSafeBBUrl(src)) return el.getAttribute('alt') || '';
        const size = el.getAttribute('data-bb-arg');
        return wrap('img', src, size && /^\d+(?:[x,]\d+)?$/i.test(size) ? size : '');
    }

    function link(el, value) {
        const href = el.getAttribute('href');
        if (!href || !isSafeBBUrl(href, true)) return value;
        const mail = /^mailto:/i.test(href) && el.dataset.bbTag !== 'url';
        const target = mail && !/^mailto:/i.test(el.dataset.bbArg || '') ? href.slice(7) : href;
        const tag = mail ? 'email' : 'url';
        if ((!value && !el.dataset.bbArg) || (el.dataset.bbPlain && value === target)) return wrap(tag, target);
        // 查询参数中的数组下标不能提前结束 [url=...]。
        return wrap(tag, value, target.replace(/\[/g, '%5B').replace(/\]/g, '%5D'));
    }

    function fieldset(el) {
        const legend = Array.from(el.children).find(child => child.localName === 'legend');
        const info = legend && /^(quote|code|sell|hide|collapse|spoiler)(?::|=(.*))?$/i.exec(legend.textContent.trim());
        if (!info) return children(el);
        const tag = info[1].toLowerCase();
        return wrap(tag, children(el, tag === 'code', legend), argument(info[2]));
    }

    function width(el) {
        const value = el.style.width || el.getAttribute('width') || '';
        return /^\d+(%|px)?$/.test(value) ? value.replace(/px$/, '') : '';
    }

    function serialize(el) {
        // 粘贴的公式或矢量图可能包含 MathML/SVG 节点，保留其中的文字。
        if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml') return children(el);
        const tag = el.localName, original = el.dataset.bbTag;
        if (tag === 'img') return image(el);
        if (tag === 'hr') return '[hr]';
        if (tag === 'fieldset') return fieldset(el);
        if (tag === 'pre' || tag === 'code') {
            const code = tag === 'pre' ? el.querySelector('code') : el;
            const kind = original === 'pre' ? 'pre' : 'code';
            const language = code && Array.from(code.classList).find(name => name.startsWith('language-'));
            const arg = argument(el.dataset.bbArg || (language && language.slice(9)));
            return wrap(kind, children(el, true), arg);
        }
        if (tag === 'audio' || tag === 'video') {
            const src = el.getAttribute('src') || el.querySelector('source[src]')?.getAttribute('src');
            if (src && isSafeBBUrl(src)) return wrap(tag, src);
        }
        let value = children(el);
        if (bangumi && tag === 'span' && original === 'mask') return wrap('mask', value);
        if (tag === 'a') return link(el, el.hasAttribute('style') ? formatted(el, value) : value);
        if (tag === 'table') return wrap('table', value, width(el));
        if (tag === 'tr') return wrap('tr', value);
        if (tag === 'td' || tag === 'th') {
            const w = width(el), c = el.colSpan || 1, r = el.rowSpan || 1;
            const arg = c > 1 || r > 1 || w || el.dataset.bbArg ? [c, r, ...(w ? [w] : [])].join(',') : '';
            return wrap(original === 'th' ? 'th' : 'td', formatted(el, value), arg);
        }
        if (tag === 'ol' || tag === 'ul') {
            const type = el.getAttribute('type');
            return wrap('list', value, tag === 'ol' ? (/^[1aAiI]$/.test(type) ? type : '1') : '');
        }
        if (tag === 'li') {
            value = formatted(el, value);
            return original === 'li' ? wrap('li', value) : '[*]' + value;
        }
        if (tag === 'blockquote') value = wrap(original === 'blockquote' ? 'blockquote' : 'quote', value);
        if (/^h[1-6]$/.test(tag)) {
            const level = 7 - Number(tag[1]);
            value = original === tag ? wrap(tag, value) : wrap('size', wrap('b', value), bangumi ? bangumiFontSize(level) : level);
        }
        return el.hasAttribute('style') || el.hasAttribute('align') || tag === 'font' || tag === 'center' ||
            Object.hasOwn(inline, tag) ? formatted(el, value) : value;
    }

    // 原稿中的换行由 br 表示，已标记的 BBCode 块之间不凭空插入空行。
    // 对浏览器新建的段落和粘贴的块级结构按实际行边界补换行。
    function children(parent, literal = false, skip = null) {
        const parts = [];
        let previousBlock = false, previousBreak = false;
        for (let node = parent.firstChild; node; node = node.nextSibling) {
            if (node === skip) continue;
            let block = false, value;
            if (node.nodeType === 3) {
                value = node.data.replace(/\r\n?/g, '\n');
                if (!literal) value = value.replace(/\u00a0/g, ' ');
            } else if (node.nodeType === 1 && !omitted.has(node.localName)) {
                const tag = node.localName;
                if (tag === 'br') {
                    // Chrome 在空段落和末尾的软换行后放入一个额外的光标占位。
                    const placeholder = !node.dataset.bbTag && !node.nextSibling &&
                        ((editing && node.previousSibling?.localName === 'br') ||
                        (!node.previousSibling && !literal && (editing || parent.localName === 'div' || parent.localName === 'p')));
                    if (placeholder || node.hasAttribute('data-spp-tail')) continue;
                    value = '\n';
                } else {
                    block = blocks.has(tag) && !node.dataset.bbTag && !(parent.localName === 'li' && (tag === 'ol' || tag === 'ul'));
                    value = literal ? children(node, true) : serialize(node);
                }
            } else continue;
            if (!value && !block) continue;
            if (parts.length && (block || previousBlock) && !previousBreak && !value.startsWith('\n')) parts.push('\n');
            parts.push(value);
            previousBlock = block;
            previousBreak = value.endsWith('\n');
        }
        return parts.join('');
    }
    return children(root);
}
