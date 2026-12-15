// Bangumi 使用自己的 BBCode 编辑表单。仅接受三个主站域名，避免匹配 CDN 等子域。
// 这里的函数在初始化菜单时就会调用，不能依赖后面才初始化的变量。
function isBangumiSite(hostname = typeof window === 'undefined' ? '' : window.location.hostname) {
    return /^(?:bangumi\.tv|bgm\.tv|chii\.in)\.?$/i.test(hostname);
}

function isBangumiEditor(area, pathname = area.ownerDocument.location.pathname) {
    if (area.localName !== 'textarea' || area.name !== 'content' || !area.form) return false;
    const form = area.form;
    let action;
    try { action = new URL(form.action); } catch { return false; }
    if (action.origin !== area.ownerDocument.location.origin) return false;
    // 原站在条目页动态创建单集吐槽框。时间线、条目收藏短评等字段不使用这一表单。
    if (form.name === 'EpTsukkomiFrom') {
        return /^\/subject\/ep\/\d+\/new_reply\/?$/.test(action.pathname);
    }
    // 主楼、楼中楼、编辑回复和新建/编辑讨论。不要仅凭 name=content 接管站内其它表单。
    if (/^(?:ReplyForm|ReplysForm|ModifyReplyForm|newTopicForm|editTopicForm)$/.test(form.id)) return true;
    if (form.id || !/^(?:content|content_\d+)$/.test(area.id)) return false;
    // 简洁页和部分皮肤省略了表单 id，只在明确的讨论与日志路由上接受正文。
    return /^\/(?:(?:group|subject)\/(?:topic\/\d+|[^/]+\/(?:new_topic|topic\/new))|(?:rakuen|m)\/topic\/(?:group|subject|ep|person|crt|blog)\/\d+|(?:blog|ep|person|character)\/\d+|index\/\d+\/comments)(?:\/|$)/.test(pathname);
}

// 只在个人贴纸入口对脚本为排序附加的末尾片段做一次还原。保留地址自身的参数和片段。
function bangumiStickerUrl(url) {
    return url.replace(/#num=\d+$/, '');
}

// https://bgm.tv/help/bbcode 使用 [s] 和 [mask]。不提供其它论坛的售卖、权限等专用标签。
function bangumiShortcuts() {
    return [
        ['[b][/b]', tr('menu.bold')], ['[i][/i]', tr('menu.italic')], ['[u][/u]', tr('menu.underline')],
        ['[s][/s]', tr('menu.strike')], ['[mask][/mask]', tr('menu.blackout')],
        ['[color=][/color]', tr('menu.textColor')], ['[url=][/url]', tr('menu.insertLink')],
        ['[img][/img]', tr('menu.insertImage')], ['[quote][/quote]', tr('menu.quote')],
        ['[code][/code]', tr('menu.insertCode')]
    ];
}

// 粉色电视系列的站内表情码从 24 开始，而图片文件从 01 开始。
function bangumiSmileUrl(code) {
    const match = /^\(bgm([1-9]\d{1,2})\)$/.exec(code);
    if (!match || +match[1] < 24 || +match[1] > 125) return '';
    return '/img/smiles/tv/' + String(+match[1] - 23).padStart(2, '0') + '.gif';
}

function bangumiSmileMenu() {
    const ref = Array.from({length: 102}, (_, i) => '(bgm' + (24 + i) + ')');
    return { datatype: 'imageLink', title: 'Bangumi', desc: 'Bangumi', addr: ref.map(bangumiSmileUrl), ref };
}

// 站点 [size] 使用像素值，不能直接发送浏览器 font 标签的 1–7 档字号。
function bangumiFontSize(level) {
    return [10, 13, 16, 18, 24, 32, 48][level - 1];
}
