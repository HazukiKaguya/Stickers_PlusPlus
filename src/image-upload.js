// 仅在用户选择直接上传，或编辑器明确确认并导出后调用。
function upimgfunc(file, state, review) {
    const fail = problem => review ? review.fail(problem) : sppUi.failure(problem, { source: 'upload' });
    const body = new FormData();
    body.append('file', file, file.name);
    let login;
    if (localStorage.logindata) {
        try { login = JSON.parse(localStorage.logindata); } catch { /* 损坏的会话不应静默改成游客上传。 */ }
        if (!Array.isArray(login) || !login[0] || !login[1]) { fail('error.session'); return; }
    }
    const options = {
        url: iApi + 'upload', type: 'POST', dataType: 'json', data: body,
        contentType: false, processData: false, global: false, timeout: 90000
    };
    if (login && login[2]) options.headers = { Authorization: 'Bearer ' + login[2] };
    const mode = state.frame ? 'iframe' : state.visual ? 'visual' : state.markdown ? 'markdown' : 'text';
    const measure = sppDiagnostics.start('error.imageUpload', { mode });
    let request;
    try { request = $.ajax(options); }
    catch { fail(requestProblem('error.imageUpload', { reason: 'error.network' })); return; }
    request.done((data, status, xhr) => {
        const links = data?.data?.links;
        if (!data?.status || !isSafeBBUrl(links?.url)) {
            fail(requestProblem('error.imageUpload', { data, trace: measure(xhr, status) }));
            return;
        }
        if (review && !review.complete()) return;
        insertSticker(state, links.url, null, links.bbcode);
        if (!login) {
            setTimeout(() => sppUi.success('common.guestupimgT'), 1000);
        } else if (!login[2] && !localStorage.Alertless) {
            sppUi.success('common.guestupimgT');
            try { localStorage.setItem('Alertless', true); } catch { /* 不影响上传结果。 */ }
        }
    }).fail((xhr, status) => fail(requestProblem('error.imageUpload', { xhr, status, trace: measure(xhr, status) })));
    return request;
}

function receiveImage(file,state,source) {
    if (!canEdit(state)) return;
    const action = uploadSettings()[source];
    if (action === 'edit') openImageEditor(state,file);
    else if (action === 'direct') upimgfunc(file,state);
}

function transferImage(event,state) {
    const paste = event.type === 'paste';
    const data = paste ? event.clipboardData : event.dataTransfer;
    if (!data || !canEdit(state) || (!paste && uploadSettings().drop === 'native')) return;
    const image = file => /^image\/(jpeg|png|gif|jpg|webp|avif|bmp)$/i.test(file?.type);
    const items = Array.from(data.items || []).filter(item=>item.kind !== 'string' && image(item));
    if (event.type === 'dragover') {
        if (items.length || Array.from(data.files || []).some(image)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            data.dropEffect = 'copy';
        }
        return;
    }
    const files = Array.from(data.files || []);
    const file = files.find(image) || items[0]?.getAsFile?.();
    if (!image(file)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!paste && (files.length > 1 || items.length > 1)) {
        sppUi.notice('photo.single');
        return;
    }
    receiveImage(file,state,paste ? 'paste' : 'drop');
}
