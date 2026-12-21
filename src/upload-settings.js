// 升级旧配置时也会调用这些函数，不能依赖后面才初始化的 UI 常量。
function normalizeUpload(value, partial = false) {
    const out = partial ? {} : { ...defaultSConf.upload };
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const key of ['paste','pick','drop']) {
        if (['edit','direct'].includes(value[key]) || (key === 'drop' && value[key] === 'native')) out[key] = value[key];
    }
    if (['webp','jpeg','png'].includes(value.format)) out.format = value.format;
    if (Number.isInteger(value.quality) && value.quality >= 40 && value.quality <= 100) out.quality = value.quality;
    if ([0,1280,1920,2560,3840].includes(value.limit)) out.limit = value.limit;
    return out;
}

function normalizeSiteUploads(input) {
    const sites = Object.create(null);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return sites;
    for (const [host,value] of Object.entries(input)) {
        if (!/^(?:[a-z0-9.-]{1,253}|\[[a-f0-9:]+\])$/i.test(host) || Object.hasOwn(Object.prototype,host)) continue;
        const patch = normalizeUpload(value,true);
        if (Object.keys(patch).length) sites[host.toLowerCase()] = patch;
    }
    return sites;
}

function uploadSettings(config = customize) {
    return { ...config.upload, ...config.siteUploads[sppAppearance.site] };
}

function uploadSettingsMarkup() {
    const label = key => `<span data-spp-text="${key}"></span>`;
    const field = (key,title,options) => `<label class="spp-pref-row">${label(title)}
        <select data-upload="${key}">${options.map(([value,text]) => text.startsWith('photo.')
            ? `<option value="${value}" data-spp-text="${text}"></option>`
            : `<option value="${value}">${text}</option>`).join('')}</select></label>`;
    const actions = [['edit','photo.before'],['direct','photo.direct']];
    return `<div class="spp-pref-row spp-scope">
        <h3 id="spp-upload-label" data-spp-text="theme.scope"></h3>
        <div class="spp-format" role="radiogroup" aria-labelledby="spp-upload-label">
            <label><input type="radio" name="spp-upload-scope" value="site" checked>${label('theme.site')}</label>
            <label><input type="radio" name="spp-upload-scope" value="default">${label('theme.default')}</label>
        </div>
    </div>
    <small class="spp-upload-help" role="status"></small>
    <h3 data-spp-text="photo.behavior"></h3>
    ${field('paste','photo.paste',actions)}
    ${field('pick','photo.pick',actions)}
    ${field('drop','photo.drop',[['native','photo.native'],...actions])}
    <small data-spp-text="photo.directHint"></small>
    <h3 data-spp-text="photo.compression"></h3>
    ${field('preset','photo.preset',[['original','photo.original'],['hd','photo.hd'],['small','photo.small'],['custom','photo.custom']])}
    <div class="spp-upload-details">
        ${field('format','photo.format',[['webp','WebP'],['jpeg','JPEG'],['png','PNG']])}
        ${field('limit','photo.limit',[[0,'photo.unlimited'],...[1280,1920,2560,3840].map(n=>[n,n+' px'])])}
        <label class="spp-pref-row spp-upload-quality">${label('photo.quality')}
            <span><input type="range" min="40" max="100" step="1" data-upload="quality"><output></output></span>
        </label>
    </div>
    <div class="spp-pref-row"><small class="spp-upload-summary"></small>
        <button class="spp-action spp-upload-reset" type="button">${toolbarIcon('reset')}<span></span></button></div>`;
}

function bindUploadSettings(section, saved) {
    const find = selector => section.querySelector(selector);
    const field = key => find('[data-upload="' + key + '"]');
    const local = () => find('[name="spp-upload-scope"]:checked').value === 'site';
    const reset = find('.spp-upload-reset');
    const presets = {
        original: {format:'png',limit:0,quality:100},
        hd: {format:'webp',limit:2560,quality:88},
        small: {format:'webp',limit:1280,quality:72}
    };
    let custom = false;
    function sync() {
        const site = sppAppearance.site, overrides = customize.siteUploads[site];
        const current = local() ? uploadSettings() : customize.upload;
        const key = local() ? (overrides ? 'photo.siteActive' : 'photo.siteHint') :
            accountData.active ? 'photo.defaultHint' : 'photo.guestHint';
        find('.spp-upload-help').textContent = tr(key,{site});
        reset.querySelector('span:last-child').textContent = tr(local() ? 'photo.inherit' : 'settings.reset');
        reset.disabled = local() ? !overrides : Object.keys(defaultSConf.upload).every(k=>current[k]===defaultSConf.upload[k]);
        for (const name of Object.keys(defaultSConf.upload)) field(name).value = current[name];
        const match = Object.entries(presets).find(([,item]) => item.format === current.format &&
            item.limit === current.limit && (item.format === 'png' || item.quality === current.quality));
        field('preset').value = !custom && match ? match[0] : 'custom';
        find('.spp-upload-details').hidden = field('preset').value !== 'custom';
        find('.spp-upload-quality').hidden = current.format === 'png';
        find('output').textContent = current.quality + '%';
        find('.spp-upload-summary').textContent = [
            current.format === 'webp' ? 'WebP' : current.format.toUpperCase(),
            current.limit ? current.limit + ' px' : tr('photo.unlimited'),
            current.format === 'png' ? tr('photo.lossless') : current.quality + '%',
            current.format === 'jpeg' ? tr('photo.whiteBg') : ''
        ].filter(Boolean).join(' · ');
    }
    function update(changes) {
        const latest = readConfig();
        if (configNotice) { syncSettings(); saved(false); return; }
        if (local()) {
            const sites = {...latest.siteUploads}, site = sppAppearance.site;
            if (changes) sites[site] = {...sites[site],...changes};
            else delete sites[site];
            saved(saveConfig({siteUploads:sites}));
        } else saved(saveConfig({upload:changes ? {...latest.upload,...changes} : {...defaultSConf.upload}}));
    }
    function open() {
        find('[name="spp-upload-scope"][value="site"]').checked = true;
        custom = false;
        sync();
    }
    section.addEventListener('change', event=>{
        const el = event.target;
        if (el.name === 'spp-upload-scope') { custom = false; sync(); return; }
        const key = el.dataset.upload;
        if (key === 'preset') {
            custom = el.value === 'custom';
            if (custom) sync();
            else update(presets[el.value]);
        } else if (key && Object.hasOwn(defaultSConf.upload,key)) {
            const value = ['quality','limit'].includes(key) ? Number(el.value) : el.value;
            update(normalizeUpload({[key]:value},true));
        }
    });
    field('quality').addEventListener('input',()=>{ find('output').textContent = field('quality').value+'%'; });
    reset.addEventListener('click',()=>{custom=false;update(null);});
    return {sync,open};
}
