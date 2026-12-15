// 确认时再次核对会话，切换账号或关闭窗口后不接受旧请求的结果。
const accountDialogs = (() => {
    const { panel, label, node } = sppUi;
    const read = key => typeof GM_getValue === 'function' ? GM_getValue(key, '') : '';
    function destination(view, endpoint) {
        const line = node('p', 'destination muted');
        let origin;
        try { origin = new URL(endpoint, document.baseURI).origin; }
        catch { /* 无法解析接口地址时显示本地化提示。 */ }
        line.append(label('span', '', 'account.service'), origin ? node('bdi', '', origin) : label('bdi', '', 'error.invalidEndpoint'));
        view.body.append(line);
    }
    function credentials(register, suggestedUser, created = false) {
        const title = register ? 'account.register' : 'account.login';
        const view = panel({ title: register ? 'account.registerTitle' : 'account.loginTitle',
            kind: register ? 'register' : 'login', symbol: 'user', privateForm: true });
        const endpoint = cApi;
        destination(view, endpoint);
        if (created) view.body.append(label('p', 'message signup-success', 'dialog.createdLogin'));
        const username = view.field('dialog.username', { value: register ? '' : suggestedUser ?? read('user'), hint: register ? 'dialog.registerName' : '' });
        const password = view.field('dialog.password', { type: 'password', hint: register ? 'dialog.registerPassword' : '' });
        const repeat = register && view.field('dialog.confirmPassword', { type: 'password' });
        if (register) view.actions.append(sppUi.button('dialog.goLogin', () => {
            if (view.dialog.hasAttribute('aria-busy')) return;
            const name = username.value.trim();
            view.close();
            credentials(false, name);
        }, 'quiet switch-login'));
        view.cancel();
        view.accept(title, () => {
            const user = username.value.trim(), pass = password.value;
            if (!user || user.length > (register ? 20 : 50)) {
                view.error(register ? 'dialog.registerNameLength' : 'dialog.loginNameLength', username);
                return;
            }
            if (pass.length < 6 || pass.length > 20) { view.error('dialog.passwordLength', password); return; }
            if (register && pass !== repeat.value) { view.error('dialog.passwordMismatch', repeat); return; }
            if (localStorage.logindata != null || endpoint !== cApi) { view.error('common.accountChanged'); return; }
            // 仅把服务名留在地址中，表单字段按 UTF-8 编码一次，不向诊断或 URL 写入凭据。
            const body = new URLSearchParams({ username: user, password: pass }).toString();
            const errorKey = register ? 'dialog.registerError' : 'dialog.loginError';
            view.send(errorKey, { url: endpoint + (register ? 'Register' : 'Login'), data: body, global: false }, result => {
                if (localStorage.logindata != null || endpoint !== cApi) { view.error('common.accountChanged'); return; }
                const data = result?.data;
                if (result?.ret != 200 || (register && data?.code == 400)) {
                    const problem = requestProblem(errorKey, { data: result });
                    const target = ['error.nameTaken','error.registerUsername'].includes(problem.reason) ? username :
                        problem.reason === 'error.registerPassword' ? password : null;
                    view.error(problem, target);
                    return;
                }
                // 部分服务注册只返回用户 ID，令牌由登录接口签发。不要再次注册或存入空会话。
                const id = data?.user_id;
                const validId = typeof id === 'number' ? Number.isSafeInteger(id) && id > 0 :
                    typeof id === 'string' && /^[1-9]\d*$/.test(id);
                if (register && validId && (data.token == null || data.token === '') &&
                    (data.code == null || data.code == 200)) {
                    view.close();
                    credentials(false, user, true);
                    return;
                }
                if (!validId || typeof data.token !== 'string' || !data.token.trim() || (!register && data.is_login != true)) {
                    if (!register && data?.is_login == false) view.error('dialog.invalidLogin', password);
                    else view.error(requestProblem(errorKey, { data: result, reason: 'error.invalidReply' }));
                    return;
                }
                // 快速登录仅使用会话令牌，不把保存的密码放进论坛页面，也不再保存新密码。
                if (typeof GM_setValue === 'function') {
                    GM_setValue('user', user);
                    GM_setValue('sppuid', data.user_id);
                    GM_setValue('spptoken', data.token);
                }
                accountData.signIn(data.user_id, data.token);
                view.close();
                if (register) offerLink(localStorage.logindata);
                else checkLink();
            });
        });
        view.open(username.value ? password : username);
    }
    function login() {
        const uid = read('sppuid'), token = read('spptoken');
        if (!uid || !token) { credentials(false); return; }
        const view = panel({ title: 'account.loginTitle', kind: 'quick-login', symbol: 'user' });
        view.body.append(label('p', 'message', 'dialog.quickLogin'));
        const other = sppUi.button('account.other', () => { view.close(); credentials(false); });
        view.actions.append(other);
        view.accept('account.quick', () => {
            if (localStorage.logindata != null || uid !== read('sppuid') || token !== read('spptoken')) {
                view.error('common.accountChanged');
                return;
            }
            accountData.signIn(uid, token);
            view.close();
            checkLink();
        });
        view.open();
    }
    function logout() {
        const session = localStorage.logindata;
        if (!session) { sppUi.notice('common.notokenT'); return; }
        let uid;
        try { [uid] = JSON.parse(session); } catch { /* 异常登录记录也允许登出。 */ }
        const remembered = read('sppuid');
        const view = panel({ title: 'account.logout', kind: 'logout', symbol: 'logout' });
        const option = node('label', 'option');
        const forget = node('input');
        forget.type = 'checkbox';
        option.append(forget, label('span', '', 'account.forget'));
        const canForget = typeof GM_deleteValue === 'function' && (!remembered || String(remembered) === String(uid));
        option.hidden = !canForget;
        view.body.append(label('p', 'message', 'account.logoutQuestion'), option);
        const cancel = view.cancel();
        view.accept('account.logout', () => {
            if (session !== localStorage.logindata) { view.error('common.accountChanged'); return; }
            linkCheck = null;
            localStorage.removeItem('logindata');
            if (canForget && remembered === read('sppuid')) {
                if (uid && String(remembered) === String(uid)) {
                    GM_deleteValue('sppuid');
                    GM_deleteValue('spptoken');
                }
                if (forget.checked) { GM_deleteValue('user'); GM_deleteValue('pass'); }
            }
            accountData.disconnect();
            refreshAccount(true);
            view.close();
            sppUi.success();
        });
        view.open(cancel);
    }
    function offerLink(session) {
        if (session !== localStorage.logindata || !accountData.ready()) return;
        sppUi.ask({
            title: 'account.bind', message: 'dialog.linkImageAccount', action: 'account.bind', symbol: 'link', danger: false,
            done() { if (session === localStorage.logindata) link(session); }
        });
    }
    let linkCheck;
    function checkLink() {
        if (!accountData.ready()) { sppUi.failure(accountData.unavailable('dialog.verifyAccount')); return; }
        const session = localStorage.logindata;
        if (linkCheck?.session === session) return;
        const check = linkCheck = { session };
        const measure = sppDiagnostics.start('dialog.checkLinkError');
        const [id, token] = JSON.parse(session);
        const params = new URLSearchParams({ user_id: id, token });
        $.ajax({ url: cApi + 'Tutoken&' + params, type: 'POST', dataType: 'json', timeout: 20000 })
            .done((data, status, xhr) => {
                if (check !== linkCheck) return;
                linkCheck = null;
                if (localStorage.logindata !== session || !accountData.ready()) return;
                if (data?.ret != 200) {
                    sppUi.failure(requestProblem('dialog.checkLinkError', { data, trace: measure(xhr, status) }), { source: 'account' });
                    return;
                }
                const imageToken = data.data?.tutoken;
                if (imageToken) {
                    localStorage.setItem('logindata', JSON.stringify([id, token, imageToken]));
                    sppUi.success('dialog.linkActive');
                } else offerLink(session);
            }).fail((xhr, status) => {
                if (check !== linkCheck) return;
                linkCheck = null;
                if (localStorage.logindata === session) {
                    sppUi.failure(requestProblem('dialog.checkLinkError', { xhr, status, trace: measure(xhr, status) }), { source: 'account' });
                }
            });
    }
    function link(session) {
        const view = panel({ title: 'account.bind', kind: 'link-account', symbol: 'link', privateForm: true });
        const [id, token] = JSON.parse(session);
        const endpoint = iApi;
        destination(view, endpoint);
        const email = view.field('dialog.imageEmail', { type: 'email', placeholder: 'name@example.org' });
        const password = view.field('dialog.imagePassword', { type: 'password' });
        function valid() {
            if (session === localStorage.logindata && accountData.ready() && endpoint === iApi) return true;
            view.error('common.accountChanged');
            return false;
        }
        view.cancel();
        view.accept('account.bind', () => {
            if (!valid()) return;
            if (!email.value.trim() || !email.validity.valid) { view.error('account.invalidEmail', email); return; }
            if (!password.value) { view.error('account.enterPassword', password); return; }
            view.send('error.imageLogin', {
                url: endpoint + 'tokens', data: JSON.stringify({ email: email.value.trim(), password: password.value }),
                contentType: 'application/json', processData: false, global: false
            }, data => {
                if (!valid()) return;
                const imageToken = data?.data?.token;
                if (!data?.status || !imageToken) { view.error(requestProblem('error.imageLogin', { data })); return; }
                const params = new URLSearchParams({ user_id: id, token, tupdate: imageToken });
                view.send('dialog.linkError', { url: cApi + 'tupdate&' + params, global: false }, result => {
                    if (!valid()) return;
                    if (result?.ret != 200) {
                        view.error(requestProblem('dialog.linkError', { data: result }));
                        return;
                    }
                    localStorage.setItem('logindata', JSON.stringify([id, token, imageToken]));
                    view.close();
                    sppUi.success('dialog.linkSuccess');
                });
            });
        });
        view.open(email);
    }
    return { login, logout, register: () => credentials(true), checkLink };
})();

// 云端仍使用原来的逗号分隔协议，只有用户明确确认后才写入。
function undoStickerRestore() {
    const original = accountData.getItem(stickerBackupKey);
    if (original === null) { sppUi.notice('dialog.backupMissing'); return; }
    const backup = readUserStickers(stickerBackupKey);
    if (!backup || !backup.every(isSyncStickerUrl)) { sppUi.failure('dialog.backupInvalid'); return; }
    const session = localStorage.logindata, active = accountData.active, before = accountData.getItem('userimgst');
    sppUi.ask({
        title: 'account.undo', message: 'dialog.confirmUndo', params: { count: backup.length }, action: 'account.undo',
        done() {
            if (localStorage.logindata !== session || active !== accountData.active ||
                accountData.getItem('userimgst') !== before || accountData.getItem(stickerBackupKey) !== original) {
                sppUi.failure('ui.changed');
                return;
            }
            try {
                accountData.write({ userimgst: JSON.stringify(backup), [stickerBackupKey]: null });
            } catch (exception) {
                sppUi.failure('dialog.undoFailed', { source: 'restore', exception });
                return;
            }
            refreshUserStickers();
            sppUi.success();
        }
    });
}

function ltcfunc() {
    if (!accountData.ready()) { sppUi.notice(accountData.unavailable('dialog.waitUpload')); return; }
    const session = localStorage.logindata, before = accountData.getItem('userimgst');
    const stickers = readUserStickers();
    if (!stickers || !stickers.every(isSyncStickerUrl)) { sppUi.failure('common.invalidStickersT'); return; }
    if (!stickers.length) { sppUi.notice('dialog.uploadEmpty'); return; }
    const view = sppUi.panel({ title: 'account.upload', kind: 'upload', symbol: 'cloud', danger: true });
    const message = sppUi.node('p', 'message');
    view.refresh = () => { message.textContent = tr('dialog.confirmUpload', { count: stickers.length }); };
    view.refresh();
    view.body.append(message);
    const cancel = view.cancel();
    view.accept('account.upload', () => {
        if (!accountData.ready() || localStorage.logindata !== session || before !== accountData.getItem('userimgst')) {
            view.error('ui.changed');
            return;
        }
        const [user_id, token] = JSON.parse(session);
        const params = new URLSearchParams({ user_id, token, picsdata: stickers.join(',') });
        view.send('dialog.syncError', { url: cApi + 'picsupdate&' + params }, data => {
            if (session !== localStorage.logindata) { view.error('common.accountChanged'); return; }
            if (data?.ret != 200) {
                view.error(requestProblem('dialog.syncError', { data }));
                return;
            }
            view.close();
            sppUi.success();
        });
    });
    view.open(cancel);
}

function ctlfunc() {
    if (!accountData.ready()) { sppUi.notice(accountData.unavailable('dialog.waitRestore')); return; }
    const session = localStorage.logindata;
    const [user_id, token] = JSON.parse(session);
    const before = accountData.getItem('userimgst');
    const previousBackup = accountData.getItem(stickerBackupKey);
    const view = sppUi.panel({ title: 'account.restore', kind: 'restore', symbol: 'cloud', danger: true });
    const message = sppUi.node('p', 'message');
    view.body.append(sppUi.label('p', 'pending muted', 'ui.loading'), message);
    const cancel = view.cancel();
    view.open(cancel);
    function unchanged() {
        if (accountData.ready() && localStorage.logindata === session && accountData.getItem('userimgst') === before &&
            accountData.getItem(stickerBackupKey) === previousBackup) return true;
        view.error('dialog.restoreConflict');
        return false;
    }
    view.send('error.restore', { url: cApi + 'picsdata&' + new URLSearchParams({ user_id, token }) }, data => {
        if (!unchanged()) return;
        if (data?.ret != 200) { view.error(requestProblem('error.restore', { data })); return; }
        const raw = data.data?.picsdata;
        const stickers = typeof raw === 'string' ? raw.split(/,(?=\s*https?:\/\/)/i).map(url => url.trim()) : [];
        if (!stickers.length || !stickers.every(isSyncStickerUrl)) {
            view.error('dialog.invalidCloud');
            return;
        }
        const next = JSON.stringify(stickers);
        if (before === next) { view.close(); sppUi.notice('dialog.alreadySynced'); return; }
        const key = accountData.active ? 'dialog.confirmAccountRestore' : 'dialog.confirmLocalRestore';
        view.refresh = () => { message.textContent = tr(key, { count: stickers.length }); };
        view.refresh();
        view.accept('account.restore', () => {
            if (!unchanged()) return;
            try {
                accountData.write({ [stickerBackupKey]: before ?? '[]', userimgst: next });
            } catch (exception) {
                if (accountData.getItem(stickerBackupKey) !== previousBackup) {
                    if (previousBackup === null) accountData.removeItem(stickerBackupKey);
                    else accountData.setItem(stickerBackupKey, previousBackup);
                }
                view.error('dialog.restoreFailed', null, exception);
                return;
            }
            view.close();
            refreshUserStickers();
            sppUi.success('dialog.restoreSuccess');
        });
    });
}
