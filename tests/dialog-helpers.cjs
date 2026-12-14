// 操作实际的插件窗口。不要用伪造的 prompt / confirm 跳过按钮或数据校验。
const assert = require('node:assert/strict');

function dialogs(window) {
    function root() { return window.document.getElementById('stickerpp-ui')?.shadowRoot; }
    function top() { return Array.from(root()?.querySelectorAll('dialog[open]') || []).at(-1); }
    function find(selector) { return root()?.querySelector(selector); }
    function click(selector) {
        const element = top()?.querySelector(selector);
        assert.ok(element, '找不到弹窗控件 ' + selector);
        assert.ok(!element.disabled, selector + ' 不可用');
        element.click();
    }
    function action(kind, button) {
        assert.equal(top()?.dataset.kind, kind);
        click('[data-action="' + button + '"]');
    }
    function input(element, value) {
        element.value = value;
        element.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }));
    }
    return { root, top, find, input, click,
        accept: kind => action(kind, 'accept'),
        cancel: kind => action(kind, 'cancel'),
        close: () => click('.stickerpp-close-shop')
    };
}
module.exports = { dialogs };
