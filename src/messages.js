// 仅对序号和分组 ID 接受全角数字，链接和用户输入的正文保持原样。
function normalizeDigits(value) {
    return value.replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

// 保留翻译键和参数，切换语言时可以重绘已显示的提示。不要把服务端原文当成翻译键。
function uiText(message) {
    if (!message) return '';
    if (Array.isArray(message)) return message.map(uiText).join('\n');
    if (typeof message === 'string') return tr(message);
    const parts = [tr(message.key, message.params)];
    if (message.reason) parts.push(tr(message.reason));
    if (message.http) parts.push(tr('error.httpCode', { code: message.http }));
    if (message.code) parts.push(tr('error.apiCode', { code: message.code }));
    return parts.join(uiLanguage === 'en' ? ' ' : '');
}

// 仅将已知的注册失败原因映射到固定文案。原文可能回显账号甚至错误参数的值。
function registerReason(response) {
    const values = [response?.msg, response?.message, response?.data?.msg, response?.data?.message];
    for (const raw of values) {
        if (typeof raw !== 'string') continue;
        const text = raw.trim().slice(0, 400);
        if (/请求过于频繁|请求频繁|請求過於頻繁|リクエストが多すぎ|too many requests|rate limit/i.test(text)) return 'error.rateLimit';
        if (/(?:暂停|暫停|禁止|关闭|關閉|未开放|未開放|停止).{0,6}(?:注册|註冊)|(?:注册|註冊|registration).{0,10}(?:关闭|關閉|暂停|暫停|未开放|未開放|closed|disabled|suspended)/i.test(text)) return 'error.registrationClosed';
        if (/(?:用户名|使用者名稱|用户|账号|帐号|賬號|帳號|账户|帳戶|username|account|ユーザー名).{0,20}(?:已(?:经|經|被)?(?:存在|注册|註冊|占用|佔用|使用)|重複|重复|already (?:exists|taken|registered|in use)|使用されています)/i.test(text)) return 'error.nameTaken';
        if (!/参数|參數|param|invalid|required|missing|wrong|length|\.len|must|format|格式|长度|長度|字符|字元|不合法|非法|必填|不能为空|不能為空|不符合|不允许|错误|pattern|regex|too (?:long|short)/i.test(text)) continue;
        const field = text.match(/password|passwd|密码|密碼|パスワード|username|user_name|用户名|使用者名稱|账号|帐号|帳號|ユーザー名/i);
        if (field) return /password|passwd|密码|密碼|パスワード/i.test(field[0]) ? 'error.registerPassword' : 'error.registerUsername';
    }
    return '';
}

// HTTP 状态与接口自己的 ret/code 分开处理。未知的服务器文本可能含有调试信息、账号或链接。
function requestProblem(key, { data, xhr, status, params, reason, trace } = {}) {
    const http = Number(xhr?.status);
    const response = data ?? xhr?.responseJSON;
    const signup = key === 'dialog.registerError';
    const raw = signup && response?.ret == 200 && response?.data?.code == 400 ? 400 : response?.ret ?? response?.code;
    const code = typeof raw === 'number' || typeof raw === 'string' ? String(raw) : '';
    const problem = { key, params };
    if (trace) problem.trace = trace;
    if (Number.isInteger(http) && http >= 400 && http < 600) problem.http = http;
    if (/^-?\d{1,9}$/.test(code) && Number(code) !== 200 && Number(code) !== problem.http) {
        problem.code = code;
    }
    const credentials = key === 'dialog.loginError' || key === 'error.imageLogin';
    const imageHost = key === 'error.imageUpload' || key === 'error.imageLogin';
    const auth = credentials ? 'error.credentials' : imageHost ? 'error.imageSession' : 'error.session';
    // 只识别已知原因。没有明确依据时不从业务编号推断 HTTP 错误。
    const value = response?.msg || response?.message;
    const hint = typeof value === 'string' ? value.trim().slice(0, 300) : '';
    const registration = signup && registerReason(response);
    if (reason) problem.reason = reason;
    else if (status === 'timeout' || http === 408 || http === 504) problem.reason = 'error.timeout';
    else if (http === 401) problem.reason = auth;
    else if (http === 403) problem.reason = 'error.forbidden';
    else if (http === 404) problem.reason = 'error.notFound';
    else if (http === 413 && imageHost) problem.reason = 'error.tooLarge';
    else if (http === 413 || http === 414) problem.reason = 'error.requestSize';
    else if (http === 415 && imageHost) problem.reason = 'error.fileType';
    else if (http === 429) problem.reason = 'error.rateLimit';
    else if (http >= 500 && http < 600) problem.reason = 'error.unavailable';
    else if (status === 'parsererror') problem.reason = 'error.invalidReply';
    else if (http === 0 || (xhr && !http && !response) || (status === 'error' && !http)) {
        problem.reason = navigator.onLine === false ? 'error.offline' : 'error.network';
    } else if (signup && (Number(code) === 400 || http === 400 || registration)) {
        problem.reason = registration || 'error.registrationRejected';
    } else if (/(?:token|令牌|登录|登入|session|ログイン).{0,18}(?:过期|過期|失效|无效|無效|expired|invalid|切れ)|(?:invalid|expired|无效|無效).{0,8}(?:token|session)|请重新登录|請重新登入|未找到有效token/i.test(hint)) {
        problem.reason = auth;
    } else if (credentials && /密码错误|密碼錯誤|密碼有誤|invalid credentials|incorrect (?:username or )?password|パスワードが正しくありません/i.test(hint)) {
        problem.reason = 'error.credentials';
    } else if (imageHost && /(?:文件|图片|檔案|圖片|画像|ファイル).{0,10}(?:过大|過大|超过|超過|大きすぎ)|(?:file|image|payload) (?:is )?too large/i.test(hint)) {
        problem.reason = 'error.tooLarge';
    } else if (imageHost && /不支持.{0,8}(?:类型|格式)|不支援.{0,8}(?:類型|格式)|(?:格式|类型|類型).{0,5}(?:错误|錯誤|不支持|不支援)|unsupported (?:file|media|image) (?:type|format)|未対応のファイル形式/i.test(hint)) {
        problem.reason = 'error.fileType';
    } else if (/请求过于频繁|请求频繁|請求過於頻繁|リクエストが多すぎ|too many requests|rate limit/i.test(hint)) {
        problem.reason = 'error.rateLimit';
    } else if (!problem.http && !hint && (!response || Number(code) === 200 || !code)) {
        problem.reason = 'error.invalidReply';
    } else {
        problem.reason = 'error.retry';
    }
    return problem;
}
