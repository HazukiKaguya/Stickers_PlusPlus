// 外观面板独立于论坛表单。选择编辑范围本身不写入设置，第一次修改时才建立本站外观。
function themeSettingsMarkup() {
    const label = key => `<span data-spp-text="${key}"></span>`;
    const heading = (id, key) => `<h3 id="spp-theme-${id}-label" data-spp-text="${key}"></h3>`;
    const modes = [['auto','theme.auto','monitor'],['light','theme.light','sun'],['dark','theme.dark','moon']];
    function sample(scheme) {
        return `<span class="spp-sample spp-sample-${scheme}"><i></i><i></i><i></i><i></i><i></i></span>`;
    }
    const cards = modes.map(([mode, key, symbol]) => `
        <label class="spp-look">
            <input type="radio" name="spp-mode" value="${mode}">
            <span class="spp-look-body">
                <span class="spp-sample-window" aria-hidden="true">${mode === 'auto' ? sample('light') + sample('dark') : sample(mode)}</span>
                <span class="spp-look-caption">${toolbarIcon(symbol)}${label(key)}</span>
            </span>
        </label>`).join('');
    const dots = sppAppearance.presets.map(([color,key]) => `
        <label class="spp-swatch" data-spp-title="${key}" style="--swatch:${color};--swatch-ink:${sppAppearance.ink(color)}">
            <input type="radio" name="spp-accent" value="${color}" data-spp-title="${key}">
            <span>${toolbarIcon('check')}</span>
        </label>`).join('');
    return `
        <div class="spp-pref-row spp-scope">
            ${heading('scope','theme.scope')}
            <div class="spp-format" role="radiogroup" aria-labelledby="spp-theme-scope-label">
                <label><input type="radio" name="spp-scope" value="site" checked>${label('theme.site')}</label>
                <label><input type="radio" name="spp-scope" value="default">${label('theme.default')}</label>
            </div>
        </div>
        <small class="spp-scope-help" role="status"></small>
        ${heading('mode','theme.mode')}
        <div class="spp-looks" role="radiogroup" aria-labelledby="spp-theme-mode-label">${cards}</div>
        <div class="spp-pref-field spp-colors">
            <div class="spp-pref-row">
                ${heading('accent','theme.accent')}
                <span class="spp-accent-name"></span>
            </div>
            <div class="spp-ink-controls">
                <div class="spp-swatches" role="radiogroup" aria-labelledby="spp-theme-accent-label">${dots}</div>
                <div class="spp-custom-color">
                    <label class="spp-picker" data-spp-title="theme.pick">
                        <input type="color" data-spp-title="theme.pick" id="spp-accent-picker">
                        <span aria-hidden="true"></span>
                    </label>
                    <input type="text" id="spp-accent-hex" data-spp-title="theme.hex" autocomplete="off" autocapitalize="characters"
                        spellcheck="false" maxlength="7" dir="ltr">
                </div>
            </div>
            <small data-spp-text="theme.contrast"></small>
            <small role="alert" id="spp-error-theme" hidden></small>
        </div>
        <div class="spp-theme-footer"><button type="button" class="spp-action spp-theme-reset">${toolbarIcon('reset')}<span></span></button></div>`;
}

function bindThemeSettings(section, { status, issue, saved }) {
    const find = selector => section.querySelector(selector);
    const picker = find('#spp-accent-picker'), hex = find('#spp-accent-hex');
    const reset = find('.spp-theme-reset');
    const scope = () => find('input[name="spp-scope"]:checked').value;
    const current = () => scope() === 'default' ? customize.appearance : sppAppearance.selected();
    let lastColor;
    function preview(color) {
        section.style.setProperty('--spp-sample', color);
        const selected = sppAppearance.presets.find(([value]) => value === color);
        find('.spp-accent-name').textContent = tr(selected?.[1] || 'theme.custom');
        if (picker.value.toUpperCase() !== color) picker.value = color;
    }
    function sync(force = false) {
        const theme = current(), site = sppAppearance.site;
        const separate = Object.hasOwn(customize.siteThemes, site);
        const local = scope() === 'site';
        const key = local ? (separate ? 'theme.siteActive' : 'theme.siteHelp') :
            separate ? 'theme.excluded' : accountData.active ? 'theme.shared' : 'theme.guest';
        find('.spp-scope-help').textContent = tr(key, { site });
        reset.querySelector('span:last-child').textContent = tr(local ? 'theme.inherit' : 'theme.reset');
        reset.disabled = local ? !separate : (theme.mode === defaultSConf.appearance.mode && theme.accent === defaultSConf.appearance.accent);
        for (const radio of section.querySelectorAll('input[name="spp-mode"]')) radio.checked = radio.value === theme.mode;
        // 无关设置或标签页刷新不打断色值输入。
        if (!force && lastColor === theme.accent && hex.value !== hex.defaultValue) return;
        lastColor = theme.accent;
        hex.value = hex.defaultValue = theme.accent;
        issue(hex, '');
        for (const dot of section.querySelectorAll('input[name="spp-accent"]')) dot.checked = dot.value === theme.accent;
        preview(theme.accent);
    }
    function open() {
        find('input[name="spp-scope"][value="site"]').checked = true;
        sync(true);
    }
    function save(patch) {
        const ok = sppAppearance.save(scope(), patch);
        sync(true);
        saved(ok);
    }
    function submitColor() {
        const color = parseThemeColor(hex.value);
        if (!color) { issue(hex, 'theme.invalid'); return; }
        if (color !== current().accent) save({ accent: color });
        else { sync(true); status(); }
    }
    section.addEventListener('change', event => {
        const field = event.target;
        if (field.name === 'spp-scope') { sync(true); status(); }
        else if (field.name === 'spp-mode') save({ mode: field.value });
        else if (field.name === 'spp-accent') save({ accent: field.value });
        else if (field === picker) save({ accent: parseThemeColor(field.value) });
    });
    reset.addEventListener('click', () => save(null));
    picker.addEventListener('input', () => {
        const value = parseThemeColor(picker.value);
        if (!value) return;
        issue(hex, '');
        hex.value = value;
        preview(value);
    });
    hex.addEventListener('input', () => {
        issue(hex, '');
        status('prefs.editing');
        const color = parseThemeColor(hex.value);
        if (color) preview(color);
    });
    hex.addEventListener('blur', event => {
        if (event.relatedTarget?.closest('.spp-theme-reset,.spp-swatch,.spp-picker')) {
            sync(true);
            status();
            return;
        }
        if (hex.value !== hex.defaultValue) submitColor();
        else status();
    });
    hex.addEventListener('keydown', event => {
        if (event.isComposing) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            submitColor();
        } else if (event.key === 'Escape' && hex.value !== hex.defaultValue) {
            event.preventDefault();
            event.stopPropagation();
            sync(true);
            status();
        }
    });
    return { open, sync };
}
