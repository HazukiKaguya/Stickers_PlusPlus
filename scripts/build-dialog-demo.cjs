// node scripts/build-dialog-demo.cjs <输出目录>
// 复用实际商店、贴纸管理、样式与语言包。仅替换数据源，示例页面不读账号、不联网。
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { resolve, join } = require('node:path');
const path = process.argv[2];
if (!path) throw new Error('请指定预览输出目录');
const read = name => readFileSync(resolve(__dirname, '..', name), 'utf8').replace(/\r\n/g, '\n');
const script = read('Stickerspp.user.js');
function include(name) {
    const start = script.indexOf('\nfunction ' + name + '(');
    const end = script.indexOf('\n}', start);
    if (start < 0 || end < start) throw Error('Missing function ' + name);
    return script.slice(start,end + 2);
}
const translations = script.match(/^const localeTags = [\s\S]*?^\/\/ END GENERATED LOCALES/m)[0];
const version = script.match(/^\/\/ @version\s+(\S+)/m)[1];

const template = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stickers PlusPlus · 弹窗预览</title>
<style>
:root{color-scheme:light dark;--paper:#fff;--base:#f2f3fb;--ink:#232341;--sub:#646482;--accent:#6143cd}
@media(prefers-color-scheme:dark){:root{--paper:#262637;--base:#181a28;--ink:#f6f5ff;--sub:#bdbdd8;--accent:#c5b4ff}}
*{box-sizing:border-box}body{margin:auto;width:min(840px,92%);font:15px/1.65 system-ui,sans-serif;background:var(--base);color:var(--ink)}
header,nav,section{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{margin:6vh 0 26px}strong{flex:1;font-size:19px;color:var(--accent)}
button,select{font:inherit;cursor:pointer;border:none;border-radius:10px;padding:9px 14px;color:var(--ink);background:var(--paper)}
button:hover{box-shadow:0 0 0 2px var(--accent)}
select,nav button{background:var(--base)}select{border:1px solid var(--sub);font-size:14px}
main{background:var(--paper);padding:clamp(16px,4vw,36px);border-radius:24px}
h1{margin:0;font-size:24px}p{margin:8px 0 20px;color:var(--sub)}
section{margin-top:24px;border-block:1px solid var(--base);padding-block:20px}
#shop{color:white;background:#6745d7;font-weight:600}#shop:hover{background:#5032b8}
#packs{margin-left:auto;color:var(--sub)}h2{font-size:17px;margin:20px 0 12px}
#items{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:10px}#items img{width:100%;background:var(--base);border-radius:14px;padding:8px}
</style></head>
<body><header><strong>Stickers PlusPlus · ${version}</strong>
<select aria-label="界面语言"><option value="zh-CN">简体中文</option><option value="zh-TW">繁體中文</option><option value="ja">日本語</option><option value="en">English</option></select></header>
<main><h1 id="title"></h1><p id="note"></p>
<section><button id="shop" data-spp-text="shop.title"></button><button id="submit" data-spp-text="packs.submit"></button><button id="error-demo"></button><span id="packs"></span></section>
<h2 data-spp-text="toolbar.custom"></h2><nav>
<button id="add" data-spp-text="toolbar.add"></button><button id="edit" data-spp-text="toolbar.edit"></button>
<button id="delete" data-spp-text="toolbar.delete"></button><button id="export" data-spp-text="toolbar.export"></button>
<button id="logs" data-spp-text="diagnostics.title"></button>
</nav><br><div id="items"></div></main><br>`;

const fixture = read('scripts/fixtures/shop.cjs').split('module.exports')[0];
const data = `
const localStorage = {};
let uiLanguage = 'zh-CN', onlineGroups = [2,7,14,23].map(pack), simulateFailure = false;
const customize = { onlineraw:'https://shop.example/?s=App.Sticker.', notauthed:false,
    get olimglists() { return onlineGroups.map(group => group.id); }
};
let saved = JSON.stringify(Array.from({length:16},(_,i)=>pack(i+1).cover));
const accountData = {
    active:false, ready:()=>false, getItem:()=>saved,
    setItem:(_,value)=> {saved=value;}, removeItem:()=>{saved=null;}
};
function syncSettings() {}
function saveOnlineGroups(groups) {
    onlineGroups = groups;
    stickerShop.sync();
    refreshUserStickers();
}
function sampleUrl(url) {
    const [,id,face] = String(url).match(/images[.]example\\/(\\d+)\\/(\\d+)[.]png/) || [];
    return 'data:image/svg+xml,' + encodeURIComponent(graphic(+id || 1, +face || 0));
}
const $ = { ajax({url}) {
    let timer, reject;
    const failOnce = simulateFailure;
    simulateFailure = false;
    return {
        done(fn){
            timer = setTimeout(() => {
                if (failOnce) reject({status:429},'error');
                else fn(catalog(Number(new URL(url).searchParams.get('page'))));
            },180);
            return this;
        },
        fail(fn){reject=fn;return this;}, abort(){clearTimeout(timer);}
    };
}};
`;
function preview() {
    const word = values => values[localeTags.indexOf(uiLanguage)];
    const el = id => document.getElementById(id);
    function refreshUserStickers() {
        el('packs').textContent = tr('shop.enabled') + ' · ' + onlineGroups.length;
        el('items').replaceChildren(...readUserStickers().map(url => {
            const img = document.createElement('img');
            img.src = sampleUrl(url);
            img.alt = '';
            return img;
        }));
    }
    function render() {
        document.documentElement.lang = uiLanguage;
        document.querySelector('select').setAttribute('aria-label', tr('settings.language'));
        el('error-demo').textContent = word(['模拟商店报错','模擬商店錯誤','ショップのエラーを再現','Simulate shop error']);
        el('title').textContent = word(['弹窗交互预览','對話框預覽','ダイアログのプレビュー','Interactive dialog preview']);
        document.title = 'Stickers PlusPlus · ' + el('title').textContent;
        el('note').textContent = word([
            '离线示例使用模拟贴纸和商店数据。链接只显示示例图片，所有修改仅在本页生效，刷新即可还原。',
            '離線預覽使用模擬貼圖和商店資料。連結只顯示範例圖片，重新整理即可還原所有變更。',
            'オフラインのサンプルです。画像とショップはサンプルデータを使い、再読み込みで変更は元に戻ります。',
            'Offline demo. All images and packs are samples. Changes stay on this page and reset when you reload.'
        ]);
        translateControls(document.querySelector('main'));
        sppUi.refresh();
        refreshUserStickers();
    }
    el('shop').onclick = stickerShop.open;
    el('error-demo').onclick = () => { simulateFailure = true; stickerShop.open(); };
    el('submit').onclick = stickerShop.submit;
    el('add').onclick = stickerLibrary.add;
    el('edit').onclick = stickerLibrary.edit;
    el('delete').onclick = stickerLibrary.remove;
    el('export').onclick = stickerLibrary.exportList;
    el('logs').onclick = sppDiagnostics.open;
    document.querySelector('select').onchange = e => { uiLanguage = e.target.value; render(); };
    document.addEventListener('click', e => {
        if (e.composedPath().some(el => el.localName === 'a')) e.preventDefault();
    }, true);
    render();
    stickerShop.open();
}
const ui = read('src/dialogs.js');
if (!ui.includes('image.src = url;')) throw new Error('Thumbnail loader changed');
const code = [
    '(() => {', fixture, translations, data,
    ...['tr','translateControls','readUserStickers','isSyncStickerUrl','isStickerGroup','groupImages'].map(include),
    'const stickerDialogCss = ' + JSON.stringify(read('src/dialogs.css')) + ';',
    'const stickerBuild = ' + JSON.stringify({version, preview:true}) + ';',
    'const defaultSConf = {appearance:{mode:"auto",accent:"#6745D7"}}, editors = [];',
    read('src/appearance.js'),
    read('src/messages.js'), read('src/diagnostics.js'),
    ui.replace('image.src = url;', 'image.src = sampleUrl(url);'),
    'sppAppearance.watch();',
    read('src/shop.js'), read('src/sticker-library.js'),
    preview.toString().replace(/^function preview\(\) \{/, '').replace(/\}$/, ''),
    '})();'
].join('\n');
mkdirSync(path, {recursive:true});
const output = join(path, 'StickersPlusPlus-' + version + '-dialogs.html');
writeFileSync(output, template + '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script></body></html>');
console.log(output);
