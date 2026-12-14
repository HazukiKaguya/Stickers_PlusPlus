// 直接运行打包前的两份模块，使用 jsdom 的 DOM 解析器模拟预览、编辑及回写。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const { JSDOM } = require('jsdom');

const scripts = ['bb-render.js', 'bb-serialize.js'].map(filename =>
    new Script(readFileSync(join(__dirname, '..', 'src', filename), 'utf8'), { filename }));

function editor(t) {
    const dom = new JSDOM('<!doctype html><div contenteditable="true"></div>', {
        url: 'https://forum.example/', runScripts: 'outside-only'
    });
    t.after(() => dom.window.close());
    for (const script of scripts) script.runInContext(dom.getInternalVMContext());
    const { bb2html, html2bb, document } = dom.window;
    const root = document.querySelector('div');
    function roundTrip(source) {
        const html = bb2html(source);
        assert.equal(html2bb(html), source, 'HTML 片段回写');
        root.innerHTML = html;
        const before = root.innerHTML;
        assert.equal(html2bb(root), source, '浏览器解析 DOM 后回写');
        assert.equal(root.innerHTML, before, '回写不能改变当前选区所在的 DOM');
        return root;
    }
    return { window: dom.window, root, bb2html, html2bb, roundTrip };
}

test('嵌套引用和隐藏内容分别保留参数，可编辑内部文字而不丢失后缀', t => {
    const { roundTrip, html2bb } = editor(t);
    const source = '前[quote=甲]外[quote=乙][b]内[/b][/quote]尾[/quote]' +
        '[hide=300][sell=10]隐藏[/sell][/hide][collapse=标题]内容[/collapse][spoiler]剧透[/spoiler]后';
    const root = roundTrip(source);
    assert.equal(root.querySelector('fieldset fieldset legend').textContent, 'quote=乙');
    root.querySelector('b').textContent = '改过的文字';
    assert.equal(html2bb(root), source.replace('内[/b]', '改过的文字[/b]'));
    assert.equal(html2bb('<fieldset><legend>code:</legend>[b]字面量[/b]<br>下一行</fieldset>'),
        '[code][b]字面量[/b]\n下一行[/code]');
});

test('代码与预格式文本按字面量保留换行、HTML、实体和 BBCode', t => {
    const { roundTrip, html2bb } = editor(t);
    const literal = '\n  if (a < b && c > d) {\n\tprint("<b>&amp;[i]test[/i]</b>");\n}\n';
    const root = roundTrip('[code=js]' + literal + '[/code][pre]' + literal + '[/pre]');
    assert.equal(root.querySelector('pre > code.language-js').textContent, literal);
    assert.equal(root.querySelectorAll('pre b, pre i').length, 0);
    assert.equal(html2bb('<pre><code class="language-js"><span>let</span> a = 1;\n  a++;</code></pre>'),
        '[code=js]let a = 1;\n  a++;[/code]');
});

test('链接内的图片与行内样式可编辑，URL 参数、尺寸和简写链接不会被吞掉', t => {
    const { roundTrip, html2bb } = editor(t);
    const link = 'https://example.org/?a=1&b=2#part';
    const image = 'https://images.example/image.png?w=80&h=40';
    const source = '[url=' + link + '][img=80,40]' + image + '[/img][i]图[/i][/url]';
    const root = roundTrip(source);
    const img = root.querySelector('a > img');
    assert.equal(img.src, image);
    assert.equal(img.width, 80);
    assert.equal(img.height, 40);
    assert.equal(img.parentElement.getAttribute('href'), link);
    root.querySelector('i').textContent = '替换图注';
    assert.equal(html2bb(root), source.replace('图', '替换图注'));
    roundTrip('[email]a@example.org[/email][email=b@example.org]联系[/email]');
    roundTrip('[url]' + link + '[/url]').querySelector('a').textContent = '详情';
    assert.equal(html2bb(root), '[url=' + link + ']详情[/url]');
    assert.equal(html2bb('<a href="https://example.org/?q[]=a&amp;q[]=b">搜索</a>'),
        '[url=https://example.org/?q%5B%5D=a&q%5B%5D=b]搜索[/url]');
});

test('音视频在预览中不自动播放，回写不带预览说明', t => {
    const { window, roundTrip, html2bb } = editor(t);
    window.tr = () => '浏览器不支持该格式';
    const root = roundTrip('[audio]/music.mp3[/audio][video]https://example.org/movie.mp4[/video]');
    for (const tag of ['audio', 'video']) {
        assert.equal(root.querySelector(tag).preload, 'none');
        assert.equal(root.querySelector(tag).autoplay, false);
    }
    assert.equal(html2bb('<video><source src="/clip.mp4">备用文本</video>'), '[video]/clip.mp4[/video]');
});

test('附件和表情用原编号回写，缺少论坛 API 时保留原文', t => {
    const { window, roundTrip } = editor(t);
    const tags = '[attachment=17][upload=2][s:21]';
    assert.equal(roundTrip(tags).textContent, tags);
    window.attpath = (_, type) => type === 'upload' ? '<img src="blob:local-preview">' : '<img src="/attachment.jpg">';
    window.smilepath = () => '<img src="/emote.gif">';
    const root = roundTrip(tags);
    assert.equal(root.querySelector('img[type="upload_2"]').getAttribute('src'), 'blob:local-preview');
    assert.equal(root.querySelector('img[smile="21"]').getAttribute('src'), '/emote.gif');
});

test('列表保留项目写法、顺序、换行及内嵌子列表', t => {
    const { roundTrip, html2bb } = editor(t);
    const root = roundTrip('[list=A]\n[*]甲\n[*]乙[list][li]一[/li][li]二[/li][/list][/list]');
    assert.equal(root.querySelectorAll('ol > li').length, 2);
    assert.equal(root.querySelectorAll('ol > li > ul > li').length, 2);
    assert.equal(html2bb('<ul><li class="note">A</li><li>B<ol><li>C</li></ol></li></ul>'),
        '[list][*]A[*]B[list=1][*]C[/list][/list]');
    assert.equal(html2bb('<blockquote>引用</blockquote><pre>代码</pre>'), '[quote]引用[/quote]\n[code]代码[/code]');
});

test('表格的结构换行、表头、合并单元格及宽度在浏览器规范化后保留', t => {
    const { roundTrip, html2bb } = editor(t);
    const root = roundTrip('[table=80%]\n[tr][th]标题[/th][td=1,1]值[/td][/tr]\n' +
        '[tr][td=2,3,50%][table][tr][td]正文[/td][/tr][/table][/td][/tr]\n[/table]');
    const cell = root.querySelector('td[colspan="2"]');
    assert.equal(cell.rowSpan, 3);
    assert.equal(cell.getAttribute('width'), '50%');
    assert.equal(cell.querySelector('table td').textContent, '正文');
    assert.equal(html2bb('<table style="width:75%"><tbody><tr><td colspan="2" width="180">A</td></tr></tbody></table>'),
        '[table=75%][tr][td=2,1,180]A[/td][/tr][/table]');
});

test('原始颜色、字号、对齐、标题与嵌套格式不因切换编辑模式改变', t => {
    const { roundTrip } = editor(t);
    roundTrip('[align=center][h1]标题[/h1][/align]正文[hr][blockquote]引用[/blockquote]');
    roundTrip('[font=MS PGothic][size=3][color=#AbC][backcolor=#DEF]示例[/backcolor][/color][/size][/font]');
    roundTrip('[color=rgb(1, 2, 3)]正文[/color][backcolor=hsl(200, 90%, 10%)]底色[/backcolor]');
    roundTrip('[b]粗[i]斜[u]下划线[/u][/i][/b][sub]下标[/sub][sup]上标[/sup][strike]删除[/strike]');
});

test('粘贴的语义标签、CSS 字体与颜色输出成对 BBCode', t => {
    const { html2bb } = editor(t);
    assert.equal(html2bb('<strong class="x">粗体</strong><em lang="ja">斜体</em><del>删除</del>'),
        '[b]粗体[/b][i]斜体[/i][strike]删除[/strike]');
    assert.equal(html2bb('<p style="text-align:center"><span style="font:italic 700 18px Arial; color:rgb(1,2,3)">A</span></p>'),
        '[align=center][font=Arial][color=#010203][size=4][i][b]A[/b][/i][/size][/color][/font][/align]');
    assert.equal(html2bb('<span style="background-color:rgb(4,5,6);text-decoration:underline line-through">B</span>'),
        '[backcolor=#040506][strike][u]B[/u][/strike][/backcolor]');
});

test('浏览器段落、空白行和末尾光标占位与原稿显式换行分别处理', t => {
    const { root, roundTrip, html2bb } = editor(t);
    roundTrip('\n首行\n\n尾行\n\n');
    for (const [html, expected] of [
        ['<div>A</div><div><br></div><div>B</div>', 'A\n\nB'],
        ['<p>首段</p><p>次段</p>', '首段\n次段'],
        ['A<div><br></div>', 'A\n'],
        ['A<br><br>', 'A\n'],
        ['A<br><br>B', 'A\n\nB'],
        ['<br>', ''],
        ['<fieldset><legend>quote:</legend>A</fieldset><br data-spp-tail>', '[quote]A[/quote]']
    ]) {
        root.innerHTML = html;
        assert.equal(html2bb(root), expected, html);
    }
    assert.equal(html2bb('A<br><br>'), 'A\n\n');
});

test('不认识的标记、字面量实体及未闭合结构原样保留', t => {
    const { roundTrip } = editor(t);
    for (const source of [
        '[unknown=1]a[/unknown]', '[quote]文本[b]未结束', '[table]缺行[/table]',
        'A < B &amp; &gt; "实体" <strong>字面量</strong>', '[b]'.repeat(140) + '字' + '[/b]'.repeat(140)
    ]) assert.equal(roundTrip(source).textContent, source);
});

test('粘贴的网页结构不会保留样式表和脚本内容，非网页链接保留可见文字', t => {
    const { roundTrip, html2bb } = editor(t);
    const html = '<style>.note{color:red}</style><script>ignored</script><a href="file:///draft">草稿</a>' +
        '<img alt="图片" src="blob:local"><math><mi>x</mi><mo>=</mo><mn>3</mn></math>';
    assert.equal(html2bb(html), '草稿图片x=3');
    assert.equal(roundTrip('[url=file:///draft]只读[/url]').querySelector('a'), null);
});
