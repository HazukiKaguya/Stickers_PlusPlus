// 语言包只在构建时读取，安装的用户脚本不请求外部翻译文件。
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { deepStrictEqual, ok } = require('node:assert/strict');

const root = join(__dirname, '..');
const { version } = require('../package.json');
const files = ['Stickerspp.user.js', 'Stickersppg.user.js'];
const tags = ['zh-CN', 'zh-TW', 'ja', 'en'];
const catalogs = tags.map(tag => JSON.parse(readFileSync(join(root, 'locales', tag + '.json'), 'utf8')));
const keys = Object.keys(catalogs[0]);
const namespaces = new Set(keys.map(key => key.split('.')[0]));
const singular = ['shop.count', 'shop.results', 'dialog.confirmClear', 'dialog.indexRange'];
const params = text => (text.match(/\{\w+\}/g) || []).sort();
const messages = [];
const metadata = [];
for (const [i, catalog] of catalogs.entries()) {
    deepStrictEqual(Object.keys(catalog).sort(), [...keys].sort(), tags[i] + ' 翻译键不匹配');
    for (const key of keys) {
        const message = catalog[key];
        ok(typeof message === 'string' && message.trim(), tags[i] + ' 缺少 ' + key);
        deepStrictEqual(params(message), params(catalogs[0][key]), tags[i] + ' 占位符不匹配 ' + key);
    }
    for (const key of singular) {
        ok(Object.hasOwn(catalog, key + 'One'), tags[i] + ' 缺少单数形式 ' + key);
    }
}
for (const tag of [...tags, 'zh-HK']) {
    const catalog = catalogs[tags.indexOf(tag === 'zh-HK' ? 'zh-TW' : tag)];
    for (const field of ['name', 'description']) {
        const text = catalog['meta.' + field];
        ok(!/[\r\n]/.test(text), '元数据必须为单行');
        metadata.push(('// @' + field + ':' + tag).padEnd(24) + text);
    }
}
for (const key of keys) {
    if (key.startsWith('meta.')) continue;
    messages.push('    ' + JSON.stringify(key) + ': ' + JSON.stringify(catalogs.map(c => c[key].replaceAll('{version}', version))));
}
const bundle = [
    '// BEGIN GENERATED LOCALES — npm run build:locales',
    'const localeTags = ' + JSON.stringify(tags) + ';',
    'const messages = {',
    messages.join(',\n'),
    '};',
    '// END GENERATED LOCALES'
].join('\n');

const check = process.argv.includes('--check');
for (const file of files) {
    const path = join(root, file);
    const source = readFileSync(path, 'utf8');
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    const block = /^\/\/ BEGIN GENERATED LOCALES[^\n]*\n[\s\S]*?^\/\/ END GENERATED LOCALES$/m;
    const normalized = source.replace(/\r\n/g, '\n');
    ok(block.test(normalized) && normalized.includes('// @description '), '找不到语言区块 ' + file);
    const code = normalized.replace(block, '').replace(/const stickerMarkdown = \(\(\) =>[\s\S]*?\/\/ src\/bb-render\.js/, '');
    const references = /(?:\btr\(\s*|data-spp-(?:title|text|value)=|['"]data-spp-(?:title|text|value)['"],\s*)['"]([\w.]+)['"]/g;
    const used = new Set(Array.from(code.matchAll(references), m => m[1]));
    // 弹窗、通知、异步错误和三元表达式经常先传递键，等到渲染时才调用 tr。
    for (const [, key] of code.matchAll(/['"]([a-zA-Z]+\.[\w.]+)['"]/g)) {
        if (namespaces.has(key.split('.')[0])) used.add(key);
    }
    for (const key of used) {
        ok(Object.hasOwn(catalogs[0], key), file + ' 引用了不存在的翻译键 ' + key);
    }
    const next = normalized.replace(block, () => bundle)
        .replace(/^\/\/ @(?:name|description):[^\n]*\n/gm, '')
        .replace(/^\/\/ @description [^\n]*$/m, line => line + '\n' + metadata.join('\n'));
    if (check) ok(next === normalized, file + ' 的翻译需要运行 npm run build:locales 更新');
    else if (next !== normalized) writeFileSync(path, next.replace(/\n/g, newline));
}
console.log(tags.join(', ') + ' · ' + keys.length + ' 条文案 · ' + files.length + ' 份脚本');
