'use strict';
// npm run build && node scripts/build-toolbar-demo.cjs <输出目录>
// 离线预览使用完整发布脚本。仅在生成 HTML 时接入示例数据和本地图片。
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { resolve, join } = require('node:path');
const {drawSamplePost} = require('./fixtures/image-editor.cjs');
const output = process.argv[2];
if (!output) throw Error('请指定预览输出目录');
const read = name => readFileSync(resolve(__dirname, '..', name), 'utf8').replace(/\r\n/g, '\n');
const release = read('Stickerspp.user.js');
const version = release.match(/^\/\/ @version\s+(\S+)/m)[1];
let script = release.slice(release.indexOf("'use strict';"));
function patch(from, to) {
    if (script.split(from).length !== 2) throw Error('请检查预览代码位置 ' + from);
    script = script.replace(from, () => to);
}
patch('const stickerBuild = ' + JSON.stringify({ version }), 'const stickerBuild = ' + JSON.stringify({ version, preview: true }));
// 仅预览文件提供模拟域名切换。实际脚本的域名由浏览器提供。
patch('const site = appearanceHost();', "let site = 'forum.example';");
patch('const host = () => appearanceHost();', "const host = () => document.getElementById('demo-site').value || 'forum.example';");
patch('return { site, presets, selected, paint, refresh, watch, save, ink };',
    'return { get site(){return site;}, demoSite(next){site=next;refresh();}, presets, selected, paint, refresh, watch, save, ink };');
patch("accountData.active ? 'theme.shared' : 'theme.guest'", "'theme.shared'");
patch('img.src = data || url;', 'img.src = demoImage(url);');
patch('img.src = url;', 'img.src = demoImage(url);');
patch('next.src = src;', 'next.src = demoImage(src);');
patch('image.src = url;', 'image.src = demoImage(url);');
// 图片显示示例画面，富文本序列化仍使用贴纸原来的地址。
patch('node.src = url;', 'node.dataset.originalUrl = url; node.src = demoImage(url);');
patch("node.setAttribute('src', url);", "if (kind === 'image') { node.dataset.originalUrl = url; node.src = demoImage(url); } else node.setAttribute('src', url);");
patch("const src = el.getAttribute('src');", "const src = el.dataset.originalUrl || el.getAttribute('src');");
patch("return '<img src=\"' + escape(src) + '\"' + attrs",
    "return '<img src=\"' + escape(demoImage(src)) + '\" data-original-url=\"' + escape(src) + '\"' + attrs");

function storage() {
    return {
        getItem(k) { return this[k] ?? null; },
        setItem(k, v) { this[k] = String(v); },
        removeItem(k) { delete this[k]; }
    };
}
function setupDemo() {
    const localStorage = storage(), sessionStorage = storage();
    localStorage.StickerConf = JSON.stringify({ language: 'zh-CN', olimglists: [25], imgapi:'https://offline.example/',
        siteThemes: { 'club.example': { mode: 'dark', accent: '#008174' } } });
    localStorage.onlineraws = JSON.stringify([{ ...sample.pack(25), title: 'KF娘' }]);
    localStorage.userimgst = JSON.stringify(Array.from({ length: 16 }, (_, i) => 'https://images.example/' + (i + 1) + '.png'));
    localStorage.imgmovePc = localStorage.imgmoveMb = JSON.stringify([.02, .82]);
    const store = new Map();
    const GM_getValue = (key, fallback) => store.get(key) ?? fallback;
    const GM_setValue = (key, value) => store.set(key, value);
    const GM_deleteValue = key => store.delete(key);
    const GM_listValues = () => [...store.keys()];
    for (let i = 0; i < 12; i++) store.set('StickersPP:images:v1:data:' + (Date.now() + 600000) +
        ':17000:https://sticker.inari.site/cached/' + i + '.png', '');
    const fetch = async () => new Response(null, { status: 404 });
    window.requestIdleCallback = () => 0;
    const editedImages = new Map();
    function demoImage(url) {
        if (editedImages.has(url)) return editedImages.get(url);
        const parts = /(?:images\.example\/(\d+)\/)?(\d+)\.[a-z]+/i.exec(url);
        const index = Number(parts?.[1] || parts?.[2]) || 1;
        const svg = sample.graphic(1 + (index - 1) % 20, Number(parts?.[2]) || 0);
        return 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg width="96" height="96" '));
    }
    let demoFailure = false;
    window.jQuery.ajax = ({ url, data }) => {
        const request = window.jQuery.Deferred();
        const fail = demoFailure;
        demoFailure = false;
        const timer = setTimeout(() => {
            const params = new URL(url, location.href).searchParams;
            const method = params.get('s')?.split('.').pop();
            if (fail) request.reject({ status: 429 }, 'error');
            else if (url === 'https://offline.example/upload' && data?.get('file')) {
                const file = data.get('file');
                const src = 'https://images.example/' + file.name;
                editedImages.set(src, URL.createObjectURL(file));
                request.resolve({status:true,data:{links:{url:src}}},'success',{status:200});
            } else if (['GetList', 'GetListR'].includes(method)) {
                request.resolve(sample.catalog(Number(params.get('page')) || 1), 'success', { status: 200 });
            } else if (method === 'Get') {
                const group = sample.pack(Number(params.get('id')));
                request.resolve({ ret: 200, data: { content: JSON.stringify(group) } }, 'success', { status: 200 });
            } else request.reject({ status: 0 }, 'error');
        }, 120);
        return request.promise({ abort() { clearTimeout(timer); request.reject({ status: 0 }, 'abort'); } });
    };
}
function bindDemo() {
    const byId = name => document.getElementById('demo-' + name);
    const word = (...values) => values[localeTags.indexOf(uiLanguage)];
    const language = byId('language'), second = byId('second'), other = byId('other'), siteSelect = byId('site');
    byId('version').textContent = 'v' + stickerBuild.version;
    function renderDemo() {
        document.documentElement.lang = language.value = uiLanguage;
        language.setAttribute('aria-label', tr('settings.language'));
        byId('title').textContent = word('编辑器交互预览', '編輯器互動預覽', 'エディターのプレビュー', 'Try the editor');
        document.title = 'Stickers PlusPlus · ' + byId('title').textContent;
        byId('note').textContent = word(
            '切换模拟站点，看看同一账号下的两套外观。调整主题色或深浅模式后，切回原站即可对比。离线示例不登录、不上传、不发帖，刷新后还原。',
            '切換模擬網站，試試同一帳號的兩套外觀。調整主題色或深淺模式後可切回原站比較。離線範例不登入、不上傳、不發文，重新整理後還原。',
            'サンプルサイトを切り替えて、同じアカウントでサイトごとの色や表示モードをお試しください。オフラインで動作し、再読み込みで初期状態に戻ります。ログイン、アップロード、投稿は行いません。',
            'Switch sample sites to compare two themes for the same account. Change the color or mode, then switch back. This offline demo resets on reload. Sign-in, uploads and posting are disabled.'
        );
        byId('site-label').textContent = word('模拟站点','模擬網站','サンプルサイト','Sample site');
        byId('appearance').textContent = word('调整外观','調整外觀','外観を変更','Edit theme');
        byId('photo').textContent = word('试用图片编辑','試用圖片編輯','画像編集を試す','Try image editing');
        updateSwatch();
        other.textContent = second.hidden
            ? word('再开一个回复框', '再開一個回覆框', '返信欄を追加', 'Add a reply box')
            : word('收起第二个回复框', '收合第二個回覆框', '2 つ目の返信欄を隠す', 'Hide second reply');
        other.setAttribute('aria-expanded', String(!second.hidden));
        byId('error').textContent = word('模拟商店报错', '模擬商店錯誤', 'ショップのエラーを再現', 'Simulate shop error');
        for (const output of document.querySelectorAll('.demo-output')) {
            output.textContent = word('查看提交内容', '檢視送出內容', '送信内容を確認', 'Inspect post text');
        }
        for (const [i, area] of Array.from(document.querySelectorAll('.demo-reply>textarea')).entries()) {
            area.placeholder = word('输入回复', '輸入回覆', '返信を書く', 'Write a reply') + ' ' + (i + 1);
            area.setAttribute('aria-label', area.placeholder);
        }
    }
    function updateSwatch() {
        const { accent, mode } = sppAppearance.selected();
        byId('swatch').style.backgroundColor = accent;
        byId('color').textContent = tr('theme.' + mode) + ' · ' + accent;
    }
    siteSelect.value = sppAppearance.site;
    siteSelect.onchange = () => {
        sppAppearance.demoSite(siteSelect.value);
        siteControls.sync();
        preferencesWindow.sync();
        updateSwatch();
    };
    byId('appearance').onclick = () => preferencesWindow.open('appearance');
    byId('photo').onclick = () => {
        const state = editors[0];
        drawSamplePost().toBlob(blob=>{
            if (blob && canEdit(state)) {
                focusComposer(state);
                openImageEditor(state, new File([blob],'sample.png',{type:'image/png'}));
            }
        });
    };
    document.addEventListener('change', updateSwatch);
    document.addEventListener('click', () => queueMicrotask(updateSwatch));
    document.addEventListener('focusout', () => queueMicrotask(updateSwatch));
    other.onclick = () => { second.hidden = !second.hidden; renderDemo(); };
    language.onchange = () => saveConfig({ language: language.value });
    new MutationObserver(renderDemo).observe(document.querySelector('.stickerpp-container'), { attributes: true, attributeFilter: ['lang'] });
    byId('error').onclick = () => { demoFailure = true; stickerShop.open(); };
    document.addEventListener('click', event => {
        const items = event.composedPath();
        if (items.some(el => el.localName === 'a')) event.preventDefault();
        if (items.some(el => el.matches?.('.stickerpp-user-log,.stickerpp-user-reg,.stickerpp-user-raw,.stickerpp-user-t,input[type=file]'))) {
            event.preventDefault();
            event.stopImmediatePropagation();
            sppUi.notice(word('离线预览不登录、上传或投稿。', '離線預覽不登入、上傳或投稿。',
                'プレビューではログイン、アップロード、投稿ができません。', 'Sign-in, uploads and submissions are disabled in this demo.'));
        }
    }, true);
    document.addEventListener('submit', event => {
        event.preventDefault();
        if (!event.target.matches('.demo-reply')) return;
        const result = event.target.querySelector('.demo-source');
        result.textContent = new FormData(event.target).get('message') || '—';
        result.hidden = false;
    });
    renderDemo();
    const area = document.querySelector('textarea[name=message]');
    area.setSelectionRange(area.value.length, area.value.length);
    document.querySelector('a[data-key="Userimg"]').click();
}
const inner = callback => callback.toString().slice(callback.toString().indexOf('{') + 1, -1);
const fixture = read('scripts/fixtures/shop.cjs').split('module.exports')[0];
const code = [
    '(function () { "use strict";',
    'const sample = (() => {', fixture, 'return { graphic, catalog, pack }; })();',
    storage.toString(), drawSamplePost.toString(), inner(setupDemo), script, inner(bindDemo),
    '}).call(window);'
].join('\n');
const tag = source => '<script>\n' + source.replace(/<\/script/gi, '<\\/script') + '\n</script>';
const html = read('scripts/fixtures/toolbar-preview.html') +
    tag(read(require.resolve('jquery/dist/jquery.min.js'))) + tag(code) + '</body></html>';
mkdirSync(output, { recursive: true });
const target = join(output, 'StickersPlusPlus-' + version + '-preview.html');
writeFileSync(target, html);
console.log(target);
