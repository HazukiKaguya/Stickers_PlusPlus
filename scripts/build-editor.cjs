// Keep both userscripts runnable offline. Only the build uses npm.
const { readFileSync, writeFileSync } = require('node:fs');
const { join, dirname } = require('node:path');
const root = join(__dirname, '..');
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trimEnd();
const marked = dirname(require.resolve('marked/package.json'));
const license = read(join(marked, 'LICENSE.md'));
const umd = read(join(marked, 'lib/marked.umd.js')).replace(/^\/\/# sourceMappingURL=.*$/m, '').trimEnd();
const parts = ['bb-render', 'bb-serialize', 'markdown', 'rich-toolbar', 'editor', 'bangumi', 'editor-fields', 'forum-reply'];
const editorBundle = [
    '// BEGIN GENERATED EDITOR — npm run build:editor',
    '/*\n' + license + '\n*/',
    'const stickerMarkdown = (() => {',
    '    const module = { exports: {} }, exports = module.exports;',
    umd,
    '    return module.exports;',
    '})();',
    ...parts.map(name => '\n// src/' + name + '.js\n' + read(join(root, 'src', name + '.js'))),
    '// END GENERATED EDITOR'
].join('\n');
const imageBundle = [
    '// BEGIN GENERATED IMAGES — npm run build:editor',
    read(join(root, 'src', 'sticker-cache.js')),
    read(join(root, 'src', 'sticker-images.js')),
    read(join(root, 'src', 'mascot.js')),
    read(join(root, 'src', 'image-upload.js')),
    read(join(root, 'src', 'image-crop.js')),
    read(join(root, 'src', 'image-editor.js')),
    'const stickerImageCss = ' + JSON.stringify(read(join(root, 'src', 'sticker-images.css'))) + ';',
    '// END GENERATED IMAGES'
].join('\n\n');

const { version } = require('../package.json');
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('请检查 package.json 的版本号');
const toolbarBundle = [
    '// BEGIN GENERATED TOOLBAR — npm run build:editor',
    'const stickerToolbarCss = ' + JSON.stringify(['toolbar','preferences','theme-controls'].map(name => read(join(root, 'src', name + '.css'))).join('\n')) + ';',
    ...['site-controls','appearance','theme-controls','upload-settings','preferences','toolbar'].map(name => '// src/' + name + '.js\n' + read(join(root, 'src', name + '.js'))),
    '// END GENERATED TOOLBAR'
].join('\n\n');
const dialogBundle = [
    '// BEGIN GENERATED DIALOGS — npm run build:editor',
    'const stickerBuild = ' + JSON.stringify({ version }) + ';',
    'const stickerDialogCss = ' + JSON.stringify(['dialogs', 'image-editor'].map(name => read(join(root, 'src', name + '.css'))).join('\n')) + ';',
    ...['messages', 'diagnostics', 'dialogs', 'shop', 'sticker-library', 'account-dialogs'].map(name => '// src/' + name + '.js\n' + read(join(root, 'src', name + '.js'))),
    '// END GENERATED DIALOGS'
].join('\n\n');

for (const name of ['Stickerspp.user.js', 'Stickersppg.user.js']) {
    const path = join(root, name);
    const source = readFileSync(path, 'utf8');
    const normalized = source.replace(/\r\n/g, '\n');
    const header = /^\/\/ @version[ \t]+\S+$/m;
    if (!header.test(normalized)) throw Error('缺少脚本版本号 ' + name);
    let next = normalized.replace(header, '// @version     ' + version);
    for (const [part, bundle] of Object.entries({ EDITOR: editorBundle, IMAGES: imageBundle, DIALOGS: dialogBundle, TOOLBAR: toolbarBundle })) {
        const block = new RegExp('^// BEGIN GENERATED ' + part + '[^\\n]*\\n[\\s\\S]*?^// END GENERATED ' + part + '$', 'm');
        if (!block.test(next)) throw Error('Missing ' + part + ' markers in ' + name);
        next = next.replace(block, () => bundle);
    }
    if (next === normalized) continue;
    if (process.argv.includes('--check')) throw Error('Run npm run build:editor to update ' + name);
    writeFileSync(path, source.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next);
}
