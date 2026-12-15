// 兼容旧版插入的 ![](…/akarin (1).gif) 等带空格的表情地址。
// 标准图片、行内代码和围栏仍交给正常的 Markdown 解析流程。
const stickerLexer = new stickerMarkdown.Marked({ gfm: true, breaks: true }, {
    extensions: [{
        name: 'legacySticker', level: 'inline',
        start(source) { return source.indexOf('![]('); },
        tokenizer(source) {
            const m = /^!\[\]\((https?:\/\/[^\s()\[\]<>"]+ [^\r\n<>\[\]"]*?\.(?:png|jpe?g|webp|gif|bmp)(?:[?#][^\s()]+)?)\)/i.exec(source);
            if (m) return { type: 'image', raw: m[0], href: m[1], text: '' };
        }
    }]
});

// 只读取 Marked 的语法树，直接生成论坛标签，不把 Markdown 渲染的 HTML 写入页面。
function markdownToBBCode(markdown) {
    const source = String(markdown ?? '').replace(/\r\n?/g, '\n');
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    // 混排时保护原有的论坛代码、媒体和链接，防止把地址再次识别为自动链接。
    let prefix = '\ue000';
    while (source.includes(prefix)) prefix += '\ue000';
    const original = [];
    const masked = source.replace(/\[(code|pre|img|url|email|audio|video|attach|flash|media)(?:=[^\]\n]*)?\](?!\()[\s\S]*?\[\/\1\]|\[\*\](?!\()/gi,
        value => prefix + (original.push(value) - 1) + '\ue001');
    const restore = value => value.replace(new RegExp(prefix + '(\\d+)\ue001', 'g'), (_, index) => original[index]);
    const tokens = stickerLexer.lexer(masked);

    function code(text) {
        // BBCode 没有统一的闭合标签转义规则。禁止在代码中悄悄截断，提示用户检查原稿。
        if (/\[\/code\]/i.test(restore(text))) throw new Error(tr('convert.codeEnd'));
        return '[code]' + text + '[/code]';
    }

    function link(token) {
        const isImage = token.type === 'image';
        // GFM 自动链接可能一路读到 [/quote] 之后，不能把论坛的闭合标签编码进 URL。
        if (token.raw === token.text && (/\[\/?[a-z][\w]*(?:=[^\]]*)?\]/i.test(token.raw) || token.raw.includes(prefix))) {
            return token.raw;
        }
        const label = token.tokens ? inline(token.tokens) : token.text;
        let url = token.href.trim().replace(/&amp;/gi, '&').replace(/ /g, '%20');
        if (!url) return label || token.raw;
        if (!/^(?:[a-z][a-z\d+.-]*:|\.\.?\/|[/?#])/i.test(url)) url = './' + url;
        if (!isSafeBBUrl(url, !isImage)) return label || (isImage ? tr('toolbar.image') : tr('menu.link'));
        // 方括号不能原样出现在 BBCode 参数里，保留查询串和锚点。
        const target = url.replace(/\[/g, '%5B').replace(/\]/g, '%5D');
        if (isImage) return '[img]' + target + '[/img]';
        if (/^mailto:/i.test(target)) {
            const address = target.slice(7);
            return label === address ? '[email]' + address + '[/email]' : '[email=' + address + ']' + label + '[/email]';
        }
        return '[url=' + target + ']' + (label || target) + '[/url]';
    }

    function inline(items) {
        // 行内 HTML 与 Markdown 混排时先隔离普通文本，再交给同一套 DOM 转换器。
        // 标签中不直接插入动态 Markdown 字符串，图片和链接仍走协议校验。
        if (items.some(token => token.type === 'html')) {
            const html = items.map(token => token.type === 'html' ? token.raw :
                inline([token]).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join('');
            return html2bb(html);
        }
        return items.map(token => {
            switch (token.type) {
                case 'strong': return '[b]' + inline(token.tokens) + '[/b]';
                case 'em': return '[i]' + inline(token.tokens) + '[/i]';
                case 'del': return bangumi ? '[s]' + inline(token.tokens) + '[/s]' : '[strike]' + inline(token.tokens) + '[/strike]';
                case 'codespan': return code(token.text);
                case 'image':
                case 'link': return link(token);
                case 'br': return '\n';
                default: return token.text ?? token.raw;
            }
        }).join('');
    }

    function block(token) {
        switch (token.type) {
            case 'heading': {
                const level = 7 - token.depth;
                return '[size=' + (bangumi ? bangumiFontSize(level) : level) + '][b]' + inline(token.tokens) + '[/b][/size]';
            }
            case 'hr': return '[hr]';
            case 'space': return token.raw;
            case 'code': return code(token.text);
            case 'blockquote': return '[quote]' + blocks(token.tokens) + '[/quote]';
            case 'list': {
                const items = token.items.map(item => '[*]' + blocks(item.tokens)).join('');
                return (token.ordered ? '[list=1]' : '[list]') + items + '[/list]';
            }
            case 'checkbox': return token.checked ? '☑ ' : '☐ ';
            case 'table': {
                const row = (cells, heading) => '[tr]' + cells.map(cell => {
                    const text = inline(cell.tokens);
                    return '[td]' + (heading ? '[b]' + text + '[/b]' : text) + '[/td]';
                }).join('') + '[/tr]';
                return '[table]' + row(token.header, true) + token.rows.map(cells => row(cells, false)).join('') + '[/table]';
            }
            case 'text':
            case 'paragraph': return token.tokens ? inline(token.tokens) : token.text;
            case 'html': return html2bb(token.text.replace(/\n+$/, ''));
            case 'def': return '';
            default: return token.raw;
        }
    }

    function blocks(items) {
        return items.map(token => {
            const value = block(token);
            if (token.type === 'space' || token.type === 'def') return value;
            const tail = token.raw.match(/\n+$/)?.[0] || '';
            return value + tail;
        }).join('');
    }
    return restore(blocks(tokens));
}
