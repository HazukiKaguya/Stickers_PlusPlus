// ==UserScript==
// @name        表情贴纸增强插件
// @namespace   https://github.com/HazukiKaguya/Stickers_PlusPlus
// @homepage    https://github.com/HazukiKaguya/Stickers_PlusPlus
// @version     2.3.1
// @author      HazukiKaguya
// @description 回复表情，插图扩展插件，在发帖时快速输入自定义表情和论坛BBCODE
// @name:zh-CN          表情贴纸增强插件
// @description:zh-CN   在发帖时快速插入自定义贴纸、图片和 BBCode，支持 Markdown 和跨站同步。
// @name:zh-TW          表情貼圖增強外掛
// @description:zh-TW   發文時快速插入自訂貼圖、圖片與 BBCode，支援 Markdown 和跨站同步。
// @name:ja             Stickers PlusPlus フォーラム用スタンプ
// @description:ja      掲示板への投稿に自分のスタンプや画像、BBCode を挿入できます。Markdown とサイト間の同期にも対応。
// @name:en             Stickers PlusPlus for Forums
// @description:en      Insert custom stickers, images and BBCode into forum posts. Supports Markdown and sync across sites.
// @name:zh-HK          表情貼圖增強外掛
// @description:zh-HK   發文時快速插入自訂貼圖、圖片與 BBCode，支援 Markdown 和跨站同步。
// @icon        https://sticker.inari.site/favicon.ico
// @include     *99gal.com*
// @include     *miaola*
// @include     *365gal*
// @include     *-plus.net*
// @include     *saraba1st.com*
// @include     https://stage1st.com/2b/*
// @include     *dmhy.org*
// @match       https://bgm.tv/*
// @match       https://bangumi.tv/*
// @match       https://chii.in/*
// @copyright   2020-2022, Hazukikaguya
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_deleteValue
// @grant       GM_listValues
// @grant       GM_addValueChangeListener
// @grant       GM_removeValueChangeListener
// @grant       GM_registerMenuCommand
// @grant       GM_unregisterMenuCommand
// @run-at      document-end
// @license     MIT License
// @require     https://cdn.jsdelivr.net/npm/jquery@2.2.4/dist/jquery.min.js
// @updateURL   https://raw.githubusercontent.com/HazukiKaguya/Stickers_PlusPlus/master/Stickersppg.user.js
// ==/UserScript==
// 特别感谢：eddie32 https://greasyfork.org/users/5415-eddie32 & 喵拉布丁 https://github.com/miaolapd
// 更新日志：https://github.com/HazukiKaguya/Stickers_PlusPlus#%E6%9B%B4%E6%96%B0%E8%AE%B0%E5%BD%95

/**
 * 初始化配置
 */
'use strict';
// jQuery隔离
this.$ = this.jQuery = jQuery.noConflict(true);
// 默认配置&本地贴纸源
// BEGIN GENERATED LOCALES — npm run build:locales
const localeTags = ["zh-CN","zh-TW","ja","en"];
const messages = {
    "convert.external": ["论坛已更改正文，已切回原始文本框。查看切换前的草稿","論壇已變更內文，已切回原始文字欄位。查看切換前的草稿","掲示板側で本文が更新されたため、元の入力欄に戻しました。切り替え前の下書きを表示","The forum changed the post. Editing has returned to the original field. View the previous draft."],
    "toolbar.version": ["表情贴纸增强插件 V2.3.1\n支持分站配色、快捷回复和 Markdown 转 BBCode。","表情貼圖增強外掛 V2.3.1\n支援各網站獨立配色、快速回覆與 Markdown 轉 BBCode。","スタンプ拡張 V2.3.1\nサイトごとの配色、クイック返信、Markdown から BBCode への変換に対応。","Stickers PlusPlus V2.3.1\nPer-site themes, quick replies and Markdown to BBCode conversion."],
    "mascot.handle": ["无法读取图片透明度。拖动此按钮移动看板娘，点击上传图片。","無法讀取圖片透明度。拖曳此按鈕移動看板娘，點選即可上傳圖片。","画像の透明度を取得できません。このボタンをドラッグして看板娘を移動し、クリックして画像をアップロードできます。","Image transparency is unavailable. Drag this button to move the mascot or click to upload an image."],
    "image.loading": ["正在加载第 {number} 张贴纸","正在載入第 {number} 張貼圖","スタンプ {number} を読み込み中","Loading sticker {number}"],
    "image.retry": ["第 {number} 张贴纸加载失败，点击重试","第 {number} 張貼圖載入失敗，點選重試","スタンプ {number} の読み込みに失敗しました。押すと再試行します。","Sticker {number} failed to load. Click to retry."],
    "image.insert": ["插入第 {number} 张贴纸","插入第 {number} 張貼圖","スタンプ {number} を挿入","Insert sticker {number}"],
    "toolbar.upload": ["上传图片","上傳圖片","画像をアップロード","Upload image"],
    "toolbar.cloud": ["云同步","雲端同步","クラウド同期","Cloud sync"],
    "toolbar.custom": ["贴纸管理","貼圖管理","スタンプ管理","Manage stickers"],
    "toolbar.packs": ["全部分组","所有群組","セット一覧","All packs"],
    "toolbar.add": ["添加贴纸","新增貼圖","スタンプを追加","Add stickers"],
    "toolbar.export": ["导出贴纸","匯出貼圖","エクスポート","Export stickers"],
    "toolbar.edit": ["修改贴纸","編輯貼圖","スタンプを編集","Edit sticker"],
    "toolbar.delete": ["删除贴纸","刪除貼圖","スタンプを削除","Delete stickers"],
    "toolbar.settings": ["个性设置","偏好設定","設定","Settings"],
    "toolbar.closePanel": ["收起面板","收合面板","パネルを閉じる","Close panel"],
    "toolbar.image": ["[表情]","[貼圖]","[スタンプ]","[Sticker]"],
    "toolbar.preview": ["[预览图片]","[圖片預覽]","[画像のプレビュー]","[Image preview]"],
    "settings.language": ["界面语言","介面語言","表示言語","Language"],
    "settings.auto": ["跟随浏览器","跟隨瀏覽器","ブラウザーに合わせる","Use browser language"],
    "settings.reset": ["恢复默认值","還原預設值","初期値に戻す","Restore default"],
    "settings.kanbanimg": ["看板娘图片 URL","看板娘圖片網址","看板娘の画像 URL","Mascot image URL"],
    "settings.kanbansize": ["看板娘大小（移动端减半）","看板娘大小（行動版減半）","看板娘のサイズ（モバイルでは半分）","Mascot size (halved on mobile)"],
    "settings.kbopacity": ["看板娘不透明度（0–100%）","看板娘不透明度（0–100%）","看板娘の不透明度（0～100%）","Mascot opacity (0–100%)"],
    "settings.onlineraw": ["在线贴纸仓库 API","線上貼圖庫 API","オンラインスタンプの配信元 API","Online sticker API"],
    "settings.imgapi": ["图片上传图床 API","圖片上傳服務 API","画像アップロード API","Image upload API"],
    "settings.packIds": ["已选在线贴纸组 ID","已選的線上貼圖組 ID","選択したオンラインセットの ID","Selected online pack IDs"],
    "settings.refresh": ["刷新分组","重新整理貼圖組","セットを更新","Refresh packs"],
    "settings.refreshHelp": ["重新下载已选在线贴纸组的最新数据","重新下載已選線上貼圖組的最新資料","選択したオンラインセットの最新データを再取得します","Download the latest data for the selected online packs"],
    "settings.editIds": ["手动编辑 ID","手動編輯 ID","ID を手動で編集","Edit IDs manually"],
    "settings.idWarning": ["请谨慎修改。无效的 ID 可能导致贴纸组无法加载。","請謹慎修改。無效的 ID 可能導致貼圖組無法載入。","無効な ID を入力すると、スタンプセットを読み込めないことがあります。","Invalid IDs can prevent sticker packs from loading."],
    "settings.unverified": ["显示未验证贴纸组","顯示未驗證的貼圖組","未確認のセットも表示","Show unverified packs"],
    "settings.cache": ["跨站缓存公共贴纸","跨站快取公開貼圖","公開スタンプのキャッシュをサイト間で共有","Share the public sticker cache across sites"],
    "settings.preload": ["空闲时分批预加载","閒置時分批預載","アイドル時に少しずつ先読みする","Preload in batches when idle"],
    "settings.clearCache": ["清除图片缓存","清除圖片快取","画像キャッシュを削除","Clear image cache"],
    "settings.cacheInfo": ["{count} 张，约 {size} / 12 MiB","{count} 張，約 {size} / 12 MiB","{count} 枚、約 {size} / 12 MiB","Images cached: {count} · {size} / 12 MiB"],
    "settings.browserCache": ["当前环境使用浏览器缓存","目前使用瀏覽器快取","ブラウザーのキャッシュを使用中","Using the browser cache"],
    "settings.resetPosition": ["重置看板位置","重設看板娘位置","位置をリセット","Reset mascot position"],
    "settings.resetAll": ["重置全部设置","重設所有設定","設定をすべてリセット","Reset all settings"],
    "account.register": ["注册","註冊","新規登録","Register"],
    "account.login": ["登录","登入","ログイン","Sign in"],
    "account.bind": ["绑定图床","連結圖床","画像サービスを連携","Link image host"],
    "account.upload": ["上传云端","上傳至雲端","クラウドに保存","Back up to cloud"],
    "account.restore": ["恢复本地","從雲端還原","クラウドから復元","Restore from cloud"],
    "account.undo": ["撤销上次恢复","復原上次還原","前回の復元を取り消す","Undo last restore"],
    "account.undoHelp": ["使用当前账号或访客的恢复前备份","使用目前帳號或訪客在還原前的備份","現在のアカウントまたはゲストの復元前のバックアップを使用します","Use the backup made before the last restore for this account or guest"],
    "account.logout": ["登出","登出","ログアウト","Sign out"],
    "account.active": ["同账号跨站同步已开启 · 云端备份仅含自定义贴纸","已開啟同帳號跨站同步 · 雲端備份僅包含自訂貼圖","同じアカウントのサイト間同期は有効です。クラウドにはカスタムスタンプのみ保存されます。","Cross-site sync is on for this account. Cloud backups include only custom stickers."],
    "account.unverified": ["账号尚未完成验证，暂用本站数据。验证失败请重新登录。","帳號尚未驗證，暫用本站資料。若驗證失敗，請重新登入。","アカウントの確認が終わるまで、このサイトのデータを使用します。確認に失敗したら再度ログインしてください。","Using this site’s data while your account is being verified. If verification fails, sign in again."],
    "account.guest": ["使用本站数据 · 登录同一账号后可跨站同步","使用本站資料 · 登入同一帳號即可跨站同步","このサイトのデータを使用中です。同じアカウントでログインするとサイト間で同期できます。","Using this site’s data. Sign in with the same account to sync across sites."],
    "packs.local": ["本地表情组","本機貼圖組","ローカルセット","Local packs"],
    "packs.shop": ["贴纸商店","貼圖商店","スタンプショップ","Sticker shop"],
    "packs.submit": ["投稿贴纸组","投稿貼圖組","セットを投稿","Submit a pack"],
    "packs.s1": ["S1麻将脸","S1 麻將臉","S1 麻雀牌","S1 Mahjong"],
    "packs.xiaoB": ["看板娘小B","看板娘小B","看板娘・小B","Mascot Xiao B"],
    "packs.ll": ["LoveLive","LoveLive","ラブライブ！","Love Live!"],
    "packs.revue": ["少女歌剧","少女歌劇","少女☆歌劇","Revue Starlight"],
    "common.guestupimgT": ["图片已通过游客账号上传。你可以在「云同步」中绑定图床账号。","已用訪客身分上傳圖片。你可以在「雲端同步」中連結圖床帳號。","ゲストとして画像をアップロードしました。「クラウド同期」で画像サービスを連携できます。","Image uploaded as a guest. You can link an image hosting account in Cloud sync."],
    "common.notokenT": ["请先登录云同步账号。","請先登入雲端同步帳號。","先にクラウド同期にログインしてください。","Sign in to cloud sync first."],
    "common.invalidStickersT": ["本地贴纸数据异常，操作已取消。请检查自定义贴纸。","本機貼圖資料異常，已取消操作。請檢查自訂貼圖。","ローカルのスタンプデータに問題があるため、操作を中止しました。カスタムスタンプを確認してください。","The local sticker data is invalid. Check your custom stickers and try again."],
    "common.doneT": ["操作已完成","操作已完成","完了しました","Done"],
    "common.errT": ["操作失败，请稍后重试。","操作失敗，請稍後再試。","処理できませんでした。時間をおいて再度お試しください。","Something went wrong. Please try again later."],
    "common.resT": ["已重置，设置立即生效。","已重設，設定立即生效。","リセットしました。変更はすぐに反映されます。","Settings reset and applied."],
    "common.accountChanged": ["当前账号已切换，已取消写入。","已切換帳號，已取消寫入。","アカウントが切り替わったため、保存を中止しました。","The account changed. Nothing was saved."],
    "account.alreadySignedIn": ["你已登录。如需切换账号或更新过期的登录状态，请先登出。","你已登入。如需切換帳號或重新登入，請先登出。","ログイン済みです。別のアカウントに切り替える場合や再ログインする場合は、一度ログアウトしてください。","You’re signed in. Sign out first to switch accounts or renew an expired session."],
    "account.linkSignIn": ["请先登录云同步账号，再绑定图床。","請先登入雲端同步帳號，再連結圖床。","画像サービスを連携するには、先にクラウド同期にログインしてください。","Sign in to Cloud sync before linking an image host."],
    "account.switch": ["你已登录。如需注册其他账号，请先登出。","你已登入。如需註冊其他帳號，請先登出。","別のアカウントを登録するには、先にログアウトしてください。","Sign out first to register another account."],
    "account.forget": ["同时清除记住的用户名和旧版保存的密码","同時清除記住的使用者名稱及舊版儲存的密碼","保存したユーザー名と旧版で保存したパスワードも削除する","Also forget my username and any password saved by an earlier version"],
    "settings.cacheCleared": ["已清除本脚本的公共贴纸图片缓存。","已清除此腳本的公開貼圖快取。","公開スタンプの画像キャッシュを削除しました。","The public sticker cache has been cleared."],
    "settings.cacheError": ["图片缓存清理失败，请检查脚本管理器的存储权限。","無法清除圖片快取，請檢查腳本管理器的儲存權限。","画像キャッシュを削除できませんでした。スクリプト管理ツールの保存権限を確認してください。","Couldn’t clear the image cache. Check the storage permissions in your userscript manager."],
    "editor.undo": ["撤销 (Ctrl+Z)","復原 (Ctrl+Z)","元に戻す (Ctrl+Z)","Undo (Ctrl+Z)"],
    "editor.redo": ["重做 (Ctrl+Y)","重做 (Ctrl+Y)","やり直す (Ctrl+Y)","Redo (Ctrl+Y)"],
    "editor.link": ["插入链接","插入連結","リンクを挿入","Insert link"],
    "editor.image": ["插入图片","插入圖片","画像を挿入","Insert image"],
    "editor.audio": ["插入 HTML5 音频","插入 HTML5 音訊","HTML5 オーディオを挿入","Insert HTML5 audio"],
    "editor.video": ["插入 HTML5 视频","插入 HTML5 影片","HTML5 動画を挿入","Insert HTML5 video"],
    "editor.quote": ["插入引用内容","插入引用內容","引用を挿入","Insert quote"],
    "editor.code": ["插入代码内容","插入程式碼","コードを挿入","Insert code"],
    "editor.hide": ["插入隐藏内容","插入隱藏內容","非表示の内容を挿入","Insert hidden content"],
    "editor.sell": ["插入出售内容","插入付費內容","有料コンテンツを挿入","Insert paid content"],
    "editor.bold": ["粗体","粗體","太字","Bold"],
    "editor.italic": ["斜体","斜體","斜体","Italic"],
    "editor.underline": ["下划线","底線","下線","Underline"],
    "editor.strike": ["删除线","刪除線","取り消し線","Strikethrough"],
    "editor.hr": ["插入水平线","插入水平線","水平線を挿入","Insert horizontal rule"],
    "editor.color": ["字体颜色","文字顏色","文字色","Text color"],
    "editor.highlight": ["背景颜色","背景顏色","背景色","Background color"],
    "editor.left": ["左对齐","靠左對齊","左揃え","Align left"],
    "editor.center": ["居中","置中","中央揃え","Center"],
    "editor.right": ["右对齐","靠右對齊","右揃え","Align right"],
    "editor.sub": ["下标","下標","下付き文字","Subscript"],
    "editor.sup": ["上标","上標","上付き文字","Superscript"],
    "editor.size": ["字体大小设置","字型大小","文字サイズ","Font size"],
    "editor.clear": ["清除选中文本的格式","清除所選文字的格式","選択範囲の書式をクリア","Clear formatting from selection"],
    "editor.quoteText": ["在此输入引用内容","在此輸入引用內容","引用文を入力","Enter quote here"],
    "editor.codeText": ["在此输入代码","在此輸入程式碼","コードを入力","Enter code here"],
    "editor.sellText": ["在此输入出售内容","在此輸入付費內容","有料コンテンツを入力","Enter paid content here"],
    "editor.hideText": ["在此输入隐藏内容","在此輸入隱藏內容","非表示にする内容を入力","Enter hidden content here"],
    "editor.linkUrl": ["请输入要插入的 URL","請輸入要插入的網址","リンク先の URL を入力してください。","Enter the link URL."],
    "editor.linkText": ["请输入链接文字。留空将显示 URL。","請輸入連結文字，留空會顯示網址。","表示するテキストを入力してください。空欄の場合は URL を表示します。","Enter the link text. Leave it blank to display the URL."],
    "editor.selectedUrl": ["请输入链接地址。留空将使用选中的文字作为地址。","請輸入連結網址，留空會使用所選文字作為網址。","リンク先の URL を入力してください。空欄の場合は選択した文字列を URL として使います。","Enter the link URL. Leave it blank to use the selected text as the URL."],
    "editor.imageUrl": ["请输入图片 URL","請輸入圖片網址","画像の URL を入力してください。","Enter the image URL."],
    "editor.audioUrl": ["请输入音频直链或网易云音乐单曲地址。","請輸入音訊直連網址或網易雲音樂單曲網址。","音声ファイルの直接 URL または網易雲音楽の楽曲 URL を入力してください。","Enter a direct audio URL or a NetEase Cloud Music track URL."],
    "editor.videoUrl": ["请输入视频直链或 YouTube 视频地址。","請輸入影片直連網址或 YouTube 影片網址。","動画ファイルの直接 URL または YouTube の動画 URL を入力してください。","Enter a direct video URL or a YouTube video URL."],
    "editor.audioFallback": ["[你的浏览器不支持音频播放]","[你的瀏覽器不支援音訊播放]","[このブラウザーでは音声を再生できません]","[Your browser does not support audio playback]"],
    "editor.videoFallback": ["[你的浏览器不支持视频播放]","[你的瀏覽器不支援影片播放]","[このブラウザーでは動画を再生できません]","[Your browser does not support video playback]"],
    "editor.native": ["当前页面已有可视化编辑器，请使用页面自带的编辑器。","此頁面已有視覺化編輯器，請使用頁面內建的編輯器。","このページではサイト標準のビジュアルエディターをお使いください。","This page already has a visual editor. Use the site’s built-in editor."],
    "menu.acfunTitle": ["AC娘","AC 娘","AC娘","AC Girl"],
    "menu.acfunDesc": ["AC娘表情贴纸，属于AcSmileList，AC娘。","AcSmileList 系列的 AC 娘貼圖。","AcSmileList シリーズのAC娘スタンプ。","AC Girl stickers from the AcSmileList collection."],
    "menu.s1Title": ["S1","S1","S1","S1"],
    "menu.s1Desc": ["华语第三动漫高手论坛S1的麻将脸表情包喵~","來自 S1 論壇的麻將臉貼圖，喵～","S1掲示板の麻雀牌フェイスだにゃ～","Mahjong tile faces from the S1 forum, meow!"],
    "menu.akarinTitle": ["阿卡林","阿卡林","アッカリーン","Akkarin"],
    "menu.akarinDesc": ["《摇曳百合》的阿卡林的表情包~","《輕鬆百合》的阿卡林貼圖～","『ゆるゆり』のあかりのスタンプだよ～","Akari stickers from YuruYuri."],
    "menu.xiaoBTitle": ["小B","小 B","小B","Xiao B"],
    "menu.xiaoBDesc": ["小B是画师林大B练习用的看板娘，最初是在sosg论坛上出现~","小 B 是繪師林大 B 練習時創作的看板娘，最早出現在 SOSG 論壇。","小Bはイラストレーターの林大Bが練習で描いた看板娘。初登場はSOSG掲示板です。","Xiao B first appeared on the SOSG forum. Artist Lin Da B created this mascot as a drawing exercise."],
    "menu.weitbTitle": ["微博贴吧","微博與貼吧","微博・百度ティエバ","Weibo & Tieba"],
    "menu.weitbDesc": ["微博贴吧表情包","微博與百度貼吧的貼圖。","微博と百度ティエバのスタンプ。","Stickers from Weibo and Baidu Tieba."],
    "menu.siameseTitle": ["小红豆","小紅豆","シャム猫のあずき","Little Red Bean"],
    "menu.siameseDesc": ["暹罗猫小红豆，世界，就是绕着猫打转！","暹羅貓小紅豆，世界就是繞著貓打轉！","シャム猫のあずき。世界は猫を中心に回ってる！","Little Red Bean the Siamese cat. The world revolves around cats!"],
    "menu.loveLiveTitle": ["LL","LL","ラブライブ！","Love Live!"],
    "menu.loveLiveDesc": ["Lovelive表情贴纸~","Love Live! 貼圖～","ラブライブ！のスタンプ。","Love Live! stickers."],
    "menu.revueTitle": ["少歌","少歌","スタァライト","Revue Starlight"],
    "menu.revueDesc": ["少女☆歌剧。去吧，两人一起，摘下那颗星。","少女☆歌劇，兩個人一起去摘下那顆星吧。","少女☆歌劇 レヴュースタァライト。二人であの星をつかもう。","Revue Starlight. Let’s reach for that star together."],
    "menu.rediveTitle": ["PCR","公主連結","プリコネR","Princess Connect!"],
    "menu.rediveDesc": ["公主连结Re:Dive。いま、新たな冒険の幕が上がる——","超異域公主連結☆Re:Dive。嶄新的冒險即將揭開序幕——","プリンセスコネクト！Re:Dive。いま、新たな冒険の幕が上がる——","Princess Connect! Re:Dive. The curtain rises on a new adventure."],
    "menu.bandoriTitle": ["邦邦","邦邦","バンドリ！","BanG Dream!"],
    "menu.bandoriDesc": ["BanG Dream！噜~ キラキラ☆ドキドキ~ ふえぇ~","BanG Dream！嚕～閃閃發亮☆心跳加速～嗚欸～","バンドリ！る～♪ キラキラ☆ドキドキ～ ふえぇ～","BanG Dream! Sparkling stars and racing hearts!"],
    "menu.penguin": ["小企鹅","小企鵝","ペンギン","Penguins"],
    "menu.penguinDesc": ["KF论坛的小企鹅表情","KF 論壇的小企鵝貼圖","KF掲示板のペンギンスタンプ","Penguin stickers from the KF forum"],
    "menu.shortcuts": ["快捷","常用","ショートカット","Shortcuts"],
    "menu.bbcode": ["BBCode","BBCode","BBCode","BBCode"],
    "menu.bbcodeDesc": ["发帖实用BBcode","發文常用的 BBCode","投稿に便利なBBCode","Common BBCode tags for posts"],
    "menu.markdownDesc": ["用 Markdown 编辑，提交时自动转成 BBCode。","使用 Markdown 編輯，送出時自動轉為 BBCode。","Markdown で編集し、投稿時に BBCode に自動変換します。","Write in Markdown and submit as BBCode."],
    "menu.random": ["随机","隨機","ランダム","Random"],
    "menu.randomDesc": ["从随机表情贴纸池里随机抽取表情贴纸！","從貼圖庫隨機挑選貼圖！","スタンプをランダムにピックアップ！","A random selection of stickers from the collection."],
    "menu.custom": ["我的贴纸","我的貼圖","マイスタンプ","My stickers"],
    "menu.customDesc": ["你自己新增的表情贴纸都在这里！","你新增的貼圖都在這裡！","自分で追加したスタンプがここに集まります。","All the stickers you’ve added."],
    "menu.kaomoji": ["颜文字","顏文字","顔文字","Kaomoji"],
    "menu.sell": ["出售贴sell=售价","付費文章（sell=售價）","有料投稿（sell=価格）","Paid post (sell=price)"],
    "menu.quote": ["引用","引用","引用","Quote"],
    "menu.blackout": ["隐藏(黑条)","隱藏文字（黑條）","黒塗り","Blackout"],
    "menu.hideKf": ["隐藏hide=神秘等级","隱藏（hide=神祕等級）","非表示（hide=神秘レベル）","Hide (hide=Mystery level)"],
    "menu.hide": ["隐藏(hide=)","隱藏（hide=）","非表示（hide=）","Hide (hide=)"],
    "menu.insertCode": ["插入代码","插入程式碼","コードを挿入","Insert code"],
    "menu.strike": ["删除线","刪除線","取り消し線","Strikethrough"],
    "menu.flyKf": ["跑马灯","跑馬燈","スクロール文字","Scrolling text"],
    "menu.fly": ["Fly","跑馬燈","スクロール文字","Scrolling text"],
    "menu.textColor": ["文字颜色","文字顏色","文字色","Text color"],
    "menu.bold": ["粗体","粗體","太字","Bold"],
    "menu.underline": ["下划线","底線","下線","Underline"],
    "menu.italic": ["斜体","斜體","斜体","Italic"],
    "menu.rule": ["水平线","水平線","水平線","Horizontal rule"],
    "menu.background": ["背景色","背景色","背景色","Background color"],
    "menu.insertLink": ["插入链接","插入連結","リンクを挿入","Insert link"],
    "menu.insertImage": ["插入图片","插入圖片","画像を挿入","Insert image"],
    "menu.insertLinkedImage": ["插入超链接图片","插入附連結的圖片","リンク付き画像を挿入","Insert linked image"],
    "menu.tableKf": ["插入表格","插入表格","表を挿入","Insert table"],
    "menu.table": ["插入表格框","插入表格框架","表の枠を挿入","Insert table structure"],
    "menu.row": ["插入表格行","插入表格列","表に行を挿入","Insert table row"],
    "menu.cell": ["插入表格列","插入儲存格","表にセルを挿入","Insert table cell"],
    "menu.left": ["左对齐","靠左對齊","左揃え","Align left"],
    "menu.center": ["居中","置中","中央揃え","Center"],
    "menu.right": ["右对齐","靠右對齊","右揃え","Align right"],
    "menu.audio": ["插入音频","插入音訊","音声を挿入","Insert audio"],
    "menu.videoKf": ["插入视频","插入影片","動画を挿入","Insert video"],
    "menu.email": ["Email","電子郵件","メールアドレス","Email"],
    "menu.list": ["插入列表","插入清單","リストを挿入","Insert list"],
    "menu.signature": ["签名档[实验性功能]","簽名檔［實驗功能］","署名（試験機能）","Signature (experimental)"],
    "menu.caption": ["自定义表情配文字","自訂貼圖加文字","文字付きカスタムスタンプ","Custom sticker with caption"],
    "menu.flashAudio": ["插入flash音频","插入 Flash 音訊","Flash音声を挿入","Insert Flash audio"],
    "menu.video": ["插入视频[video]","插入影片 [video]","動画を挿入 [video]","Insert video [video]"],
    "menu.media": ["插入视频[media]","插入影片 [media]","動画を挿入 [media]","Insert video [media]"],
    "menu.flash": ["插入flash","插入 Flash","Flashを挿入","Insert Flash"],
    "menu.font": ["字体","字型","フォント","Font"],
    "menu.collapse": ["nga折叠内容","NGA 摺疊內容","NGA 折りたたみ","NGA collapsible section"],
    "menu.dice": ["ngaRoll点","NGA 擲骰","NGA ダイスロール","NGA dice roll"],
    "menu.mention": ["nga@用户","NGA 提及使用者","NGA メンション","NGA mention"],
    "menu.spoiler": ["U2折叠内容","U2 摺疊內容","U2 折りたたみ","U2 spoiler"],
    "menu.mediaInfo": ["U2媒体信息","U2 媒體資訊","U2 メディア情報","U2 media info"],
    "menu.divider": ["分割线","分隔線","区切り線","Divider"],
    "menu.code": ["代码","程式碼","コード","Code"],
    "menu.link": ["链接","連結","リンク","Link"],
    "menu.image": ["图片","圖片","画像","Image"],
    "menu.heading": ["标题","標題","見出し","Heading"],
    "menu.typeHere": ["在此输入","在此輸入","ここに入力","Type here"],
    "menu.signatureText": ["这里是签名档内容，可以随意修改，支持bbcode，实验性功能，喵拉手机版不显示，编辑帖子后如果有修改说明会导致喵拉手机版重复显示两次内容。","請在這裡輸入簽名檔，可自由編輯並使用 BBCode。這是實驗功能，喵拉手機版不會顯示簽名檔。編輯文章時若填寫修改說明，手機版可能會重複顯示內容。","ここに署名を入力してください。自由に編集でき、BBCodeも使えます。試験機能のため、喵拉のモバイル版では署名が表示されません。投稿の編集時に変更理由を入力すると、モバイル版で内容が二重に表示されることがあります。","Edit this signature as you like. BBCode is supported. This experimental feature does not show signatures on Miaola mobile. Adding a reason for an edit may cause the content to appear twice on mobile."],
    "menu.imageUrl": ["此处替换为自定义图片url","請換成自訂圖片的網址","ここに画像のURLを入力","Replace with your image URL"],
    "menu.captionText": ["在此输入自定义文字","在此輸入自訂文字","ここにキャプションを入力","Enter your caption here"],
    "menu.fontName": ["字体名","字型名稱","フォント名","Font name"],
    "menu.text": ["文字","文字","テキスト","Text"],
    "menu.hiddenText": ["需要折叠的内容","要摺疊的內容","折りたたむ内容","Content to collapse"],
    "menu.floorCount": ["楼层数","樓層數","レス数","post count"],
    "menu.username": ["用户名","使用者名稱","ユーザー名","username"],
    "menu.userId": ["用户ID","使用者 ID","ユーザーID","user ID"],
    "menu.or": ["or","或"," または "," or "],
    "menu.spoilerTitle": ["折叠内容","摺疊內容","折りたたみ","Spoiler"],
    "dialog.emptyStickers": ["还没有自定义贴纸。","目前沒有自訂貼圖。","カスタムスタンプはありません。","You have no custom stickers."],
    "dialog.indexRange": ["请输入 1 到 {count} 之间的整数序号。","請輸入 1 到 {count} 之間的整數編號。","1 から {count} までの整数を入力してください。","Enter a whole number from 1 to {count}."],
    "dialog.addStickers": ["每行粘贴一个图片链接，也可以用逗号分隔。","每行貼上一個圖片連結，也可以用逗號分隔。","1 行に 1 件の URL を貼り付けてください。カンマや読点でも区切れます。","Paste one image URL per line, or separate them with commas."],
    "dialog.invalidUrl": ["请检查图片地址，支持 PNG、JPG、GIF、WebP、BMP 和 TIF。","請檢查圖片網址，支援 PNG、JPG、GIF、WebP、BMP 和 TIF。","画像の URL を確認してください。PNG、JPG、GIF、WebP、BMP、TIF に対応しています。","Check each image URL. Supported formats include PNG, JPG, GIF, WebP, BMP and TIF."],
    "dialog.replacementUrl": ["新图片地址","新圖片網址","新しい画像の URL","New image URL"],
    "dialog.confirmReplace": ["将替换第 {number} 张贴纸，其他贴纸顺序不变。","將替換第 {number} 張貼圖，其他貼圖的順序不變。","{number} 番のスタンプを差し替えます。ほかのスタンプの順序は変わりません。","Replace sticker number {number}? The other stickers will stay in order."],
    "dialog.confirmClear": ["将清空全部 {count} 张自定义贴纸，无法撤销。确定继续吗？","將清空全部 {count} 張自訂貼圖，且無法復原。確定要繼續嗎？","自分のスタンプ {count} 枚をすべて削除します。元に戻せません。続けますか？","Delete all {count} custom stickers? This cannot be undone."],
    "dialog.cleared": ["已清空自定义贴纸","已刪除所有自訂貼圖。","すべてのカスタムスタンプを削除しました。","All custom stickers have been deleted."],
    "dialog.confirmDelete": ["确定删除第 {number} 张自定义贴纸吗？","確定刪除第 {number} 張自訂貼圖嗎？","{number} 番のスタンプを削除しますか？","Delete custom sticker number {number}?"],
    "dialog.quickLogin": ["检测到已在其他网站登录云同步账号，是否使用快速登录？","你已在其他網站登入雲端同步帳號。要使用相同帳號快速登入嗎？","別のサイトでクラウド同期にログイン済みです。同じアカウントでクイックログインしますか？","You’re signed in to Cloud sync on another site. Use the same account to sign in here?"],
    "dialog.username": ["用户名","使用者名稱","ユーザー名","Username"],
    "dialog.password": ["密码","密碼","パスワード","Password"],
    "dialog.invalidLogin": ["用户名或密码不正确，请检查后重试。","使用者名稱或密碼有誤，請檢查後再試。","ユーザー名またはパスワードが正しくありません。入力内容をご確認ください。","Incorrect username or password. Check your details and try again."],
    "dialog.loginError": ["登录失败。","登入失敗。","ログインできませんでした。","Sign-in failed."],
    "dialog.passwordLength": ["请输入 6 至 20 个字符的密码。","密碼長度須為 6 到 20 個字元。","パスワードは 6～20 文字で入力してください。","Your password must be 6–20 characters long."],
    "dialog.loginNameLength": ["用户名长度应为 1 至 50 个字符。","使用者名稱長度須為 1 到 50 個字元。","ユーザー名は 1～50 文字で入力してください。","Your username must be 1–50 characters long."],
    "dialog.registerName": ["请输入 1 至 20 个字符，可使用英文字母、数字和 @、_ 等符号。","請輸入 1 到 20 個字元，可使用英文字母、數字和 @、_ 等符號。","英数字と一部の記号（@ や _ など）を使い、1～20 文字で入力してください。","Use 1–20 characters. Letters, numbers and some symbols such as @ and _ are supported."],
    "dialog.registerPassword": ["请输入 6 至 20 个字符，可使用英文字母、数字和 @、_ 等符号。","請輸入 6 到 20 個字元，可使用英文字母、數字和 @、_ 等符號。","英数字と一部の記号（@ や _ など）を使い、6～20 文字で入力してください。","Use 6–20 characters. Letters, numbers and some symbols such as @ and _ are supported."],
    "dialog.confirmPassword": ["确认密码","確認密碼","パスワード（確認）","Confirm password"],
    "dialog.linkImageAccount": ["要绑定图床账号吗？暂不绑定时，图片将以游客身份上传。","要連結圖床帳號嗎？尚未連結時，圖片會以訪客身分上傳。","画像サービスと連携しますか？連携しない場合はゲストとして画像をアップロードします。","Link an image hosting account? Otherwise, images will be uploaded as a guest."],
    "dialog.registerError": ["注册失败。","註冊失敗。","アカウントを登録できませんでした。","Registration failed."],
    "dialog.passwordMismatch": ["两次输入的密码不一致，请重新确认。","兩次輸入的密碼不一致，請再次確認。","パスワードが一致しません。もう一度ご確認ください。","The passwords do not match. Try again."],
    "dialog.registerNameLength": ["用户名长度应为 1 至 20 个字符。","使用者名稱長度須為 1 到 20 個字元。","ユーザー名は 1～20 文字で入力してください。","Your username must be 1–20 characters long."],
    "dialog.verifyAccount": ["请先完成云同步账号验证。","請先完成雲端同步帳號驗證。","先にクラウド同期アカウントの認証を完了してください。","Verify your Cloud sync account first."],
    "dialog.checkLinkError": ["无法检查图床绑定状态。","無法確認圖床連結狀態。","画像サービスの連携状況を確認できませんでした。","Could not check the image hosting connection."],
    "dialog.linkActive": ["图床账号已绑定，上传图片时将使用该账号。","已連結圖床帳號，上傳圖片時會使用該帳號。","画像サービスは連携済みです。画像のアップロードには連携したアカウントを使用します。","Image host linked. Uploads will use your linked account."],
    "dialog.imageEmail": ["图床账号邮箱","圖片託管服務帳號的電子郵件地址","画像ホスティングサービスのメールアドレス","Image hosting account email address"],
    "dialog.imagePassword": ["图床账号密码","圖片託管服務帳號的密碼","画像ホスティングサービスのパスワード","Image hosting account password"],
    "dialog.linkError": ["图床账号绑定失败。","圖床帳號連結失敗。","画像サービスを連携できませんでした。","Could not link the image host."],
    "dialog.linkSuccess": ["已绑定图床账号！","已連結圖片託管服務帳號。","画像ホスティングサービスのアカウントを連携しました。","Image hosting account linked."],
    "dialog.backupMissing": ["当前没有恢复前的备份。","目前沒有還原前的備份。","復元前のバックアップがありません。","No backup from before the last restore is available."],
    "dialog.backupInvalid": ["备份数据异常，已保留当前贴纸。","備份資料異常，已保留目前的貼圖。","バックアップデータに問題があるため、現在のスタンプをそのまま残しました。","The backup is invalid. Your current stickers are unchanged."],
    "dialog.confirmUndo": ["确定撤销上次恢复吗？将用备份中的 {count} 张贴纸替换当前列表，恢复后的修改也会丢失。","確定要復原上次還原嗎？備份中的 {count} 張貼圖會取代目前的清單，還原後所做的變更也會遺失。","前回の復元を取り消しますか？現在のリストがバックアップ内のスタンプ {count} 個に置き換わり、復元後の変更は失われます。","Undo the last restore? Your current stickers will be replaced with the ones in the backup ({count} total). Any changes since the restore will be lost."],
    "dialog.undoFailed": ["写入失败，已保留当前贴纸和备份。","寫入失敗，已保留目前的貼圖和備份。","書き込みに失敗しました。現在のスタンプとバックアップはそのまま残っています。","Couldn’t save the changes. Your current stickers and backup are unchanged."],
    "dialog.waitUpload": ["请等待账号验证完成或重新登录后再上传。","請等候帳號驗證完成，或重新登入後再上傳。","アカウントの認証が完了するまで待つか、再度ログインしてからアップロードしてください。","Wait for account verification to finish or sign in again before uploading."],
    "dialog.uploadEmpty": ["本地没有可上传的贴纸，云端数据未更改。","本機沒有可上傳的貼圖，雲端資料未變更。","アップロードするスタンプがありません。クラウドのデータは変更されていません。","There are no local stickers to upload. Your cloud backup is unchanged."],
    "dialog.confirmUpload": ["确定将本地的 {count} 张贴纸同步到云端吗？这会覆盖云端数据。","確定要將本機的 {count} 張貼圖同步到雲端嗎？這會覆寫雲端資料。","ローカルのスタンプ {count} 個をクラウドにアップロードしますか？クラウドのデータは上書きされます。","Upload your local stickers ({count} total) to the cloud? This will overwrite your cloud data."],
    "dialog.syncError": ["无法上传贴纸到云端。","無法將貼圖上傳至雲端。","スタンプをクラウドに保存できませんでした。","Could not upload stickers to the cloud."],
    "dialog.waitRestore": ["请等待账号验证完成或重新登录后再恢复。","請等候帳號驗證完成，或重新登入後再還原。","アカウントの認証が完了するまで待つか、再度ログインしてから復元してください。","Wait for account verification to finish or sign in again before restoring."],
    "dialog.invalidCloud": ["云端贴纸为空或格式异常，已保留本地数据。","雲端貼圖清單為空或格式有誤，已保留本機資料。","クラウドのスタンプリストが空か、形式が正しくありません。ローカルのデータは変更していません。","The cloud sticker list is empty or invalid. Your local data is unchanged."],
    "dialog.alreadySynced": ["本地贴纸与云端一致，无需恢复。","本機和雲端的貼圖相同，無須還原。","ローカルとクラウドのスタンプが一致しているため、復元は不要です。","Your local stickers already match the cloud list. No restore is needed."],
    "dialog.confirmAccountRestore": ["确定用云端的 {count} 张贴纸覆盖同账号各论坛的列表吗？将保留一份恢复前的备份。","確定要用雲端的 {count} 張貼圖覆寫所有使用此帳號的論壇貼圖清單嗎？系統會先保留一份備份。","同じアカウントで利用しているすべての掲示板のスタンプリストを、クラウドのスタンプ {count} 個で上書きしますか？復元前にバックアップを保存します。","Replace the sticker list on every forum using this account with the stickers in the cloud ({count} total)? A backup will be saved first."],
    "dialog.confirmLocalRestore": ["确定用云端的 {count} 张贴纸覆盖本地列表吗？将保留一份恢复前的备份。","確定要用雲端的 {count} 張貼圖覆寫本機清單嗎？系統會先保留一份備份。","ローカルのリストをクラウドのスタンプ {count} 個で上書きしますか？復元前にバックアップを保存します。","Replace your local list with the stickers in the cloud ({count} total)? A backup will be saved first."],
    "dialog.restoreConflict": ["账号或本地贴纸已发生变化，请重新恢复。","帳號或本機貼圖已變更，請重新執行還原。","アカウントまたはローカルのスタンプが変更されました。もう一度復元してください。","Your account or local stickers have changed. Please try restoring again."],
    "dialog.restoreFailed": ["备份或写入失败，已保留本地贴纸。请检查浏览器存储空间。","備份或寫入失敗，已保留本機貼圖。請檢查瀏覽器的儲存空間。","バックアップまたは書き込みに失敗しました。ローカルのスタンプはそのまま残っています。ブラウザーの空き容量を確認してください。","Couldn’t back up or save the stickers. Your local stickers are unchanged. Check your browser’s available storage."],
    "dialog.restoreSuccess": ["恢复完成。如需回退，请在「云同步」中点击「撤销上次恢复」。","還原完成。如需復原，請在「雲端同步」中點選「復原上次還原」。","復元が完了しました。元に戻すには、「クラウド同期」で「前回の復元を取り消す」を選んでください。","Restore complete. To undo it, open “Cloud sync” and select “Undo last restore”."],
    "dialog.noOnlinePacks": ["尚未选择在线贴纸组。","尚未選取線上貼圖組。","オンラインのスタンプセットが選択されていません。","No online sticker packs are selected."],
    "dialog.packsUpdated": ["在线贴纸组已刷新。","已重新整理線上貼圖組。","オンラインのスタンプセットを更新しました。","Online sticker packs refreshed."],
    "dialog.multipleEditors": ["请先点一下要插入图片的编辑框，再点击看板娘上传。","請先點選要插入圖片的編輯框，再點選看板娘上傳。","画像を挿入する入力欄を選んでから、看板娘をクリックしてアップロードしてください。","Select the editor where you want the image, then click the mascot to upload."],
    "dialog.firstUse": ["贴纸工具已就绪。点工具栏上的齿轮可打开个性设置。","貼圖工具已就緒。點選工具列上的齒輪即可開啟偏好設定。","スタンプの準備ができました。歯車アイコンから設定を開けます。","Stickers are ready. Use the gear on the toolbar to open settings."],
    "dialog.firstPacks": ["从「全部分组」查找贴纸或打开商店。","從「所有群組」尋找貼圖或開啟商店。","「セット一覧」からスタンプを検索したり、ショップを開いたりできます。","Find stickers or open the shop in All packs."],
    "shop.title": ["贴纸商店","貼圖商店","スタンプショップ","Sticker shop"],
    "shop.submitTitle": ["投稿贴纸组","投稿貼圖組","スタンプセットの投稿","Submit a sticker pack"],
    "shop.close": ["关闭","關閉","閉じる","Close"],
    "shop.terms": ["服务条款","服務條款","利用規約","Terms of service"],
    "shop.privacy": ["隐私政策","隱私權政策","プライバシーポリシー","Privacy policy"],
    "shop.faq": ["常见问题","常見問題","よくある質問","FAQ"],
    "shop.format": ["贴纸组数据格式示例","貼圖組資料格式範例","スタンプセットのデータ形式の例","Example sticker pack data"],
    "shop.exampleDescription": ["将鼠标移到组名上时显示的说明","滑鼠移到群組名稱上時顯示的說明","セット名にカーソルを合わせると表示される説明","Description shown when you hover over the pack name"],
    "shop.exampleName": ["示例贴纸组","範例貼圖組","サンプルスタンプ","Sample pack"],
    "shop.uploadHint": ["已登录。可在此上传不超过 {limit} 的贴纸组压缩包，然后复制下方返回的结果。","已登入。你可以在這裡上傳不超過 {limit} 的貼圖組壓縮檔，再複製下方顯示的結果。","ログイン済みです。ここで {limit} 以下のスタンプセットの圧縮ファイルをアップロードし、下に表示される結果をコピーできます。","You’re signed in. Upload a sticker pack archive of up to {limit}, then copy the result below."],
    "shop.signInHint": ["登录后即可在这里上传贴纸组压缩包并复制上传结果。","登入後即可在這裡上傳貼圖組壓縮檔並複製上傳結果。","ログインすると、ここでスタンプセットの圧縮ファイルをアップロードし、結果をコピーできます。","Sign in to upload your sticker pack archive here and copy the result."],
    "shop.chooseFile": ["选择文件","選擇檔案","ファイルを選択","Choose file"],
    "shop.noFile": ["未选择文件","尚未選擇檔案","ファイル未選択","No file selected"],
    "shop.upload": ["上传压缩包","上傳壓縮檔","圧縮ファイルをアップロード","Upload archive"],
    "shop.result": ["上传结果","上傳結果","アップロード結果","Upload result"],
    "shop.email": ["请填写以下信息，发送邮件至 {email}。","請填妥以下資訊，寄至 {email}。","以下の項目を記入し、{email} 宛てにメールでお送りください。","Email the following details to {email}."],
    "shop.name": ["名称","名稱","セット名","Pack name"],
    "shop.nameHint": ["商店中显示的完整名称","在商店顯示的完整名稱","ショップに表示する正式名称","Full name to display in the shop"],
    "shop.author": ["作者","作者","作者名","Creator"],
    "shop.authorHint": ["贴纸组作者的名字","貼圖組作者的名字","スタンプの作者の名前","Name of the person who created the stickers"],
    "shop.description": ["说明","說明","説明","Description"],
    "shop.shortName": ["菜单标题","選單標題","メニューの表示名","Menu label"],
    "shop.shortNameHint": ["启用后显示的简称，例如 S1","啟用後顯示的簡稱，例如 S1","有効にしたときに表示する短い名前（例：S1）","Short name to show when the pack is enabled, such as S1"],
    "shop.cover": ["封面","封面","カバー画像","Cover image"],
    "shop.coverHint": ["附上商店封面图片，或提供图片链接。建议使用邮件附件。","請附上商店封面圖片或提供圖片網址。建議使用郵件附件。","ショップのカバー画像をメールに添付するか、画像の URL を記入してください。添付をおすすめします。","Attach the cover image for the shop or provide its URL. An attachment is preferred."],
    "shop.archive": ["贴纸组文件","貼圖組檔案","スタンプセットのファイル","Sticker pack file"],
    "shop.archiveHint": ["建议随邮件附上压缩包，也可以提供下载链接。已登录的用户可在此页面上传压缩包并复制上传结果。","建議將壓縮檔附在郵件中，也可以提供下載連結。登入後可在此頁面上傳壓縮檔並複製上傳結果。","圧縮ファイルをメールに添付するか、ダウンロード用の URL を記入してください。ログイン後はこのページでアップロードし、結果をコピーすることもできます。","Attach the archive to your email if possible, or include a download link. If you’re signed in, you can upload the archive here and copy the result."],
    "shop.enable": ["启用后，这组贴纸会出现在回复框的贴纸栏中。","啟用後，這組貼圖會出現在回覆框的貼圖列中。","有効にすると返信欄のスタンプバーに表示されます。","This pack will appear in your reply toolbar."],
    "shop.disable": ["停用后，这组贴纸会从贴纸栏移除，随时可以重新启用。","停用後，這組貼圖會從貼圖列移除，隨時可重新啟用。","スタンプバーから外します。いつでも再度有効にできます。","This pack will leave your toolbar. You can enable it again anytime."],
    "shop.loadError": ["无法加载贴纸商店。","無法載入貼圖商店。","スタンプショップを読み込めませんでした。","Could not load the sticker shop."],
    "shop.first": ["首页","第一頁","最初のページ","First"],
    "shop.previous": ["上一页","上一頁","前へ","Previous"],
    "shop.next": ["下一页","下一頁","次へ","Next"],
    "shop.last": ["末页","最後一頁","最後のページ","Last"],
    "editor.invalidUrl": ["请输入有效的 HTTP 或 HTTPS 地址。邮件链接可使用 mailto:。","請輸入有效的 HTTP 或 HTTPS 網址。電子郵件連結可使用 mailto:。","有効な HTTP または HTTPS の URL を入力してください。メールには mailto: も使えます。","Enter a valid HTTP or HTTPS URL. Use mailto: for email links."],
    "convert.preview": ["BBCode 预览","BBCode 預覽","BBCode プレビュー","BBCode preview"],
    "convert.output": ["将提交的源码","即將送出的原始碼","送信するソース","Source sent to the forum"],
    "convert.hint": ["下方输入 Markdown，发帖时提交 BBCode。切回「纯文本」可直接修改转换结果。","在下方輸入 Markdown，送出時會轉為 BBCode。切回「純文字」即可編輯轉換結果。","下の欄に Markdown を入力すると、BBCode で投稿されます。「テキスト」に戻すと変換結果を編集できます。","Write in Markdown below. The forum receives BBCode. Switch to Text to edit the converted code."],
    "convert.restore": ["还原 Markdown 原文","還原 Markdown 原文","Markdown 原文に戻す","Restore original Markdown"],
    "convert.failed": ["转换失败，已暂停提交。请检查内容或还原 Markdown 原文。","轉換失敗，已暫停送出。請檢查內容或還原 Markdown 原文。","変換できないため送信を停止しました。内容を確認するか Markdown 原文に戻してください。","Conversion failed. Submission is paused. Check the text or restore the original Markdown."],
    "convert.codeEnd": ["代码中含有 [/code]，会提前结束论坛代码块。请修改原文后再提交。","程式碼內含 [/code]，會提早結束論壇的程式碼區塊。請先修改原文。","コード内の [/code] でブロックが終了します。投稿前に原文を修正してください。","The text [/code] would end the forum’s code block early. Edit it before submitting."],
    "ui.cancel": ["取消","取消","キャンセル","Cancel"],
    "ui.retry": ["重新加载","重新載入","再読み込み","Retry"],
    "ui.loading": ["正在加载…","正在載入…","読み込み中…","Loading…"],
    "ui.changed": ["内容已经更新，请重新打开后再操作。","內容已更新，請重新開啟後再操作。","内容が更新されました。開き直してから操作してください。","The data has changed. Reopen this window and try again."],
    "shop.browse": ["全部贴纸组","全部貼圖組","すべて","All packs"],
    "shop.enabled": ["已启用","已啟用","有効","Enabled"],
    "shop.pages": ["贴纸组分页","貼圖組分頁","ページ移動","Pack pages"],
    "shop.page": ["第 {page} 页，共 {pages} 页","第 {page} 頁，共 {pages} 頁","{page} / {pages} ページ","Page {page} of {pages}"],
    "shop.count": ["{count} 张","{count} 張","{count} 枚","{count} stickers"],
    "shop.results": ["共 {count} 组","共 {count} 組","{count} セット","{count} packs"],
    "shop.searchPage": ["搜索本页贴纸组或 ID","搜尋本頁貼圖組或 ID","このページを検索","Search this page"],
    "shop.searchEnabled": ["搜索已启用的贴纸组","搜尋已啟用的貼圖組","有効なセットを検索","Search enabled packs"],
    "shop.details": ["贴纸组详情","貼圖組詳情","スタンプセットの詳細","Pack details"],
    "shop.samples": ["贴纸预览","貼圖預覽","スタンプのプレビュー","Sticker preview"],
    "shop.noMatch": ["没有匹配的贴纸组，换个关键词试试。","找不到符合的貼圖組，請換個關鍵字試試。","一致するセットがありません。別のキーワードをお試しください。","No matching packs. Try a different search."],
    "shop.empty": ["商店里暂时没有贴纸组。","商店裡暫時沒有貼圖組。","現在、ショップにセットはありません。","No packs are available in the shop yet."],
    "shop.noneEnabled": ["还没有启用的贴纸组。可以在「全部贴纸组」中挑选。","尚未啟用任何貼圖組。可從「全部貼圖組」中選取。","有効なセットはありません。「すべて」から追加できます。","No packs enabled yet. Browse All packs to add one."],
    "shop.invalidList": ["无法读取这一页的贴纸组。","無法讀取這一頁的貼圖組。","このページのセットを読み込めません。","The packs on this page could not be read."],
    "shop.add": ["启用贴纸组","啟用貼圖組","有効にする","Enable pack"],
    "shop.remove": ["停用贴纸组","停用貼圖組","無効にする","Disable pack"],
    "shop.added": ["已启用「{name}」","已啟用「{name}」","「{name}」を有効にしました","Enabled “{name}”"],
    "shop.removed": ["已停用「{name}」","已停用「{name}」","「{name}」を無効にしました","Disabled “{name}”"],
    "shop.fileSize": ["请选择不超过 50 MB 的压缩包。","請選擇不超過 50 MB 的壓縮檔。","50 MB 以下の圧縮ファイルを選んでください。","Choose an archive of 50 MB or less."],
    "ui.insert": ["插入","插入","挿入","Insert"],
    "ui.resetQuestion": ["将重置偏好设置、通用和各网站的外观、在线贴纸组及看板位置。我的贴纸和已选本地组会保留。","將重設偏好設定、通用與各網站的外觀、線上貼圖組及看板娘位置。我的貼圖和已選的本機貼圖組會保留。","共通とサイト別の外観、その他の設定、オンラインセット、看板娘の位置をリセットします。マイスタンプと選択済みのローカルセットは保持されます。","Reset preferences, default and site themes, online packs and the mascot position? Your stickers and local pack choices are kept."],
    "ui.resetAction": ["确认重置","確認重設","リセット","Reset"],
    "library.urls": ["贴纸图片地址","貼圖網址","スタンプ画像の URL","Sticker image URLs"],
    "library.index": ["序号","編號","番号","Number"],
    "library.clear": ["清空全部","全部清空","すべて削除","Delete all"],
    "library.remove": ["删除所选","刪除所選","削除","Delete selected"],
    "library.replace": ["替换贴纸","替換貼圖","差し替える","Replace sticker"],
    "library.added": ["已添加 {count} 张贴纸","已新增 {count} 張貼圖","スタンプを {count} 枚追加しました","Stickers added · {count}"],
    "library.copy": ["复制链接","複製連結","URL をコピー","Copy links"],
    "library.copied": ["已复制到剪贴板","已複製到剪貼簿","クリップボードにコピーしました","Copied to clipboard"],
    "library.manualCopy": ["无法自动复制。已选中全部链接，请手动复制。","無法自動複製。已選取所有連結，請手動複製。","自動でコピーできませんでした。選択中の URL を手動でコピーしてください。","Copying was blocked. All the links are selected for you to copy manually."],
    "library.writeFailed": ["贴纸未保存，请检查存储空间后重试。","無法儲存貼圖，請檢查儲存空間後再試。","保存できませんでした。空き容量を確認して再度お試しください。","Could not save your stickers. Check the available storage and try again."],
    "account.quick": ["快速登录","快速登入","クイックログイン","Quick sign-in"],
    "account.other": ["使用其他账号","使用其他帳號","別のアカウント","Use another account"],
    "account.logoutQuestion": ["确定退出本站的云同步账号吗？","確定登出本站的雲端同步帳號嗎？","このサイトのクラウド同期からログアウトしますか？","Sign out of cloud sync on this site?"],
    "account.invalidEmail": ["请输入有效的邮箱地址。","請輸入有效的電子郵件地址。","有効なメールアドレスを入力してください。","Enter a valid email address."],
    "account.enterPassword": ["请输入图床账号密码。","請輸入圖片託管服務的密碼。","画像ホスティングのパスワードを入力してください。","Enter your image hosting password."],
    "ui.imageUnavailable": ["图片暂时无法显示","圖片暫時無法顯示","画像を表示できません","Image unavailable"],
    "account.loginTitle": ["登录贴纸云同步","登入貼圖雲端同步","スタンプのクラウド同期にログイン","Sign in to sticker sync"],
    "account.registerTitle": ["注册贴纸云同步账号","註冊貼圖雲端同步帳號","スタンプ同期に登録","Create a sticker sync account"],
    "account.service": ["登录服务","登入服務","接続先","Service"],
    "shop.countOne": ["{count} 张","{count} 張","{count} 枚","{count} sticker"],
    "shop.resultsOne": ["共 {count} 组","共 {count} 組","{count} セット","{count} pack"],
    "dialog.confirmClearOne": ["将删除仅有的这张自定义贴纸，无法撤销。确定继续吗？","將刪除唯一的自訂貼圖，且無法復原。確定要繼續嗎？","最後のスタンプを削除します。元に戻せません。続けますか？","Delete your only custom sticker? This cannot be undone."],
    "dialog.indexRangeOne": ["目前只有一张贴纸，请输入序号 1。","目前只有一張貼圖，請輸入編號 1。","スタンプは 1 枚です。番号に 1 を入力してください。","There is only one sticker. Enter 1."],
    "error.httpCode": ["（HTTP {code}）","（HTTP {code}）","（HTTP {code}）","(HTTP {code})"],
    "error.apiCode": ["（错误码 {code}）","（錯誤碼 {code}）","（エラーコード {code}）","(Error {code})"],
    "error.network": ["无法连接服务，请检查网络或服务地址。","無法連線到服務，請檢查網路或服務網址。","サービスに接続できません。ネットワークと接続先をご確認ください。","Could not reach the service. Check your connection and the service URL."],
    "error.offline": ["当前处于离线状态，请联网后重试。","目前處於離線狀態，請連上網路後再試。","オフラインです。接続を確認してから、もう一度お試しください。","You’re offline. Reconnect and try again."],
    "error.timeout": ["请求超时，请检查网络连接后重试。","請求逾時，請檢查網路連線後再試。","通信がタイムアウトしました。接続を確認してから、もう一度お試しください。","The request timed out. Check your connection and try again."],
    "error.invalidReply": ["服务返回的数据不完整或格式有误，请稍后重试。","服務回傳的資料不完整或格式有誤，請稍後再試。","応答データが不完全か、形式が正しくありません。時間をおいて再度お試しください。","The response was incomplete or invalid. Please try again later."],
    "error.invalidEndpoint": ["服务地址无效，请检查个性设置。","服務網址無效，請檢查偏好設定。","接続先の URL が無効です。設定をご確認ください。","The service URL is invalid. Check Settings."],
    "error.retry": ["请稍后重试。","請稍後再試。","時間をおいて再度お試しください。","Please try again later."],
    "error.credentials": ["请检查账号和密码。","請檢查帳號和密碼。","アカウントとパスワードをご確認ください。","Check your account details and password."],
    "error.session": ["登录状态无效，请登出后重新登录。","登入狀態已失效，請登出後重新登入。","ログイン情報が無効です。一度ログアウトしてから再度ログインしてください。","Your session is invalid. Sign out and sign back in."],
    "error.imageSession": ["图床身份验证失败，请在「云同步」中检查图床绑定。","圖床驗證失敗，請在「雲端同步」中檢查圖床連結。","画像サービスの認証に失敗しました。「クラウド同期」で連携設定をご確認ください。","Image host authentication failed. Check your linked account in Cloud sync."],
    "error.forbidden": ["没有操作权限，请检查账号权限。","沒有操作權限，請檢查帳號權限。","この操作は許可されていません。アカウントの権限をご確認ください。","Access denied. Check your account permissions."],
    "error.notFound": ["未找到请求的资源，请检查地址或编号。","找不到指定的資源，請檢查網址或編號。","指定の項目が見つかりません。URL または ID をご確認ください。","The requested item was not found. Check the URL or ID."],
    "error.tooLarge": ["文件过大，请缩小文件后重试。","檔案過大，請縮小檔案後再試。","ファイルが大きすぎます。サイズを小さくしてから再度お試しください。","The file is too large. Try a smaller file."],
    "error.fileType": ["服务不支持此文件格式，请更换文件。","服務不支援此檔案格式，請改用其他檔案。","このファイル形式には対応していません。別のファイルを選んでください。","This file format is unsupported. Choose a different file."],
    "error.rateLimit": ["请求过于频繁，请稍后再试。","請求過於頻繁，請稍後再試。","リクエストが多すぎます。しばらく待ってから再度お試しください。","Too many requests. Wait a moment and try again."],
    "error.unavailable": ["服务暂时不可用，请稍后重试。","服務暫時無法使用，請稍後再試。","現在サービスを利用できません。時間をおいて再度お試しください。","The service is temporarily unavailable. Try again later."],
    "error.nameTaken": ["该账号已注册。如果是你的账号，请直接登录，或换个用户名注册。","此帳號已註冊。若是你的帳號，請直接登入，或換個使用者名稱註冊。","このアカウントは登録済みです。ご本人ならログインしてください。新規登録には別のユーザー名をお使いください。","That username is taken. Sign in if it’s yours, or choose another name."],
    "error.imageLogin": ["无法登录图床账号。","無法登入圖床帳號。","画像サービスにログインできませんでした。","Could not sign in to the image host."],
    "error.imageUpload": ["图片上传失败。","圖片上傳失敗。","画像をアップロードできませんでした。","Image upload failed."],
    "error.verify": ["无法验证云同步账号。","無法驗證雲端同步帳號。","クラウド同期アカウントを確認できませんでした。","Could not verify your cloud sync account."],
    "error.restore": ["无法读取云端贴纸，当前列表未更改。","無法讀取雲端貼圖，目前的清單未變更。","クラウドのスタンプを取得できませんでした。現在のリストは変更されていません。","Could not read the cloud backup. Your sticker list is unchanged."],
    "error.packIds": ["请输入有效的贴纸组 ID。多个编号请用逗号分隔。","請輸入有效的貼圖組 ID。多個編號請用逗號分隔。","有効なセット ID を入力してください。複数の ID はカンマで区切ります。","Enter valid pack IDs separated by commas."],
    "error.packLoad": ["无法加载贴纸组 ID {id}，已保留原有分组。","無法載入貼圖組 ID {id}，已保留原有貼圖組。","セット ID {id} を読み込めませんでした。以前のセットを保持しています。","Could not load pack ID {id}. Your existing packs were kept."],
    "error.savePacks": ["无法保存贴纸组，请检查存储空间后重试。","無法儲存貼圖組，請檢查儲存空間後再試。","セットを保存できませんでした。空き容量を確認して再度お試しください。","Could not save the packs. Check the available storage and try again."],
    "error.legacyData": ["跳过无法读取的旧站数据，保留原记录。","略過無法讀取的舊站資料，保留原始紀錄。","読み取れない旧サイトのデータをスキップしました。元のデータは保持されています。","Skipped unreadable data from the previous site. The original data is unchanged."],
    "error.storedPacks": ["无法读取已保存的在线贴纸组。","無法讀取已儲存的線上貼圖組。","保存済みのオンラインセットを読み込めませんでした。","Could not read the saved online sticker packs."],
    "account.localOnly": ["已登录。当前环境只保存本站设置，跨站同步需要脚本管理器支持。","已登入。目前只儲存本站設定，跨站同步需要使用者腳本管理器支援。","ログイン済みです。現在の環境では設定はこのサイトにのみ保存されます。サイト間の同期には対応するユーザースクリプト管理ツールが必要です。","Signed in. Settings are saved only on this site. Cross-site sync requires a compatible userscript manager."],
    "editor.sizeSmall": ["小号字","小字","文字サイズ・小","Small text"],
    "editor.sizeMedium": ["中号字","中字","文字サイズ・中","Medium text"],
    "editor.sizeLarge": ["大号字","大字","文字サイズ・大","Large text"],
    "editor.sizeXL": ["特大号字","特大字","文字サイズ・特大","Extra large text"],
    "error.configRead": ["无法读取已保存的设置，暂时使用默认值。原数据已保留。","無法讀取已儲存的設定，暫時使用預設值。原始資料已保留。","保存済みの設定を読み込めないため、一時的に初期設定を使います。元のデータは保持されています。","Could not read your saved settings. Using defaults for now. The original data is unchanged."],
    "error.configWrite": ["设置未保存，请检查存储空间和脚本管理器权限。","設定未儲存，請檢查儲存空間及使用者腳本管理器的權限。","設定を保存できませんでした。空き容量とユーザースクリプト管理ツールの権限をご確認ください。","Settings were not saved. Check available storage and permissions in your userscript manager."],
    "error.position": ["无法保存看板位置，请检查浏览器存储空间。","無法儲存看板娘位置，請檢查瀏覽器儲存空間。","看板娘の位置を保存できませんでした。ブラウザーの空き容量をご確認ください。","Could not save the mascot position. Check your browser’s available storage."],
    "error.requestSize": ["请求数据过大，请减少一次提交的内容。","請求資料過大，請減少單次送出的內容。","送信するデータが大きすぎます。一度に送る内容を減らしてください。","The request is too large. Send less data at a time."],
    "shop.originalResponse": ["下方为投稿服务返回的原文，请按需复制。","下方是投稿服務回傳的原文，可視需要複製。","以下は投稿サービスからの応答原文です。必要に応じてコピーしてください。","The submission service’s original response appears below. Copy it if needed."],
    "library.invalidAt": ["第 {number} 个地址无效。请检查链接及图片格式，支持 PNG、JPG、GIF、WebP、BMP 和 TIF。","第 {number} 個網址無效。請檢查連結和圖片格式，支援 PNG、JPG、GIF、WebP、BMP 和 TIF。","{number} 件目の URL が無効です。リンクと画像形式を確認してください。PNG、JPG、GIF、WebP、BMP、TIF に対応しています。","Image URL {number} is invalid. Check the link and file format. Supported formats include PNG, JPG, GIF, WebP, BMP and TIF."],
    "library.enterUrls": ["请先粘贴图片地址。","請先貼上圖片網址。","画像の URL を貼り付けてください。","Paste an image URL first."],
    "diagnostics.title": ["排错日志","診斷記錄","診断ログ","Error logs"],
    "diagnostics.copy": ["复制日志","複製記錄","ログをコピー","Copy log"],
    "diagnostics.copied": ["已复制","已複製","コピー済み","Copied"],
    "diagnostics.preview": ["可发给开发者的日志","可提供給開發者的記錄","開発者に共有するログ","Log to share with the developer"],
    "diagnostics.choose": ["选择错误记录","選取錯誤記錄","エラーを選択","Choose an error"],
    "diagnostics.clear": ["清空记录","清除記錄","履歴を消去","Clear history"],
    "diagnostics.empty": ["本页暂时没有错误记录。","本頁目前沒有錯誤記錄。","このページにエラーの記録はありません。","No errors recorded on this page."],
    "diagnostics.privacy": ["仅在本页保留最近 {count} 条记录，刷新后清空。每次只复制选中的一条，不含账号、网址和正文，也不会自动发送。","僅在本頁保留最近 {count} 筆記錄，重新整理後會清除。每次只複製所選的一筆，不含帳號、網址和內文，也不會自動傳送。","このページの直近 {count} 件を保持し、再読み込み時に消去します。選択した 1 件だけをコピーします。アカウント情報、URL、投稿内容は含まれず、自動送信もされません。","This page keeps the last {count} errors until reload. Only the selected log is copied. It excludes account details, URLs and post content. Nothing is sent automatically."],
    "diagnostics.manual": ["无法自动复制。日志已选中，请按 Ctrl+C、⌘C 或长按选择「复制」。","無法自動複製。記錄已選取，請按 Ctrl+C、⌘C 或長按並選擇「複製」。","自動コピーができませんでした。選択されたログを Ctrl+C、⌘C または長押しでコピーしてください。","Automatic copying is unavailable. The log is selected. Press Ctrl+C or ⌘C, or touch and hold to copy."],
    "diagnostics.imageFailed": ["贴纸图片加载失败。","貼圖載入失敗。","スタンプ画像を読み込めませんでした。","Sticker image failed to load."],
    "toolbar.mode": ["编辑模式","編輯模式","編集モード","Editing mode"],
    "toolbar.richMode": ["富文本","富文字","リッチ","Visual"],
    "toolbar.textMode": ["纯文本","純文字","テキスト","Text"],
    "toolbar.previewMode": ["预览","預覽","プレビュー","Preview"],
    "toolbar.mdTools": ["插入 Markdown 语法模板","插入 Markdown 語法範本","Markdown のテンプレートを挿入","Insert Markdown templates"],
    "toolbar.previousGroups": ["向左浏览分组","向左瀏覽貼圖組","前のセットを表示","Scroll to previous packs"],
    "toolbar.nextGroups": ["向右浏览分组","向右瀏覽貼圖組","次のセットを表示","Scroll to next packs"],
    "toolbar.fold": ["收起","收合","閉じる","Collapse"],
    "toolbar.searchGroups": ["查找分组或快捷工具","搜尋貼圖組或快捷工具","セットやツールを検索","Find a pack or shortcut"],
    "toolbar.noGroups": ["没有匹配的分组，试试其他关键词。","找不到相符的貼圖組，請試試其他關鍵字。","一致するセットがありません。別のキーワードをお試しください。","No matching packs. Try another search."],
    "prefs.general": ["常规","一般","一般","General"],
    "prefs.mascot": ["看板娘","看板娘","看板娘","Mascot"],
    "prefs.packs": ["表情组","貼圖組","セット","Packs"],
    "prefs.advanced": ["高级","進階","詳細","Advanced"],
    "prefs.interface": ["界面与编辑","介面與編輯","表示と編集","Interface and editing"],
    "prefs.images": ["图片缓存","圖片快取","画像キャッシュ","Image cache"],
    "prefs.markdownHelp": ["仅用于纯文本模式。Markdown 编辑时会自动转换为 BBCode。","僅適用於純文字模式。使用 Markdown 編輯時會自動轉為 BBCode。","テキストモード用です。Markdown モードでは BBCode に自動変換します。","Applies to text mode. Markdown mode converts posts to BBCode automatically."],
    "prefs.cacheHelp": ["在同一浏览器中复用已下载的公共贴纸。","在同一瀏覽器中重複使用已下載的公開貼圖。","同じブラウザー内でダウンロード済みの公開スタンプを再利用します。","Reuse downloaded public stickers across forums in this browser."],
    "prefs.preloadHelp": ["优先预加载最近用过的表情组。","優先預載最近使用的貼圖組。","最近使ったセットから先に読み込みます。","Start with the packs you used most recently."],
    "prefs.appearance": ["看板外观","看板娘外觀","看板娘の表示","Mascot appearance"],
    "prefs.showMascot": ["显示看板娘","顯示看板娘","看板娘を表示","Show mascot"],
    "prefs.mascotHint": ["隐藏时保留图片地址和位置。","隱藏時保留圖片網址與位置。","非表示にしても画像 URL と位置は保持されます。","Hide without losing the image URL or position."],
    "prefs.hidden": ["已隐藏","已隱藏","非表示","Hidden"],
    "prefs.online": ["在线表情组","線上貼圖組","オンラインセット","Online packs"],
    "prefs.enabledCount": ["已启用 {count} 组","已啟用 {count} 組","有効なセットは {count} 件です","Enabled packs · {count}"],
    "prefs.selectAll": ["全部启用","全部啟用","すべて有効","Enable all"],
    "prefs.selectNone": ["全部停用","全部停用","すべて無効","Disable all"],
    "prefs.services": ["服务与分组 ID","服務與貼圖組 ID","サービスとセット ID","Services and pack IDs"],
    "prefs.resetHint": ["保留我的贴纸和已选本地组。","保留我的貼圖和已選的本機貼圖組。","マイスタンプと選択済みのローカルセットは保持されます。","Your stickers and local pack choices are kept."],
    "prefs.done": ["完成","完成","完了","Done"],
    "prefs.auto": ["更改自动保存","變更會自動儲存","変更は自動保存されます","Changes save automatically"],
    "prefs.saved": ["已保存","已儲存","保存しました","Saved"],
    "prefs.failed": ["更改未保存","變更尚未儲存","保存されていません","Changes not saved"],
    "prefs.editing": ["编辑中","編輯中","編集中","Editing"],
    "prefs.saving": ["正在保存…","正在儲存…","保存中…","Saving…"],
    "prefs.invalidSize": ["请输入不小于 0 的数字。","請輸入不小於 0 的數字。","0 以上の数値を入力してください。","Enter a number of 0 or more."],
    "prefs.invalidOpacity": ["请输入 0 到 100 之间的数字。","請輸入 0 到 100 之間的數字。","0～100 の数値を入力してください。","Enter a number between 0 and 100."],
    "prefs.invalidImage": ["请填写有效的图片地址。隐藏图片请关闭「显示看板娘」。","請填入有效的圖片網址。如要隱藏圖片，請關閉「顯示看板娘」。","有効な画像 URL を入力してください。非表示にするには「看板娘を表示」をオフにします。","Enter a valid image URL. Turn off “Show mascot” to hide the image."],
    "toolbar.shortUpload": ["上传","上傳","画像","Upload"],
    "toolbar.shortManage": ["管理","管理","管理","Manage"],
    "toolbar.shortCloud": ["同步","同步","同期","Sync"],
    "toolbar.shortPacks": ["分组","群組","一覧","Packs"],
    "prefs.syntax": ["贴纸插入格式","貼圖插入格式","スタンプの挿入形式","Sticker format"],
    "prefs.clearOnline": ["清空在线分组","清空線上貼圖組","オンラインセットを解除","Remove online packs"],
    "prefs.confirmClearOnline": ["将停用已选择的全部 {count} 个在线贴纸组。本地组和我的贴纸会保留。","將停用已選取的全部 {count} 個線上貼圖組。本機貼圖組與我的貼圖會保留。","選択中のオンラインセット {count} 件をすべて無効にします。ローカルセットとマイスタンプは保持されます。","Remove all selected online packs ({count})? Local packs and your own stickers will be kept."],
    "convert.copy": ["复制源码","複製原始碼","ソースをコピー","Copy source"],
    "convert.manualCopy": ["已选中源码，请按 Ctrl+C、⌘C 或长按复制。","已選取原始碼，請按 Ctrl+C、⌘C 或長按複製。","ソースを選択しました。Ctrl+C、⌘C または長押しでコピーしてください。","The source is selected. Press Ctrl+C or ⌘C, or touch and hold to copy."],
    "editor.required": ["请填写回复内容后再提交。","請填寫回覆內容後再送出。","返信内容を入力してから投稿してください。","Enter a reply before submitting."],
    "editor.invalidContent": ["正文未通过论坛的输入检查，请修改后再提交。","內文未通過論壇的輸入檢查，請修改後再送出。","本文が掲示板の入力条件を満たしていません。内容を確認してください。","The forum could not validate your post. Check the text and try again."],
    "toolbar.singleReply": ["单行快捷回复","單行快速回覆","1 行で返信","Quick reply · one line"],
    "editor.singleLine": ["此快捷回复框只支持单行内容。多行内容请使用论坛的完整回复页。","這個快速回覆欄只支援單行內容。多行內容請使用論壇的完整回覆頁面。","このクイック返信欄は 1 行のみです。複数行の投稿には返信ページをご利用ください。","This quick reply only accepts one line. Use the full reply page for multiline posts."],
    "editor.replyLimit": ["插入后将超出快捷回复框的字数限制。","插入後將超過快速回覆欄的字數限制。","挿入するとクイック返信の文字数制限を超えます。","Inserting this would exceed the quick reply character limit."],
    "theme.tab": ["外观","外觀","外観","Theme"],
    "theme.scope": ["应用范围","套用範圍","適用範囲","Apply to"],
    "theme.site": ["仅本站","僅本站","このサイト","This site"],
    "theme.default": ["通用默认","通用預設","共通設定","Default"],
    "theme.siteHelp": ["{site} 正在使用通用外观。在这里修改只影响本站。","{site} 正使用通用外觀。在這裡修改只影響本站。","{site} は共通設定を使用中です。ここでの変更はこのサイトだけに適用されます。","{site} uses the default. Changes here apply only to this site."],
    "theme.siteActive": ["已为 {site} 单独设置外观。","已為 {site} 單獨設定外觀。","{site} 専用の外観を使用中です。","Using a separate theme for {site}."],
    "theme.shared": ["同一插件账号共用此默认外观，单独设置过的网站不受影响。","相同外掛帳號共用這個預設外觀，已單獨設定的網站不受影響。","同じアカウントのサイトで共通の外観を使用します。個別設定は優先されます。","Sites using this account share the default. Individual site themes take priority."],
    "theme.excluded": ["{site} 有单独的外观。修改通用默认不会覆盖本站。","{site} 有獨立外觀。更改通用預設不會覆蓋本站。","{site} では個別の外観が優先されるため、共通設定の変更は反映されません。","{site} has its own theme. Changing the default will leave it in place."],
    "theme.guest": ["通用外观保存在当前站点。同一浏览器中登录同一插件账号可跨站共用。","通用外觀儲存在目前網站。同一瀏覽器中登入相同外掛帳號即可跨站共用。","共通設定は現在のサイトに保存されます。同じブラウザーで同じアカウントにログインするとサイト間で共有されます。","The default is stored on this site. Sign in to the same account in this browser to share it across sites."],
    "theme.mode": ["显示模式","顯示模式","表示モード","Display mode"],
    "theme.auto": ["跟随系统","跟隨系統","システム","System"],
    "theme.light": ["浅色","淺色","ライト","Light"],
    "theme.dark": ["深色","深色","ダーク","Dark"],
    "theme.accent": ["主题色","主題色","テーマカラー","Accent color"],
    "theme.contrast": ["文字和控件会自动调整明暗，保持清晰。","文字和控制項會自動調整明暗，保持清晰。","文字やボタンの色は読みやすい明るさに調整されます。","Text and controls adjust automatically for contrast."],
    "theme.pick": ["自定义主题色","自訂主題色","色を選択","Choose a custom color"],
    "theme.hex": ["十六进制色值","十六進位色碼","16 進数のカラーコード","Hex color"],
    "theme.invalid": ["请输入 3 位或 6 位十六进制色值，例如 #33489B。","請輸入 3 位或 6 位十六進位色碼，例如 #33489B。","3 桁または 6 桁のカラーコードを入力してください（例 #33489B）。","Enter a 3- or 6-digit hex color, such as #33489B."],
    "theme.inherit": ["恢复通用外观","還原通用外觀","共通設定に戻す","Use default theme"],
    "theme.reset": ["还原初始配色和模式","還原初始配色和模式","色とモードを初期化","Reset color and mode"],
    "theme.custom": ["自定义颜色","自訂顏色","カスタムカラー","Custom color"],
    "theme.violet": ["紫罗兰","紫羅蘭","バイオレット","Violet"],
    "theme.forumBlue": ["绯月蓝","緋月藍","緋月ブルー","KF blue"],
    "theme.sky": ["晴空蓝","晴空藍","スカイブルー","Sky blue"],
    "theme.teal": ["海松绿","海松綠","ティール","Teal"],
    "theme.green": ["草木绿","草木綠","リーフグリーン","Leaf green"],
    "theme.amber": ["琥珀橙","琥珀橙","アンバー","Amber"],
    "theme.rose": ["玫瑰红","玫瑰紅","ローズ","Rose"],
    "theme.graphite": ["石墨灰","石墨灰","グラファイト","Graphite"],
    "toolbar.collapseToolbar": ["收起工具栏","收合工具列","ツールバーを折りたたむ","Collapse toolbar"],
    "toolbar.expandToolbar": ["展开工具栏","展開工具列","ツールバーを展開","Expand toolbar"],
    "sites.title": ["站点与工具栏","網站與工具列","サイトとツールバー","Sites and toolbar"],
    "sites.manage": ["管理站点","管理網站","サイト設定","Manage sites"],
    "sites.domain": ["当前网站","目前網站","現在のサイト","Current site"],
    "sites.current": ["本站设置","本網站設定","このサイトの設定","This site"],
    "sites.default": ["所有网站的默认设置","所有網站的預設值","全サイトの既定値","Default for all sites"],
    "sites.inherit": ["跟随默认","使用預設值","既定値を使用","Use default"],
    "sites.full": ["完整工具栏","完整工具列","通常表示","Full toolbar"],
    "sites.compact": ["紧凑工具栏","精簡工具列","コンパクト表示","Compact toolbar"],
    "sites.off": ["停用","停用","無効","Disabled"],
    "sites.currentMode": ["所选模式 · {mode}","所選模式 · {mode}","選択中の表示 · {mode}","Selected mode · {mode}"],
    "sites.reload": ["刷新页面后生效 · {mode}","重新整理頁面後生效 · {mode}","再読み込み後に適用 · {mode}","After reload · {mode}"],
    "sites.help": ["本站设置优先于默认设置。启用或停用后请手动刷新页面。停用后仍可从脚本管理器菜单打开「站点与工具栏」。","本網站設定優先於預設值。啟用或停用後請重新整理頁面。停用後仍可從腳本管理員選單開啟「網站與工具列」。","このサイトの設定が既定値より優先されます。有効・無効を切り替えたらページを再読み込みしてください。無効にしてもスクリプト管理メニューから開けます。","Site settings override the default. Reload after enabling or disabling the script. You can still open this panel from the userscript menu when disabled."],
    "sites.fallback": ["启用或停用后请刷新页面。按 Alt+Shift+S，或在网址末尾加上 #stickerspp-settings 并刷新，即可重新打开设置。","啟用或停用後請重新整理頁面。按 Alt+Shift+S，或在網址末尾加上 #stickerspp-settings 並重新整理，即可再開啟設定。","有効・無効を切り替えたら再読み込みしてください。Alt+Shift+S、または URL 末尾に #stickerspp-settings を加えて再読み込みすると設定を開けます。","Reload after enabling or disabling. To reopen settings, press Alt+Shift+S or add #stickerspp-settings to the end of the URL and reload."],
    "sites.save": ["保存","儲存","保存","Save"],
    "sites.refreshHint": ["已保存。请先保存草稿，再刷新页面使设置生效。","已儲存。請先儲存草稿，再重新整理頁面以套用設定。","設定を保存しました。下書きを保存してから再読み込みしてください。","Settings saved. Save any drafts before reloading the page to apply them."],
    "dialog.createdLogin": ["账号已创建，请输入密码登录。","帳號已建立，請輸入密碼登入。","アカウントを作成しました。パスワードを入力してログインしてください。","Account created. Enter your password to sign in."],
    "dialog.goLogin": ["已有账号？登录","已有帳號？登入","ログインへ","Go to sign in"],
    "error.registrationClosed": ["服务端暂未开放注册。","伺服器暫未開放註冊。","現在、新規登録は受け付けていません。","Registration is currently closed."],
    "error.registerPassword": ["密码未通过服务端校验，请检查长度和格式。","密碼未通過伺服器驗證，請檢查長度和格式。","パスワードの長さと形式を確認してください。","The server rejected this password. Check its length and format."],
    "error.registerUsername": ["用户名未通过服务端校验，请检查长度和格式。","使用者名稱未通過伺服器驗證，請檢查長度和格式。","ユーザー名の長さと形式を確認してください。","The server rejected this username. Check its length and format."],
    "error.registrationRejected": ["服务端未接受注册请求。若已提交过注册，请先尝试登录。否则请检查用户名和密码格式。","伺服器未接受註冊請求。若已送出過註冊，請先嘗試登入。否則請檢查使用者名稱與密碼格式。","登録リクエストが拒否されました。すでに登録を試した場合はログインしてみてください。初回の場合はユーザー名とパスワードの形式を確認してください。","The server declined the request. If you’ve already tried registering, try signing in first. Otherwise, check the username and password format."],
    "photo.title": ["编辑图片","編輯圖片","画像を編集","Edit image"],
    "photo.mosaic": ["马赛克","馬賽克","モザイク","Mosaic"],
    "photo.cover": ["遮挡","遮蓋","塗り潰し","Cover"],
    "photo.arrow": ["箭头","箭頭","矢印","Arrow"],
    "photo.rect": ["方框","方框","四角形","Box"],
    "photo.pen": ["画笔","畫筆","ペン","Pen"],
    "photo.text": ["文字","文字","文字","Text"],
    "photo.rotate": ["顺时针旋转 90°","順時針旋轉 90°","右に 90° 回転","Rotate 90° clockwise"],
    "photo.caption": ["输入文字，再点图片放置","輸入文字，再點圖片放置","入力して画像をタップ","Type, then tap the image"],
    "photo.red": ["红色","紅色","赤","Red"],
    "photo.gold": ["橙色","橙色","オレンジ","Orange"],
    "photo.green": ["绿色","綠色","緑","Green"],
    "photo.blue": ["蓝色","藍色","青","Blue"],
    "photo.black": ["黑色","黑色","黒","Black"],
    "photo.white": ["白色","白色","白","White"],
    "photo.weight": ["大小","大小","サイズ","Size"],
    "photo.solid": ["不透明色块","不透明色塊","不透明な塗り潰し","Opaque fill"],
    "photo.mosaicHint": ["拖动框选打码区域。敏感信息建议用「遮挡」。","拖曳框選馬賽克區域。敏感資訊建議用「遮蓋」。","ドラッグで範囲を選択。個人情報には塗り潰しを推奨します。","Drag over an area to pixelate it. Use Cover for sensitive details."],
    "photo.coverHint": ["拖动框选，完全盖住文字或二维码。","拖曳框選，完全蓋住文字或 QR 碼。","ドラッグして文字や QR コードを覆います。","Drag to hide text or QR codes under a solid block."],
    "photo.arrowHint": ["从起点拖向要指示的位置。","從起點拖向要指示的位置。","矢印を向けたい方向にドラッグします。","Drag toward the point you want to highlight."],
    "photo.rectHint": ["拖动绘制方框。","拖曳繪製方框。","ドラッグして四角形を描きます。","Drag to outline an area."],
    "photo.penHint": ["在图片上自由绘制。","在圖片上自由繪製。","画像の上に自由に描けます。","Draw directly on the image."],
    "photo.textHint": ["输入标注后，点击或拖动选择放置位置。","輸入標註後，點選或拖曳選擇位置。","文字を入力し、タップまたはドラッグで配置します。","Type a label, then click or drag to place it."],
    "photo.zoomOut": ["缩小","縮小","縮小","Zoom out"],
    "photo.zoomIn": ["放大","放大","拡大","Zoom in"],
    "photo.fit": ["适应窗口","符合視窗","全体表示","Fit"],
    "photo.save": ["保存 PNG","儲存 PNG","PNG 保存","Save PNG"],
    "photo.done": ["完成并上传","完成並上傳","完了して送信","Upload"],
    "photo.local": ["仅在本地编辑，动图取静态帧。完成后压缩上传至","僅在本機編輯，動圖取靜態影格。完成後壓縮上傳至","端末内で編集し、アニメは静止画になります。完了後の圧縮送信先","Local edits only. Animations become stills. Upload sends a compressed copy to"],
    "photo.loading": ["正在读取图片…","正在讀取圖片…","画像を読み込み中…","Loading image…"],
    "photo.saving": ["正在保存 PNG…","正在儲存 PNG…","PNG を保存中…","Saving PNG…"],
    "photo.compressing": ["正在压缩图片…","正在壓縮圖片…","画像を圧縮中…","Compressing image…"],
    "photo.uploading": ["正在上传编辑后的图片…","正在上傳編輯後的圖片…","編集後の画像を送信中…","Uploading edited image…"],
    "photo.changed": ["原回复框或草稿已变化，无法插入。请先将图片保存到本地。","原回覆框或草稿已變更，無法插入。請先將圖片儲存到本機。","返信欄または下書きが変更されました。画像を端末に保存してください。","The original reply box or draft changed. Save the image locally before closing."],
    "photo.decodeError": ["无法读取这张图片，请重新复制或换用较小的图片。","無法讀取這張圖片，請重新複製或改用較小的圖片。","画像を読み込めません。もう一度コピーするか、小さな画像をお試しください。","Could not read this image. Copy it again or try a smaller image."],
    "photo.exportError": ["图片导出失败，请重试或换用较小的图片。","圖片匯出失敗，請重試或改用較小的圖片。","画像の書き出しに失敗しました。再試行するか、小さな画像をお試しください。","Image export failed. Try again or use a smaller image."],
    "photo.pan": ["移动画布","移動畫布","画像を移動","Pan image"],
    "photo.panHint": ["拖动查看图片，选择工具继续编辑。","拖曳檢視圖片，選擇工具繼續編輯。","ドラッグで移動し、ツールを選んで編集を再開します。","Drag to pan. Select a tool to resume editing."],
    "photo.crop": ["裁剪","裁剪","切抜き","Crop"],
    "photo.cropHint": ["拖动框选保留区域，再点「应用」。","拖曳框選保留區域，再點「套用」。","残す範囲をドラッグして「適用」を押します。","Drag to select the area to keep, then choose Apply."],
    "photo.cropMove": ["可拖动选区或重新框选。请先应用或清除选区。","可拖曳選區或重新框選。請先套用或清除選區。","枠を移動するか範囲を選び直し、適用または解除してください。","Move the selection or redraw it, then apply or clear it."],
    "photo.ratio": ["裁剪比例","裁剪比例","縦横比","Aspect ratio"],
    "photo.free": ["自由","自由","自由","Free"],
    "photo.clearCrop": ["清除","清除","解除","Clear"],
    "photo.apply": ["应用","套用","適用","Apply"],
    "photo.copy": ["复制图片","複製圖片","画像をコピー","Copy image"],
    "photo.copying": ["正在复制图片…","正在複製圖片…","画像をコピー中…","Copying image…"],
    "photo.copied": ["已复制编辑后的图片。","已複製編輯後的圖片。","編集した画像をコピーしました。","Edited image copied."],
    "photo.noCopy": ["浏览器无法复制图片。请检查剪贴板权限，或使用「保存 PNG」。","瀏覽器無法複製圖片。請檢查剪貼簿權限，或使用「儲存 PNG」。","画像をコピーできません。クリップボードの権限を確認するか、PNG で保存してください。","Could not copy the image. Check clipboard permissions or use Save PNG."],
    "photo.settings": ["图片上传","圖片上傳","画像送信","Uploads"],
    "photo.behavior": ["上传前编辑","上傳前編輯","送信前の編集","Before uploading"],
    "photo.before": ["先编辑","先編輯","編集して送信","Edit first"],
    "photo.direct": ["直接上传原图","直接上傳原圖","原本を直接送信","Upload original"],
    "photo.native": ["交给论坛","交給論壇","サイトに任せる","Let the forum handle it"],
    "photo.paste": ["粘贴图片","貼上圖片","貼り付け","Paste image"],
    "photo.pick": ["选择文件","選擇檔案","ファイル選択","Choose file"],
    "photo.drop": ["拖入回复框","拖入回覆框","ドロップ","Drop into reply"],
    "photo.single": ["请每次拖入一张图片。","請每次拖入一張圖片。","画像は 1 枚ずつドロップしてください。","Drop one image at a time."],
    "photo.directHint": ["直接上传会立即发送原文件，保留动画和原始元数据。","直接上傳會立即傳送原始檔，保留動畫及原始中繼資料。","原本を選ぶと、アニメーションとメタデータを含む元ファイルをすぐに送信します。","Upload original sends the file immediately, including animation and metadata."],
    "photo.compression": ["编辑后上传","編輯後上傳","編集後の出力","Upload after editing"],
    "photo.preset": ["压缩方案","壓縮方案","画質設定","Compression"],
    "photo.original": ["原尺寸无损","原尺寸無損","原寸・可逆圧縮","Lossless, full size"],
    "photo.hd": ["高清","高畫質","高画質","High quality"],
    "photo.small": ["省流量","節省流量","データ節約","Data saver"],
    "photo.custom": ["自定义","自訂","カスタム","Custom"],
    "photo.format": ["输出格式","輸出格式","形式","Format"],
    "photo.limit": ["最长边","最長邊","長辺の上限","Longest edge"],
    "photo.unlimited": ["原尺寸","原尺寸","原寸","Full size"],
    "photo.quality": ["画质","畫質","画質","Quality"],
    "photo.lossless": ["无损","無損","可逆圧縮","Lossless"],
    "photo.whiteBg": ["透明区域转为白色","透明區域轉為白色","透明部分は白になります","White background for transparency"],
    "photo.siteHint": ["{site} 正在使用通用设置。修改只影响本站。","{site} 正在使用通用設定。變更只影響本網站。","{site} は既定値を使用中です。変更はこのサイトにのみ適用されます。","{site} uses the defaults. Changes here apply only to this site."],
    "photo.siteActive": ["已为 {site} 单独设置部分选项，其余沿用通用默认。","已為 {site} 單獨設定部分選項，其餘沿用通用預設值。","{site} の個別設定を使用中です。未変更の項目には既定値を使います。","{site} has overrides. Unchanged options still use the defaults."],
    "photo.defaultHint": ["同一插件账号共用默认设置，本站单独设置的选项优先。","同一外掛帳號共用預設值，本網站另設的選項優先。","同じアカウントで既定値を共有し、サイト別の設定を優先します。","Defaults are shared across sites on this account. Site overrides take priority."],
    "photo.guestHint": ["未登录时仅保存在本站。使用同一插件账号可跨站共用默认设置。","未登入時僅儲存在本網站。使用同一外掛帳號可跨站共用預設值。","未ログイン時はこのサイトに保存します。同じアカウントで既定値を共有できます。","Guest defaults are local to this site. Sign in with the same account to share them across sites."],
    "photo.inherit": ["恢复通用设置","恢復通用設定","既定値に戻す","Use shared defaults"]
};
// END GENERATED LOCALES

// 账号里保存的是选择（含 auto），每个浏览器独立解析自己的首选语言。
function resolveLanguage(choice) {
    if (localeTags.includes(choice)) return choice;
    const languages = typeof navigator === 'undefined' ? [] :
        (navigator.languages?.length ? navigator.languages : [navigator.language]);
    for (const tag of languages) {
        const parts = String(tag).toLowerCase().split(/[-_]/);
        if (parts[0] === 'ja') return 'ja';
        if (parts[0] === 'en') return 'en';
        if (parts[0] === 'zh') {
            if (parts.includes('hans')) return 'zh-CN';
            return parts.some(p => ['hant', 'tw', 'hk', 'mo'].includes(p)) ? 'zh-TW' : 'zh-CN';
        }
    }
    return 'zh-CN';
}

let uiLanguage = resolveLanguage('auto');
function tr(key, params) {
    const choices = (params?.count === 1 && messages[key + 'One']) || messages[key];
    const text = choices?.[localeTags.indexOf(uiLanguage)] ?? choices?.[0] ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '') : text;
}

// 只更新插件自己标记的控件，不处理帖子正文、上传文件或论坛元素。
function translateControls(root) {
    root.lang = uiLanguage;
    const labels = root.querySelectorAll('[data-spp-text], [data-spp-title], [data-spp-value], [data-spp-placeholder]');
    for (const el of [root, ...labels]) {
        if (el.closest('.StickerPPHtmlEditer')) continue;
        const { sppText, sppTitle, sppValue, sppPlaceholder } = el.dataset;
        if (sppPlaceholder) {
            el.placeholder = tr(sppPlaceholder);
            el.setAttribute('aria-label', el.placeholder);
        }
        if (sppText) el.textContent = tr(sppText);
        if (sppTitle) {
            el.title = tr(sppTitle);
            if (el.matches('button, input[type="color"], input[type="range"], input[type="radio"], input[type="text"], progress, [role="group"]')) el.setAttribute('aria-label', el.title);
        }
        if (sppValue) el.value = tr(sppValue);
    }
    if (root.matches('.stickerpp-output')) {
        // 只改预览中的后备说明，不重建媒体节点或重写原始 BBCode。
        for (const media of root.querySelectorAll('.stickerpp-rendered audio, .stickerpp-rendered video')) {
            media.textContent = tr(media.localName === 'audio' ? 'editor.audioFallback' : 'editor.videoFallback');
        }
        // 浏览器提交时读取的校验消息应与 Markdown 的行内错误一致。
        const warning = root.querySelector('.stickerpp-warning:not([hidden])');
        if (warning) root.querySelector('.stickerpp-md-source')?.setCustomValidity(warning.textContent);
    }
    const selector = root.querySelector('.stickerpp-language');
    if (selector) selector.value = customize.language;
}

function refreshLanguage() {
    uiLanguage = resolveLanguage(customize.language);
    for (const root of document.querySelectorAll('.stickerpp-container, .stickerpp-output, .stickerpp-upload-extra, #stickerppkanban')) {
        translateControls(root);
    }
    // 保留打开的贴纸面板和已加载的图片。仅替换菜单文案及尚未插入的快捷模板。
    menus = buildMenus();
    for (const el of document.querySelectorAll('.stickerpp-links .stickerpp-sub-menu')) {
        const data = menus[el.dataset.key];
        if (data) { el.querySelector('.spp-name').textContent = data.title || el.dataset.key; el.title = data.desc || data.title; }
    }
    for (const panel of document.querySelectorAll('.stickerpp-menu .stickerpp-smile-panel')) {
        const data = menus[panel.dataset.key];
        if (data?.datatype === 'plain' && data.ref) {
            panel.querySelectorAll('.stickerpp-smile-text').forEach((link, index) => {
                link.textContent = data.ref[index];
                link.dataset.code = data.addr[index];
            });
        }
        for (const img of panel.querySelectorAll('.stickerpp-smile')) {
            img.alt = tr('toolbar.image');
            stickerImages.label(img.parentElement);
        }
    }
    for (const img of document.querySelectorAll('img.stickerpp-zoom-in')) img.alt = tr('toolbar.preview');
    for (const state of editors) state.toolbar.refresh();
    preferencesWindow.translate();
    stickerImages.settings();
    updateAccountStatus();
    sppUi.refresh();
    siteControls.menu();
}

const siteControls = createSiteControls();
const defaultSConf = {
        // 配置结构版本。仅在需要补齐或转换字段时升级。
        "version": "2.3.0",
        "showMascot": true,
        "kanbansize": "64",
        "kbopacity": "100",
        "kanbanimg": "https://sticker.inari.site/truenight.gif",
        "imgapi": "https://up.inari.site/api/v1/",
        "cloudapi": "https://api.inari.site/?s=App.User_User.",
        "onlineraw": "https://api.inari.site/?s=App.Sticker.",
        "notauthed": false,
        "realedit": false,
        "cacheImages": true,
        "preloadImages": true,
        "language": "auto",
        "appearance": { "mode": "auto", "accent": "#6745D7" },
        "siteThemes": {},
        "upload": { "paste": "edit", "pick": "direct", "drop": "native", "format": "webp", "quality": 88, "limit": 2560 },
        "siteUploads": {},
        "markdown": false
    }, check = ["kf", "99gal.com", "365gal", "miaola", "bakabbs"], mqcheck = ["multiquote"],
    KfSmileList = [], KfSmileCodeList = [], RandomSmileList = [], UsersSmileList = [], MenuList = {},
    uploadfile = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFoAAAAVCAYAAADGpvm7AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAMGSURBVFhH7ZkxduIwEIZ/71lsCl5OYJ8Ap6Gi3c6UcIAt9wCmjLttqWgwJ8An4FFg30U7Y0kgWTaBgEkRf+/pkcgjaTRI848TTxAY6J1f6nOgZ3oNdLWK4HkRVpXqeCXVCpHnIbph8d3cIz+5dfv66F5+/InmAMZZiLQUEGKPhU+du3kd+PlO2jyDHx7oCtt1AYQzvHOAGxxOz7uKQ45m3kaw4jz5oNMtsK+P93MYAv0iVKArrCISg2hFP5mofiNZXURBPatFRLbbc5o71vPmaBsu1zPsWhfZYW7asH+letSBnDfAkjIHsliO0/u/K0ffFocvnugCyyDA8Q8LiGxlGpK/tzjHQaENIkWpxnLLkwxxU9Vpw7/x72wjyhQhBcWqJOrqIkaW5IbdDOt4SV524y/2ZFuC3Ab02P3CTiGf0rKXPKnj4FQ79JAoBS0oEKb0k4nqT3L1O/WkIb/giJBk2sadQ9qGwjQlP6gvEZcZNblIaF5zLRd3jc758qTDTxN3fzVqrNl9z17a+r94okPMHJn28T6j41Ec0X1rd9hk9JFMMZEdBhNMKdLINnYKUfWwvJbqqp+5Ml8wJi/7pHvtYMwrH2AWLT2Iob2ARXWip/Q1jQP5ewPpoEblvuBKCvhkvpeg87vRAvs01Dw10OWRF3jDqCvR+SN6yoe+/czL8YpqCy5xz/mzbiqnatR834rln9nUy49CBdrHSEbAvvZ6sw4F3FhdSwuajvRQU+HEx1OPL4/1SU6m5mwlzO+C7gD4EhTrrawWDKrt+qoYPo7ay+HkrN0KRV/iiIcSioZAaTG0hUHb2mLRJiDUKSg2jvA6AqLtjLWlTWOs8tsSNN1Hzd2PKVKPiWGbjwzbNkX4kjrobYgMUCwDlWu4fGtc1TMh0pxKqEDnJRapBHnjurTiL7DnFEBFUWDktfjAJdLH5TawHUXWzIGbaYs//BbXsPP+jlFyKahMeqPeS46kkae5JG2+Vd7992gu9EmfkJY3BHXgTA9Vx0AbQ6BfxBDoFzH8z/AlAP8BmM5ocebFmOwAAAAASUVORK5CYII=`,
    nullimg = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

let LocalRaws = [
    { "id": 1, get desc() { return tr('menu.acfunDesc'); }, "cover": "https://sticker.inari.site/acfun/1/1.png", "name": "_Acfun", get title() { return tr('menu.acfunTitle'); }, "addr": "_AcSmileList", "numstart": [1, 1001, 2001], "numend": [55, 1041, 2056], "url1": ["https://sticker.inari.site/acfun/1/", "https://sticker.inari.site/acfun/2/", "https://sticker.inari.site/acfun/3/"], "url2": [".png", ".png", ".png"] },
    { "id": 2, get desc() { return tr('menu.s1Desc'); }, "cover": "https://sticker.inari.site/s1/1.gif", "name": "_S1", get title() { return tr('menu.s1Title'); }, "addr": "_S1SmileList", "numstart": [1, 1], "numend": [21, 229], "url1": ["https://sticker.inari.site/s1/", "https://sticker.inari.site/s1/"], "url2": [".gif", ".png"] },
    { "id": 3, get desc() { return tr('menu.akarinDesc'); }, "cover": "https://sticker.inari.site/akarin/2/akarin (1).gif", "name": "_Akarin", get title() { return tr('menu.akarinTitle'); }, "addr": "_AkarinSmileList", "numstart": [1, 1], "numend": [21, 72], "url1": ["https://sticker.inari.site/akarin/2/akarin (", "https://sticker.inari.site/akarin/1/akarin ("], "url2": [").gif", ").png"] },
    { "id": 4, get desc() { return tr('menu.xiaoBDesc'); }, "cover": "https://sticker.inari.site/lindaB/lindaB (1).jpg", "name": "_xiaoB", get title() { return tr('menu.xiaoBTitle'); }, "addr": "_xiaoBSmileList", "numstart": [1], "numend": [52], "url1": ["https://sticker.inari.site/lindaB/lindaB ("], "url2": [").jpg"] },
    { "id": 5, get desc() { return tr('menu.weitbDesc'); }, "cover": "https://sticker.inari.site/weibo/1.png", "name": "_Weitb", get title() { return tr('menu.weitbTitle'); }, "addr": "_WeitbSmileList", "numstart": [1, 1, 10], "numend": [101, 10, 34], "url1": ["https://sticker.inari.site/weibo/", "https://tb2.bdstatic.com/tb/editor/images/face/i_f0", "https://tb2.bdstatic.com/tb/editor/images/face/i_f"], "url2": [".png", ".png", ".png"] },
    { "id": 6, get desc() { return tr('menu.siameseDesc'); }, "cover": "https://sticker.inari.site/usr/Kawaii_Siamese/line/0_show.png", "name": "_Siamese", get title() { return tr('menu.siameseTitle'); }, "addr": "_SiameseSmileList", "numstart": [1, 1, 1], "numend": [25, 25, 41], "url1": ["https://sticker.inari.site/usr/Kawaii_Siamese/wx1/", "https://sticker.inari.site/usr/Kawaii_Siamese/wx2/", "https://sticker.inari.site/usr/Kawaii_Siamese/line/"], "url2": [".png", ".png", ".png"] },
    { "id": 7, get desc() { return tr('menu.loveLiveDesc'); }, "cover": "https://sticker.inari.site/lovelive/2/ll (1).png", "name": "_LL", get title() { return tr('menu.loveLiveTitle'); }, "addr": "_LLSmileList", "numstart": [1, 1], "numend": [42, 20], "url1": ["https://sticker.inari.site/lovelive/2/ll (", "https://sticker.inari.site/lovelive/4/ll ("], "url2": [").png", ").jpg"] },
    { "id": 8, get desc() { return tr('menu.revueDesc'); }, "cover": "https://sticker.inari.site/revstar/revstar (1).png", "name": "_Revue", get title() { return tr('menu.revueTitle'); }, "addr": "_RevueSmileList", "numstart": [1], "numend": [41], "url1": ["https://sticker.inari.site/revstar/revstar ("], "url2": [").png"] },
    { "id": 9, get desc() { return tr('menu.rediveDesc'); }, "cover": "https://sticker.inari.site/redive/sticker (1).png", "name": "_Redive", get title() { return tr('menu.rediveTitle'); }, "addr": "_RediveSmileList", "numstart": [1], "numend": [49], "url1": ["https://sticker.inari.site/redive/sticker ("], "url2": [").png"] },
    { "id": 10, get desc() { return tr('menu.bandoriDesc'); }, "cover": "https://sticker.inari.site/bangdream/bangdream (1).png", "name": "_Bandori", get title() { return tr('menu.bandoriTitle'); }, "addr": "_BandoriSmileList", "numstart": [1], "numend": [41], "url1": ["https://sticker.inari.site/bangdream/bangdream ("], "url2": [").png"] },
],
    isKF = false, isMQ = false, isMobile = false,
    i, t;

// 只升级旧格式或无版本的配置，不把更高版本的记录降级写回。
function needsConfigUpgrade(version) {
    if (version == null || version === '') return true;
    if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) return false;
    const parts = version.split('.').map(Number);
    const current = defaultSConf.version.split('.').map(Number);
    for (let index = 0; index < current.length; index++) {
        if (parts[index] !== current[index]) return parts[index] < current[index];
    }
    return false;
}

// 首次使用时默认启用所有本地组，已保存的空数组表示用户主动停用。
function createConfig(saved = {}) {
    const appearance = normalizeTheme(saved.appearance);
    return {
        ...defaultSConf, ...saved, appearance,
        version: needsConfigUpgrade(saved.version) ? defaultSConf.version : saved.version,
        siteThemes: normalizeSiteThemes(saved.siteThemes, appearance),
        upload: normalizeUpload(saved.upload),
        siteUploads: normalizeSiteUploads(saved.siteUploads),
        language: localeTags.includes(saved.language) ? saved.language : 'auto',
        lcimglists: Array.isArray(saved.lcimglists) ? saved.lcimglists.slice() : LocalRaws.map((_, index) => index),
        olimglists: Array.isArray(saved.olimglists) ? saved.olimglists.map(Number) : []
    };
}

// 未登录时仍使用本站存储。登录后以云同步用户 ID 为键，不在偏好数据中保存登录凭据。
function createAccountData() {
    const supported = typeof GM_getValue === 'function' && typeof GM_setValue === 'function' &&
        typeof GM_listValues === 'function';
    const fields = ['StickerConf', 'userimgst', 'onlineraws', 'imgmovePc', 'imgmoveMb', 'userimgstBeforeRestore'];
    const prefix = 'StickersPP:profile:v1:';
    const linked = 'StickersPP:profile-migrated';
    const ownerKey = 'StickersPP:legacy-owner';
    let key = '', activeToken, listener, verifying = 0, verificationError;

    function session() {
        try {
            const login = JSON.parse(localStorage.logindata || 'null');
            if (Array.isArray(login) && login[0] && login[1]) return login;
        } catch { /* 无有效登录状态 */ }
        return null;
    }

    function profileKey(id) { return prefix + encodeURIComponent(String(id)); }

    // 旧站登录失效时也保留其数据归属，不能在下次换号时导入另一个账号。
    const initial = session();
    if (supported && initial && !localStorage.getItem(linked) && !localStorage.getItem(ownerKey)) {
        localStorage.setItem(ownerKey, profileKey(initial[0]));
    }

    function guestField(field) {
        return localStorage.getItem(ownerKey) || localStorage.getItem(linked) === 'account'
            ? 'StickersPP:guest:' + field : field;
    }

    function ready() {
        const login = session();
        return !!login && (!supported || (key === profileKey(login[0]) && activeToken === login[1]));
    }

    function getItem(field) {
        if (!key) return localStorage.getItem(guestField(field));
        return GM_getValue(key, {})[field] ?? null;
    }

    function write(changes) {
        if (!key) {
            // 本地分组内容与已选 ID 必须一起保存。写入中途失败时撤回本次已写字段。
            const applied = [];
            function put(name, value) {
                if (value === null) localStorage.removeItem(name);
                else localStorage.setItem(name, value);
            }
            try {
                for (const [field, value] of Object.entries(changes)) {
                    const name = guestField(field), previous = localStorage.getItem(name);
                    if (previous === value) continue;
                    put(name, value);
                    applied.push({ name, previous, value });
                }
            } catch (error) {
                for (const { name, previous, value } of applied.reverse()) {
                    if (localStorage.getItem(name) === value) put(name, previous);
                }
                throw error;
            }
            return;
        }
        if (!ready()) throw new Error(tr('common.accountChanged'));
        const current = GM_getValue(key, {});
        GM_setValue(key, { ...current, ...changes });
    }

    // 每个站点只导入一次旧数据。已有账号偏好优先，旧站独有的贴纸和分组合并到末尾。
    function migrate(name, legacy) {
        if (localStorage.getItem(linked)) return;
        const owner = localStorage.getItem(ownerKey);
        if (owner && owner !== name) return;
        const previous = GM_getValue(name, null);
        const local = {};
        for (const field of fields) {
            const value = localStorage.getItem(field);
            if (value === null) continue;
            try {
                const parsed = JSON.parse(value);
                if (field === 'StickerConf' && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    // 仅迁移插件已知的偏好字段。本站登录数据和其他脚本的字段留在原处。
                    const config = createConfig();
                    for (const key of Object.keys(config)) {
                        if (key !== 'cloudapi' && parsed[key] != null) config[key] = parsed[key];
                    }
                    const host = appearanceHost();
                    const clean = createConfig(config);
                    // 站点本地的旧配置只能为自己的域名迁移外观。
                    clean.siteThemes = clean.siteThemes[host] ? { [host]: clean.siteThemes[host] } : {};
                    clean.siteUploads = clean.siteUploads[host] ? { [host]: clean.siteUploads[host] } : {};
                    local[field] = JSON.stringify(clean);
                } else if (field !== 'StickerConf' && Array.isArray(parsed)) {
                    local[field] = value;
                }
            } catch {
                console.warn(tr('error.legacyData'), field);
            }
        }
        if (Object.keys(local).length) {
            const merged = { ...local, ...previous };
            if (previous) {
                const urls = JSON.parse(previous.userimgst || '[]');
                const incoming = JSON.parse(local.userimgst || '[]');
                if (Array.isArray(urls) && Array.isArray(incoming) && incoming.length) {
                    const seen = new Set(urls);
                    for (const url of incoming) {
                        if (typeof url === 'string' && !seen.has(url)) { urls.push(url); seen.add(url); }
                    }
                    merged.userimgst = JSON.stringify(urls);
                }
                const config = createConfig(JSON.parse(previous.StickerConf || '{}'));
                const old = createConfig(JSON.parse(local.StickerConf || '{}'));
                const host = appearanceHost();
                if (old.siteUploads[host] && !config.siteUploads[host]) {
                    config.siteUploads[host] = old.siteUploads[host];
                    merged.StickerConf = JSON.stringify(config);
                }
                if (old.siteThemes[host] && !config.siteThemes[host]) {
                    config.siteThemes[host] = old.siteThemes[host];
                    merged.StickerConf = JSON.stringify(config);
                }
                if (old.onlineraw === config.onlineraw && old.olimglists.length) {
                    const groups = JSON.parse(previous.onlineraws || '[]');
                    for (const group of JSON.parse(local.onlineraws || '[]')) {
                        if (!isStickerGroup(group)) continue;
                        const id = Number(group.id);
                        if (old.olimglists.includes(id) && !config.olimglists.includes(id)) {
                            groups.push(group);
                            config.olimglists.push(id);
                        }
                    }
                    merged.onlineraws = JSON.stringify(groups);
                    merged.StickerConf = JSON.stringify(config);
                }
            }
            GM_setValue(name, merged);
        }
        // 旧版已登录站点的原始记录留在本地备查，退出后不把该账号的贴纸展示给访客。
        localStorage.setItem(linked, owner || legacy ? 'account' : 'guest');
        localStorage.removeItem(ownerKey);
    }

    function disconnect() {
        verifying++;
        verificationError = null;
        if (listener != null && typeof GM_removeValueChangeListener === 'function') GM_removeValueChangeListener(listener);
        listener = undefined;
        activeToken = undefined;
        key = '';
    }

    function connect(login, legacy) {
        const name = profileKey(login[0]);
        if (key === name && activeToken === login[1]) return;
        disconnect();
        migrate(name, legacy);
        key = name;
        activeToken = login[1];
        if (typeof GM_addValueChangeListener === 'function') {
            listener = GM_addValueChangeListener(name, (_, before, after, remote) => {
                if (remote && key === name && ready()) refreshAccount();
            });
        }
    }

    function trusted(login) {
        return login && String(GM_getValue('sppuid', '')) === String(login[0]) &&
            GM_getValue('spptoken', '') === login[1];
    }

    function status() {
        if (!localStorage.logindata) return 'account.guest';
        if (!session()) {
            if (!verificationError) verificationError = { key: 'error.verify', reason: 'error.session' };
            return verificationError;
        }
        if (!supported) return 'account.localOnly';
        if (ready()) return 'account.active';
        return verificationError || 'account.unverified';
    }

    function unavailable(pendingText) {
        const current = status();
        if (current === 'account.guest') return 'common.notokenT';
        return current === 'account.unverified' ? pendingText : current;
    }

    function resume() {
        if (!supported || ready()) { updateAccountStatus(); return; }
        const login = session();
        if (!login) {
            disconnect();
            refreshAccount(true);
            return;
        }
        if (trusted(login)) {
            connect(login, true);
            refreshAccount(true);
            return;
        }
        // 不同站点可能有不同会话令牌。不能只凭本地声明的用户 ID 读取账号数据。
        if (key) { disconnect(); refreshAccount(true); }
        const request = ++verifying;
        verificationError = null;
        updateAccountStatus();
        const params = new URLSearchParams({ user_id: login[0], token: login[1] });
        function valid() {
            const current = session();
            return request === verifying && current && current[0] === login[0] && current[1] === login[1];
        }
        const measure = sppDiagnostics.start('error.verify');
        $.ajax({ url: defaultSConf.cloudapi + 'CheckSession&' + params, type: 'POST', dataType: 'json', timeout: 20000 })
            .done((result, status, xhr) => {
                if (!valid()) return;
                if (result?.ret == 200 && result.data?.is_login == true &&
                    (result.data.user_id == null || String(result.data.user_id) === String(login[0]))) {
                    connect(login, true);
                    refreshAccount(true);
                    return;
                }
                verificationError = requestProblem('error.verify', {
                    data: result, trace: measure(xhr, status),
                    reason: result?.ret == 200 && result.data?.is_login != null ? 'error.session' : undefined
                });
                updateAccountStatus();
            })
            .fail((xhr, status) => {
                if (!valid()) return;
                verificationError = requestProblem('error.verify', { xhr, status, trace: measure(xhr, status) });
                updateAccountStatus();
            });
    }

    function signIn(id, token) {
        localStorage.setItem('logindata', JSON.stringify([id, token]));
        if (!supported) { updateAccountStatus(); return; }
        connect([id, token], false);
        refreshAccount(true);
    }

    if (supported && trusted(initial)) connect(initial, true);
    return { getItem, write, resume, signIn, disconnect, ready, status, unavailable,
        setItem: (field, value) => write({ [field]: value }),
        removeItem: field => write({ [field]: null }),
        get active() { return !!key; }
    };
}

// 初始化时 UI 模块还未创建。先记录设置异常，等语言确定后再显示。
let configNotice;
function readConfig(upgrade = false) {
    try {
        const raw = accountData.getItem('StickerConf');
        const saved = JSON.parse(raw ?? '{}');
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
            const config = createConfig(saved);
            // 原地补齐外观、上传设置和分站规则，保留接口、贴纸、分组和看板位置。
            if (upgrade && raw != null && config.version !== saved.version) {
                try { accountData.setItem('StickerConf', JSON.stringify(config)); }
                catch { configNotice = 'error.configWrite'; }
            }
            return config;
        }
    } catch { /* 保留不能读取的原始记录。 */ }
    configNotice = 'error.configRead';
    return createConfig();
}

// 写入前重新读取其他标签页的改动，只有“全部初始化”会重建整份配置。
function saveConfig(changes, resetAll = false, related = {}) {
    const latest = readConfig();
    const next = resetAll ? createConfig({ lcimglists: latest.lcimglists }) : { ...latest, ...changes };
    try {
        accountData.write({ ...related, StickerConf: JSON.stringify(next) });
    } catch (exception) {
        displaySettings();
        displayLocalGroups();
        stickerImages.settings();
        $('.stickerpp-language').val(customize.language);
        sppUi.failure(accountData.active && !accountData.ready() ? 'common.accountChanged' : 'error.configWrite', { source: 'settings', exception });
        return false;
    }
    configNotice = null;
    applyConfig(next);
    return true;
}

// Bangumi 的时间线、设置等页面也可能动态出现讨论框，先保留菜单，等真正编辑时再读写账号数据。
let accountData, firstUse = false, customize = createConfig();
let UserSmileList = [], onlineRaw, onlineGroups = [], onlineLoad = null, iApi, cApi;
function initializeProfile() {
    accountData = createAccountData();
    firstUse = accountData.getItem('StickerConf') == null;
    customize = readConfig(true);
    try {
        if (!configNotice && firstUse) accountData.setItem('StickerConf', JSON.stringify(customize));
        // 新支持的站点从未保存过旧脚本缓存，不清理可能属于网站的同名记录。
        if (!isBangumiSite()) {
            if (!configNotice && firstUse) localStorage.removeItem('Alertless');
            if (firstUse) accountData.removeItem('onlineraws');
            sessionStorage.removeItem('localSmile');
            sessionStorage.removeItem('OnlineSmile');
        }
    } catch { configNotice = 'error.configWrite'; }
    UserSmileList = readUserStickers() || [];
    UserSmileList.forEach((url, index) => UsersSmileList.push(url + '#num=' + (index + 1)));
    iApi = customize.imgapi;
    cApi = customize.cloudapi;
    onlineRaw = accountData.getItem('onlineraws');
    onlineGroups = readOnlineGroups();
}
if (siteControls.running && !isBangumiSite()) initializeProfile();
uiLanguage = resolveLanguage(customize.language);

// 网站是否为KF
if (!isBangumiSite()) for (i = 0; i < check.length; i++) { if (window.location.href.indexOf(check[i]) > -1) { isKF = true; break; } }
// 网站是否为KfMobile
const isKfMobile = !isBangumiSite() && typeof Info !== 'undefined' && typeof Info.imgPath !== 'undefined';
let kfImgPath = typeof imgpath !== 'undefined' ? imgpath : ''; if (isKfMobile) kfImgPath = Info.imgPath;
// 是否为移动端页面
isMobile = new URLSearchParams(window.location.search).get('mobile') === '2' ||
    window.location.pathname.includes('/simple/') ||
    (isKF && !!document.querySelector('link[rel~="stylesheet"][href*="phone_beautify.css"]'));
// 检测多重引用
for (i = 0; i < mqcheck.length; i++) { if (window.location.href.indexOf(mqcheck[i]) > -1) { isMQ = true; } }


/**
 * 初始化表情图片
 */
// 灰企鹅
if (isKF) {
    for (i = 1; i < 49; i++) { KfSmileList.push(`/${kfImgPath}/post/smile/em/em${(i) > 9 ? i : ('0' + i)}.gif`); KfSmileCodeList.push(`[s:${i + 9}]`); }
    for (i = 1; i < 204; i++) { KfSmileList.push(`https://sticker.inari.site/pesoguin/${i}.gif`); KfSmileCodeList.push(`[img]https://sticker.inari.site/pesoguin/${i}.gif[/img]`); }
}
else {
    for (i = 1; i < 49; i++) { KfSmileList.push(`https://sticker.inari.site/pesoguin/em${i}.gif`); }
    for (i = 1; i < 204; i++) { KfSmileList.push(`https://sticker.inari.site/pesoguin/${i}.gif`); }
}
// 随机
RandomSmileList.push(`https://sticker.inari.site/yukika/${Math.ceil(Math.random() * 6)}.jpg`);
for (i = 0; i < 29; i++) { RandomSmileList.push(`https://sticker.inari.site/rwebp/${Math.ceil(Math.random() * 6930)}.webp`); }
for (i = 1; i < 10; i++) { RandomSmileList.push(`https://sticker.inari.site/rgif/${Math.ceil(Math.random() * 2555)}.gif`); }

// 只加载仍被选中的在线组，兼容旧数据中字符串类型的 ID。
function readOnlineGroups() {
    if (!customize.olimglists.length || !onlineRaw) return [];
    try {
        const groups = JSON.parse(onlineRaw);
        const byId = new Map(groups.filter(isStickerGroup).map(group => [Number(group.id), group]));
        return [...new Set(customize.olimglists)].filter(id => byId.has(id))
            .map(id => ({ ...byId.get(id), id }));
    } catch (error) {
        console.warn(tr('error.storedPacks'));
        return [];
    }
}

// 打开贴纸面板时再生成地址，当前页面的面板会复用这些图片。
function groupImages(group, limit = Infinity) {
    const urls = [];
    for (let i = 0; i < group.numstart.length; i++) {
        for (let n = Number(group.numstart[i]); n < group.numend[i]; n++) {
            urls.push(group.url1[i] + n + group.url2[i]);
            if (urls.length >= limit) return urls;
        }
    }
    return urls;
}


/**
 * 表情菜单
*/
MenuList['Kaomoji'] = {
    datatype: 'plain',
    get title() { return tr('menu.kaomoji'); },
    get desc() { return tr('menu.kaomoji'); },
    addr: [
        '(●・ 8 ・●)', '╰(๑◕ ▽ ◕๑)╯', '(ゝω・)', '〜♪♪', '(ﾟДﾟ≡ﾟДﾟ)', '(＾o＾)ﾉ', '(|||ﾟДﾟ)', '(`ε´ )', '(╬ﾟдﾟ)', '(|||ﾟдﾟ)', '(￣∇￣)', '(￣3￣)', '(￣ｰ￣)',
        '(￣ . ￣)', '(￣︿￣)', '(￣︶￣)', '(*´ω`*)', '(・ω・)', '(⌒▽⌒)', '(￣▽￣）', '(=・ω・=)', '(･∀･)', '(｀・ω・´)', '(〜￣△￣)〜', '(°∀°)ﾉ', '(￣3￣)',
        '╮(￣▽￣)╭', '( ´_ゝ｀)', 'のヮの', '(ﾉ؂< ๑）诶嘿☆～', '(<_<)', '(>_>)', '(;¬_¬)', '(▔□▔)/', '(ﾟДﾟ≡ﾟдﾟ)!?', 'Σ(ﾟдﾟ;)', 'Σ( ￣□￣||)', '(´；ω；`)',
        '（/TДT)/', '(^・ω・^ )', '(｡･ω･｡)', '(oﾟωﾟo)', '(●￣(ｴ)￣●)', 'ε=ε=(ノ≧∇≦)ノ', '(´･_･`)', '(-_-#)', '（￣へ￣）', '(￣ε(#￣) Σ', 'ヽ(`Д´)ﾉ', '( ´ρ`)',
        '(╯°口°)╯(┴—┴', '（#-_-)┯━┯', '_(:3」∠)_', '(笑)', '(汗)', '(泣)', '(苦笑)', '(´・ω・`)', '(╯°□°）╯︵ ┻━┻', '(╯‵□′)╯︵┻━┻', '( ﾟωﾟ)',
        '(　^ω^)', '(｡◕∀◕｡)', '/( ◕‿‿◕ )\\', 'ε٩( º∀º )۶з', '(￣ε(#￣)☆╰╮(￣▽￣///)', '（●´3｀）~♪', '_(:з」∠)_', 'хорошо!', '＼(^o^)／', '(•̅灬•̅ )',
        '(ﾟДﾟ)', '(；°ほ°)', 'ε=ε=ε=┏(゜ロ゜;)┛', '⎝≧⏝⏝≦⎠', 'ヽ(✿ﾟ▽ﾟ)ノ', '|•ω•`)', '小学生は最高だぜ！！', '焔に舞い上がるスパークよ、邪悪な異性交際に、天罰を与え！'
    ]
};
function isStickerGroup(group) {
    return group && group.name && Array.isArray(group.numstart) && group.numstart.length > 0 &&
        [group.numend, group.url1, group.url2].every(values => Array.isArray(values) && values.length === group.numstart.length) &&
        group.numstart.every((start, i) => Number.isSafeInteger(Number(start)) &&
            Number.isSafeInteger(Number(group.numend[i])) && Number(group.numend[i]) > Number(start) &&
            typeof group.url1[i] === 'string' && typeof group.url2[i] === 'string');
}
function buildMenus() {
    // 标签和要插入的内容放在一起，切换语言时只翻译说明和模板里的占位文字。
    const shortcuts = [
        ['[sell=100][/sell]', tr('menu.sell')],
        ['[quote][/quote]', tr('menu.quote')],
        ['[backcolor=#000][color=#000]' + tr('menu.typeHere') + '[/color][/backcolor]', tr('menu.blackout')],
        ['[hide=100][/hide]', isKF ? tr('menu.hideKf') : tr('menu.hide')],
        ['[code][/code]', tr('menu.insertCode')],
        ['[strike][/strike]', tr('menu.strike')],
        ['[fly][/fly]', isKF ? tr('menu.flyKf') : tr('menu.fly')],
        ['[color=#00FF00][/color]', tr('menu.textColor')],
        ['[b][/b]', tr('menu.bold')],
        ['[u][/u]', tr('menu.underline')],
        ['[i][/i]', tr('menu.italic')],
        ['[hr]', tr('menu.rule')],
        ['[backcolor=][/backcolor]', tr('menu.background')],
        ['[url=][/url]', tr('menu.insertLink')],
        ['[img][/img]', tr('menu.insertImage')],
        ['[url=][img][/img][/url]', tr('menu.insertLinkedImage')],
        ['[table][/table]', isKF ? tr('menu.tableKf') : tr('menu.table')],
        ['[tr][/tr]', tr('menu.row')],
        ['[td][/td]', tr('menu.cell')],
        ['[align=left][/align]', tr('menu.left')],
        ['[align=center][/align]', tr('menu.center')],
        ['[align=right][/align]', tr('menu.right')],
        ['[audio][/audio]', tr('menu.audio')]
    ];
    if (isKF) {
        shortcuts.push(
            ['[video][/video]', tr('menu.videoKf')],
            ['[email][/email]', tr('menu.email')],
            ['[list][/list]', tr('menu.list')],
            ['[/align]' + tr('menu.signatureText'), tr('menu.signature')],
            ['[align=center][img]' + tr('menu.imageUrl') + '[/img][/align][align=center][backcolor=#FFF][size=3]  [b]' +
                tr('menu.captionText') + '[/b]  [/size][/backcolor][/align]', tr('menu.caption')]
        );
    } else {
        shortcuts.push(
            ['[flash=audio][/flash]', tr('menu.flashAudio')],
            ['[video][/video]', tr('menu.video')],
            ['[media][/media]', tr('menu.media')],
            ['[flash][/flash]', tr('menu.flash')],
            ['[email][/email]', tr('menu.email')],
            ['[list][/list]', tr('menu.list')],
            ['[font=' + tr('menu.fontName') + ']' + tr('menu.text') + '[/font]', tr('menu.font')],
            ['[collapse=' + tr('menu.text') + ']' + tr('menu.hiddenText') + '[/collapse]', tr('menu.collapse')],
            ['[dice]d' + tr('menu.floorCount') + '[/dice]', tr('menu.dice')],
            ['[@' + tr('menu.username') + ']' + tr('menu.or') + '[@' + tr('menu.userId') + ']', tr('menu.mention')],
            ['[spoiler=' + tr('menu.spoilerTitle') + '][/spoiler]', tr('menu.spoiler')],
            ['[mediainfo][/mediainfo]', tr('menu.mediaInfo')]
        );
    }
    if (isBangumiSite()) shortcuts.splice(0, shortcuts.length, ...bangumiShortcuts());
    const menus = {
        KfSmile: {
            datatype: isKF ? 'imageLink' : 'image', title: tr('menu.penguin'), desc: tr('menu.penguinDesc'),
            addr: KfSmileList, ref: isKF ? KfSmileCodeList : undefined
        },
        Shortcut: {
            datatype: 'plain', title: isKF ? tr('menu.shortcuts') : tr('menu.bbcode'), desc: tr('menu.bbcodeDesc'),
            addr: shortcuts.map(([code]) => code), ref: shortcuts.map(([, label]) => label)
        },
        Markdown: {
            datatype: 'plain', title: 'MD', desc: tr('toolbar.mdTools'),
            addr: ['> ', '**', '****', '---', '~~~~', '<u></u>', '``', '[]()', '![]()', '# '],
            ref: [
                tr('menu.quote'), tr('menu.italic'), tr('menu.bold'), tr('menu.divider'), tr('menu.strike'),
                tr('menu.underline'), tr('menu.code'), tr('menu.link'), tr('menu.image'), tr('menu.heading')
            ]
        },
        Random: { datatype: 'image', title: tr('menu.random'), desc: tr('menu.randomDesc'), addr: RandomSmileList },
        Userimg: { datatype: 'image', title: tr('menu.custom'), desc: tr('menu.customDesc'), addr: UsersSmileList },
        Kaomoji: MenuList.Kaomoji
    };
    if (isBangumiSite()) menus.Bangumi = bangumiSmileMenu();
    const localGroups = customize.lcimglists.map(index => LocalRaws[index]);
    for (const group of [...localGroups, ...onlineGroups]) {
        if (!isStickerGroup(group)) continue;
        // 在线组重名时保留原有入口，包括个人贴纸和编辑快捷键。
        let key = group.name;
        while (key in menus) key = String(key) + '-' + (group.id || 'local');
        menus[key] = { datatype: 'image', title: group.title, desc: group.desc, group };
    }
    return menus;
}
let menus = accountData ? buildMenus() : {};

// BEGIN GENERATED IMAGES — npm run build:editor

const stickerCache = (() => {
    const prefix = 'StickersPP:images:v1:', imagePrefix = prefix + 'data:';
    const revisionKey = prefix + 'revision', clearKey = prefix + 'cleared';
    const maxBytes = 12 * 1024 * 1024, maxFile = 512 * 1024, maxAge = 30 * 86400;
    const available = typeof GM_getValue === 'function' && typeof GM_setValue === 'function' &&
        typeof GM_deleteValue === 'function' && typeof GM_listValues === 'function' &&
        typeof fetch === 'function' && typeof AbortController === 'function' && typeof FileReader === 'function';
    const entries = new Map(), pending = new Map(), stale = [];
    let bytes = 0, revision, nextExpiry = Infinity;

    function remember(url, key, expires, size) {
        entries.set(url, { key, size, expires });
        nextExpiry = Math.min(nextExpiry, expires);
        bytes += size;
    }

    function remove(url) {
        const entry = entries.get(url);
        GM_deleteValue(entry.key);
        entries.delete(url);
        bytes -= entry.size;
    }

    function syncIndex() {
        const current = GM_getValue(revisionKey, '');
        if (current === revision) return;
        entries.clear();
        stale.length = 0;
        bytes = 0;
        nextExpiry = Infinity;
        const now = Date.now();
        for (const key of GM_listValues()) {
            if (!key.startsWith(imagePrefix)) continue;
            const parts = /^(\d+):(\d+):(.+)$/.exec(key.slice(imagePrefix.length));
            if (!parts || +parts[1] <= now || +parts[2] > maxBytes) {
                stale.push(key);
                continue;
            }
            const url = parts[3], size = +parts[2];
            const duplicate = entries.get(url);
            if (duplicate) {
                stale.push(duplicate.key);
                bytes -= duplicate.size;
            }
            remember(url, key, +parts[1], size);
        }
        revision = current;
    }

    function prune(extra = 0) {
        // has() 只检查索引。失效或重复的键留到正常清理时再删除。
        while (stale.length) GM_deleteValue(stale.pop());
        const now = Date.now();
        if (nextExpiry <= now) {
            nextExpiry = Infinity;
            for (const [url, entry] of entries) {
                if (entry.expires <= now) remove(url);
                else nextExpiry = Math.min(nextExpiry, entry.expires);
            }
        }
        while (bytes + extra > maxBytes && entries.size) remove(entries.keys().next().value);
    }

    function lifetime(headers) {
        const control = headers.get('Cache-Control') || '';
        if (/\b(?:private|no-store|no-cache)\b/i.test(control)) return 0;
        const match = /\bmax-age\s*=\s*"?(\d+)/i.exec(control);
        const seconds = match ? Number(match[1]) - Number(headers.get('Age') || 0) : maxAge;
        return Math.min(maxAge, seconds) * 1000;
    }

    async function download(url, task) {
        const { controller } = task;
        task.timer = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(url, {
            mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
            signal: controller.signal
        });
        if (controller.signal.aborted) return null;
        const ttl = lifetime(res.headers);
        if (!res.ok || !(ttl > 0) || Number(res.headers.get('Content-Length')) > maxFile) {
            controller.abort();
            return null;
        }
        const expires = Date.now() + ttl;
        const blob = await res.blob();
        const type = blob.type.split(';')[0].toLowerCase();
        if (controller.signal.aborted || !blob.size || blob.size > maxFile || !/^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(type)) return null;
        const data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reader.onabort = reject;
            reader.readAsDataURL(blob.slice(0, blob.size, type));
        });
        return { data, expires };
    }

    async function readOrFetch(url, task) {
        syncIndex();
        const entry = entries.get(url);
        if (entry) {
            const data = entry.expires > Date.now() && GM_getValue(entry.key);
            if (typeof data === 'string' && data.length === entry.size && data.startsWith('data:image/')) return data;
            remove(url);
        }
        const generation = GM_getValue(clearKey, '');
        const result = await download(url, task);
        if (!result || task.controller.signal.aborted || result.expires <= Date.now() || GM_getValue(clearKey, '') !== generation) return null;
        syncIndex();
        const { data, expires } = result;
        const size = data.length;
        if (entries.has(url)) remove(url);
        prune(size);
        const key = imagePrefix + expires + ':' + size + ':' + url;
        GM_setValue(key, data);
        remember(url, key, expires, size);
        markChanged();
        return data;
    }

    function markChanged() {
        revision = Date.now() + ':' + Math.random();
        GM_setValue(revisionKey, revision);
    }

    function eligible(url) {
        return available && typeof url === 'string' && /^https:\/\/sticker\.inari\.site\/[^?#]+$/.test(url);
    }

    function has(url) {
        if (!eligible(url)) return false;
        try {
            syncIndex();
            return entries.get(url)?.expires > Date.now();
        } catch {
            revision = undefined;
            return false;
        }
    }

    function discard(url) {
        if (!eligible(url)) return false;
        try {
            syncIndex();
            if (!entries.has(url)) return false;
            remove(url);
            markChanged();
            return true;
        } catch {
            revision = undefined;
            return false;
        }
    }

    // 同一 URL 共用下载任务。单个面板退出只取消自己的等待，最后一个订阅者离开才停下载。
    function load(url, signal) {
        if (!eligible(url) || signal?.aborted) return Promise.resolve(null);
        let task = pending.get(url);
        if (!task) {
            task = { controller: new AbortController(), subscribers: new Set() };
            pending.set(url, task);
            const finish = result => {
                if (pending.get(url) !== task) return;
                pending.delete(url);
                clearTimeout(task.timer);
                for (const done of task.subscribers) done(result);
                task.subscribers.clear();
            };
            task.controller.signal.addEventListener('abort', () => finish(null), { once: true });
            readOrFetch(url, task).then(finish, () => finish(null));
        }
        return new Promise(resolve => {
            // 也兼容 urls.map(stickerCache.load) 传来的数组下标。
            if (typeof signal?.addEventListener !== 'function') {
                task.subscribers.add(resolve);
                return;
            }
            const done = result => {
                signal.removeEventListener('abort', cancel);
                resolve(result);
            };
            const cancel = () => {
                task.subscribers.delete(done);
                resolve(null);
                if (!task.subscribers.size) task.controller.abort();
            };
            task.subscribers.add(done);
            signal.addEventListener('abort', cancel, { once: true });
        });
    }

    function clear() {
        if (!available) return false;
        for (const task of pending.values()) task.controller.abort();
        try {
            GM_setValue(clearKey, Date.now() + ':' + Math.random());
            for (const key of GM_listValues()) {
                if (key.startsWith(imagePrefix)) GM_deleteValue(key);
            }
            GM_deleteValue(revisionKey);
            entries.clear();
            stale.length = 0;
            bytes = 0;
            revision = undefined;
            return true;
        } catch {
            revision = undefined;
            return false;
        }
    }

    function stats() {
        if (available) {
            try {
                syncIndex();
                prune();
                return { count: entries.size, bytes };
            } catch {
                revision = undefined;
            }
        }
        return { count: 0, bytes: 0 };
    }

    return { load, has, discard, clear, stats, available };
})();

// 只观察打开的图片面板。缓存读取和浏览器直接加载共用前台并发上限。
const stickerImages = (() => {
    const maxActive = 6, maxPanels = 3, margin = 64;
    let queue = new Set();
    const jobs = new Map(), watchers = new Map();
    const recency = new WeakMap();
    const failures = new WeakMap();
    let serial = 0;

    function reportFailure(tile, timedOut, started, cacheFallback) {
        const panel = tile.parentElement;
        if (!panel?.isConnected) return;
        const prior = failures.get(panel);
        const reason = timedOut ? 'error.timeout' : navigator.onLine === false ? 'error.offline' : undefined;
        const key = panel.dataset.key;
        const group = key === 'Userimg' ? 'personal' : key === 'Random' ? 'random'
            : key === 'KfSmile' || key === 'Bangumi' || LocalRaws.includes(menus[key]?.group) ? 'builtin' : 'online';
        const image = { group, number: Number(tile.dataset.number), elapsedMs: Math.round(performance.now() - started), cacheFallback };
        const report = sppDiagnostics.record({ key: 'diagnostics.imageFailed', reason }, 'stickers', { previous: prior?.report, image });
        const button = prior?.button || sppDiagnostics.copyButton(report, { inline: true });
        if (prior) sppDiagnostics.bind(button, report);
        else panel.after(button);
        failures.set(panel, { report, button });
    }

    function label(tile) {
        const state = tile.dataset.state;
        const key = state === 'ready' ? 'image.insert' : state === 'error' ? 'image.retry' : 'image.loading';
        const title = tr(key, { number: tile.dataset.number });
        tile.setAttribute('aria-label', title);
        if (state === 'error') tile.title = title;
        else tile.removeAttribute('title');
    }

    function status(tile, state) {
        tile.dataset.state = state;
        const busy = state === 'loading' || state === 'queued';
        tile.setAttribute('aria-busy', String(busy));
        tile.disabled = busy || state === 'idle';
        label(tile);
    }

    function createTile(url, code, number) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'stickerpp-tile';
        tile.dataset.number = number;
        const img = document.createElement('img');
        img.className = 'stickerpp-smile';
        img.dataset.src = url;
        if (code) img.dataset.code = code;
        img.alt = tr('toolbar.image');
        img.width = img.height = 60;
        img.decoding = 'async';
        tile.appendChild(img);
        status(tile, 'idle');
        return tile;
    }

    function start(tile) {
        const started = performance.now();
        const img = tile.firstElementChild;
        const url = img.dataset.src;
        const controller = stickerCache.available && customize.cacheImages ? new AbortController() : null;
        let deadline, cacheFallback = false;
        const current = () => jobs.get(tile) === cancel;
        function end(state, timedOut = false) {
            if (!current()) return;
            jobs.delete(tile);
            clearTimeout(deadline);
            img.onload = img.onerror = null;
            if (state === 'ready') watchers.get(tile.parentNode)?.unobserve?.(tile);
            else img.removeAttribute('src');
            status(tile, state);
            if (state === 'error') reportFailure(tile, timedOut, started, cacheFallback);
            if (state !== 'idle') pump();
        }
        function cancel() {
            controller?.abort();
            end('idle');
        }
        function show(data) {
            if (!current()) return;
            if (!img.isConnected) { cancel(); pump(); return; }
            // 设置 src 后还要等实际 load/error，直链也不能提前归还并发名额。
            clearTimeout(deadline);
            img.onload = () => end('ready');
            img.onerror = () => {
                if (!current()) return;
                if (!data) { end('error'); return; }
                cacheFallback = true;
                stickerCache.discard(url);
                show(null);
            };
            deadline = setTimeout(() => end('error', true), 15000);
            img.src = data || url;
        }
        jobs.set(tile, cancel);
        status(tile, 'loading');
        if (!url) end('error');
        else if (controller) stickerCache.load(url, controller.signal).then(show);
        else show(null);
    }

    function pump() {
        while (jobs.size < maxActive && queue.size) {
            const tile = queue.values().next().value;
            queue.delete(tile);
            if (tile.isConnected && tile.dataset.state === 'queued') start(tile);
        }
    }

    function enqueue(tile) {
        if (tile.dataset.state !== 'idle') return;
        status(tile, 'queued');
        queue.add(tile);
    }

    function leave(tile) {
        if (queue.delete(tile)) status(tile, 'idle');
        jobs.get(tile)?.();
    }

    function retry(tile) {
        if (tile.dataset.state !== 'error') return;
        // 用户主动重试时排在预读行之前，仍然遵守并发上限。
        status(tile, 'queued');
        const panel = tile.parentElement;
        if (!panel.querySelector('[data-state="error"]')) {
            failures.get(panel)?.button.remove();
            failures.delete(panel);
        }
        queue = new Set([tile, ...queue]);
        pump();
    }

    // 不支持 IntersectionObserver 时按可见行计算窗口，不一次性发起整组请求。
    function watchRows(panel) {
        const tiles = panel.children;
        let previous = new Set();
        function scan() {
            const width = panel.clientWidth || 320;
            const columns = Math.max(1, Math.floor((width - 10) / 60));
            const first = Math.max(0, Math.floor((panel.scrollTop - margin) / 60)) * columns;
            const end = Math.min(tiles.length, Math.ceil((panel.scrollTop + (panel.clientHeight || 120) + margin) / 60) * columns);
            const next = new Set();
            for (let i = first; i < end; i++) next.add(tiles[i]);
            for (const tile of previous) if (!next.has(tile)) leave(tile);
            for (const tile of next) enqueue(tile);
            previous = next;
            pump();
        }
        panel.addEventListener('scroll', scan, { passive: true });
        window.addEventListener('resize', scan);
        scan();
        return () => {
            panel.removeEventListener('scroll', scan);
            window.removeEventListener('resize', scan);
        };
    }

    function observe(panel) {
        if (!panel.classList.contains('stickerpp-image-panel') || watchers.has(panel)) return;
        const failure = failures.get(panel);
        if (failure) panel.after(failure.button);
        recency.set(panel, ++serial);
        const panels = Array.from(panel.parentElement.querySelectorAll('.stickerpp-image-panel'));
        if (panels.length > maxPanels) {
            const oldest = panels.sort((a, b) => recency.get(a) - recency.get(b))[0];
            disconnect(oldest);
            oldest.remove();
        }
        if (typeof IntersectionObserver !== 'function') {
            watchers.set(panel, { disconnect: watchRows(panel) });
            return;
        }
        const observer = new IntersectionObserver(entries => {
            if (watchers.get(panel) !== observer) return;
            // 向下跳滚时，上方预读行可能排在当前画面前面。
            const buffer = [];
            for (const { target, isIntersecting, boundingClientRect: rect, rootBounds } of entries) {
                if (!isIntersecting) leave(target);
                else if (rootBounds && rect && (rect.bottom <= rootBounds.top + margin || rect.top >= rootBounds.bottom - margin)) {
                    buffer.push(target);
                } else enqueue(target);
            }
            for (const tile of buffer) enqueue(tile);
            pump();
        }, { root: panel, rootMargin: margin + 'px 0px' });
        watchers.set(panel, observer);
        for (const tile of panel.children) {
            if (tile.dataset.state !== 'ready') observer.observe(tile);
        }
    }

    function disconnect(panel) {
        for (const [root, watcher] of watchers) {
            if (panel && panel !== root) continue;
            failures.get(root)?.button.remove();
            watcher.disconnect();
            watchers.delete(root);
        }
        for (const tile of queue) if (!panel || tile.parentNode === panel) leave(tile);
        for (const tile of jobs.keys()) if (!panel || tile.parentNode === panel) leave(tile);
        pump();
    }

    function hidePanels(container, except) {
        container.find('.stickerpp-smile-panel').each(function () {
            if (this === except || this.style.display === 'none') return;
            disconnect(this);
            this.style.display = 'none';
        });
        $('.stickerpp-zoom-in').remove();
    }

    const attempted = new Set();
    let timer, generation = 0, budget = 48, bytes = 0;
    // 预取仅覆盖内置公共图源，优先最近打开的常用组。随机组和用户自定义地址不参与。
    function warmList() {
        const last = localStorage.getItem('StickerPP:lastGroup');
        const keys = [...new Set([last, ...customize.lcimglists.map(i => LocalRaws[i]?.name), 'KfSmile'])];
        const lists = [];
        for (const key of keys) {
            const menu = menus[key];
            if (!menu || (key !== 'KfSmile' && !LocalRaws.includes(menu.group))) continue;
            const urls = menu.group ? groupImages(menu.group, 48) : menu.addr;
            lists.push(urls.filter(url => /^https:\/\/sticker\.inari\.site\/[^?#]+$/.test(url)).slice(0, 48));
        }
        const result = new Set();
        if (last && lists.length) lists[0].slice(0, 24).forEach(url => result.add(url));
        for (let n = 0; n < 48 && result.size < 48; n++) {
            for (const list of lists) if (list[n]) result.add(list[n]);
        }
        return Array.from(result).slice(0, 48);
    }

    function schedule(stop = false) {
        clearTimeout(timer);
        const turn = ++generation;
        if (stop || !customize.cacheImages || !customize.preloadImages || !stickerCache.available || !budget) return;
        let candidates;
        const wait = ms => {
            if (turn !== generation) return;
            timer = setTimeout(() => {
                if (window.requestIdleCallback) window.requestIdleCallback(batch);
                else batch();
            }, ms);
        };
        async function batch() {
            if (turn !== generation || !budget || bytes >= 8 * 1024 * 1024) return;
            const net = navigator.connection;
            if (document.hidden || navigator.onLine === false || net?.saveData || /2g/.test(net?.effectiveType)) return;
            if (jobs.size || queue.size) { wait(1500); return; }
            if (!candidates) candidates = warmList();
            const urls = [];
            while (candidates.length && urls.length < Math.min(budget, 2)) {
                const url = candidates.shift();
                if (attempted.has(url) || stickerCache.has(url)) continue;
                attempted.add(url);
                urls.push(url);
            }
            if (!urls.length) return;
            budget -= urls.length;
            const results = await Promise.all(urls.map(url => stickerCache.load(url)));
            for (const result of results) if (result) bytes += result.length;
            if (candidates.length && budget) wait(1500);
        }
        wait(6000);
    }

    function settings() {
        const { count, bytes } = stickerCache.stats();
        $('.stickerpp-cache-use').prop('checked', stickerCache.available && customize.cacheImages).prop('disabled', !stickerCache.available);
        $('.stickerpp-cache-warm').prop('checked', stickerCache.available && customize.cacheImages && customize.preloadImages)
            .prop('disabled', !stickerCache.available || !customize.cacheImages);
        $('.stickerpp-cache-info').text(stickerCache.available
            ? tr('settings.cacheInfo', { count, size: (bytes / 1048576).toFixed(1) })
            : tr('settings.browserCache'));
        $('.stickerpp-cache-clear').prop('disabled', !stickerCache.available);
        $('.spp-cache-meter').prop('hidden', !stickerCache.available).val(bytes);
    }

    return { createTile, observe, disconnect, hidePanels, retry, label, schedule, settings };
})();

// 用透明 SVG 路径接收输入，图片仅负责显示。浏览器可直接把透明处的按下、滚动、选区交给论坛。
function mascotShape(image) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    // 常规看板逐像素采样。限制大图的读回面积和极碎轮廓的路径长度。
    for (const limit of [512, 256, 128]) {
        const scale = Math.min(1, limit / longest);
        const w = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        const h = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        context.drawImage(image, 0, 0, w, h);
        const pixels = context.getImageData(0, 0, w, h).data;
        const spans = [];
        // 每行按连续非透明区间生成矩形。保留半透明边缘和轮廓内部的空洞。
        for (let y = 0; y < h && spans.length <= 8192; y++) {
            let left = -1;
            for (let x = 0; x <= w; x++) {
                if (x < w && pixels[(y * w + x) * 4 + 3]) {
                    if (left < 0) left = x;
                } else if (left >= 0) {
                    spans.push(`M${left} ${y}H${x}v1H${left}Z`);
                    left = -1;
                }
            }
        }
        // 最后一档最多 128 × 64 个区间，即使是棋盘格也能完整表示。
        if (spans.length <= 8192) return { viewBox: '0 0 ' + w + ' ' + h, path: spans.join('') };
    }
}

function setupMascot() {
    const mobile = isKfMobile || isMobile;
    const positionKey = mobile ? 'imgmoveMb' : 'imgmovePc';
    const box = document.createElement('div');
    box.id = 'stickerppkanban';
    box.style.cssText = 'position:fixed;z-index:88;pointer-events:none;user-select:none';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;touch-action:none';
    const hit = document.createElementNS(svg.namespaceURI, 'path');
    hit.style.cssText = 'fill:none;stroke:none;pointer-events:fill;cursor:pointer';
    svg.appendChild(hit);

    // 跨域图源可能只允许显示。此时仅用可见的小按钮操作，不让未知的透明区域挡住网页。
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.dataset.sppTitle = 'mascot.handle';
    handle.style.cssText = 'position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;padding:0;border:1px solid #fff9;background:#263449dc;color:white;cursor:move;pointer-events:auto;touch-action:none';
    handle.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style="display:block;margin:auto;pointer-events:none"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M2 10H18M10 2V18M5 7L2 10L5 13M15 7L18 10L15 13M7 5L10 2L13 5M7 15L10 18L13 15"/></svg>';
    box.appendChild(svg);
    document.body.appendChild(box);

    let start, frame, image, source;
    // 手机页的固定看板可能正好盖住快捷回复按钮。用看板所在的矩形作为观察区，
    // 滚动时由浏览器判断相交，避让期间不改动保存的位置，也不反复读布局。
    let avoidance, pending;
    function overlap(covered) {
        box.style.visibility = covered ? 'hidden' : '';
        box.style.clipPath = covered ? 'inset(100%)' : '';
    }
    function observeEditors() {
        if (typeof IntersectionObserver !== 'function' || typeof requestAnimationFrame !== 'function' || pending) return;
        pending = requestAnimationFrame(() => {
            pending = null;
            avoidance?.disconnect();
            avoidance = null;
            if (start || box.hidden || !editors.length || (!mobile && !window.matchMedia?.('(max-width: 640px) and (pointer: coarse)').matches)) {
                overlap(false);
                return;
            }
            const rect = box.getBoundingClientRect();
            if (!rect.width || !rect.height) { overlap(false); return; }
            // PHPWind 的简洁版使用混杂模式，html.clientHeight 是整篇帖子高度。
            const viewport = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
            const margins = [-rect.top, rect.right - viewport.clientWidth, rect.bottom - viewport.clientHeight, -rect.left];
            const covered = new Set();
            const observer = avoidance = new IntersectionObserver(entries => {
                if (observer !== avoidance || start) return;
                for (const entry of entries) {
                    const area = entry.intersectionRect;
                    if (entry.isIntersecting && area.width > 0 && area.height > 0) covered.add(entry.target);
                    else covered.delete(entry.target);
                }
                overlap(covered.size > 0);
            }, { rootMargin: margins.map(n => Math.ceil(n) + 'px').join(' ') });
            for (const state of editors) {
                observer.observe(state.container);
                observer.observe(state.textArea);
                observer.observe(state.tools);
                const form = state.textArea.form;
                for (const button of form?.querySelectorAll('button[type="submit"],input[type="submit"],[name="Submit"]') || []) {
                    observer.observe(button);
                }
            }
        });
    }
    if (typeof IntersectionObserver === 'function') {
        if (typeof ResizeObserver === 'function') new ResizeObserver(observeEditors).observe(box);
        window.addEventListener('resize', observeEditors);
    }
    function position(point) {
        // 百分比由浏览器在窗口缩放时自动重新计算，无须监听 resize 和读取存储。
        const valid = Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
        box.style.left = valid ? point[0] * 100 + '%' : '5px';
        box.style.top = valid ? point[1] * 100 + '%' : mobile ? '300px' : '100px';
    }

    function show(src, retry = false) {
        if (!retry && source === src) return;
        source = src;
        if (start) {
            if (box.hasPointerCapture(start.id)) box.releasePointerCapture(start.id);
            stopDrag();
        }
        hit.removeAttribute('d');
        handle.remove();
        // 用独立的图片节点区分新旧请求，切图时立即清除旧轮廓。
        const next = document.createElement('img');
        next.className = 'stickerppkanban';
        next.alt = '';
        next.style.cssText = 'display:block;width:100%;height:auto;padding:0;margin:0;border:0;pointer-events:none';
        next.draggable = false;
        if (image) image.replaceWith(next);
        else box.prepend(next);
        image = next;
        if (!src) return;
        next.onload = () => {
            if (image !== next || !next.naturalWidth) return;
            observeEditors();
            if (!retry) {
                try {
                    const shape = mascotShape(next);
                    svg.setAttribute('viewBox', shape.viewBox);
                    hit.setAttribute('d', shape.path);
                    return;
                } catch { /* 浏览器限制 Canvas 读取时仍能用按钮操作。 */ }
            }
            box.appendChild(handle);
            translateControls(box);
        };
        // 先匿名加载跨站图片。无 CORS 时用普通 img 重试一次，失败图片不拦截输入。
        if (!retry && !/^data:/i.test(src)) {
            const url = document.createElement('a');
            url.href = src;
            if (/^https?:$/.test(url.protocol) && url.origin !== location.origin) {
                next.crossOrigin = 'anonymous';
                next.onerror = () => { if (image === next) show(src, true); };
            }
        }
        next.src = src;
    }

    function update() {
        const size = Math.floor(Number(customize.kanbansize) / (mobile ? 2 : 1));
        const hidden = customize.showMascot === false || !customize.kanbanimg || customize.kanbanimg === nullimg ||
            !(size > 0) || Number(customize.kbopacity) <= 0 || (isBangumiSite() && !editors.length);
        box.hidden = hidden;
        box.style.display = hidden ? 'none' : 'block';
        observeEditors();
        show(hidden ? null : customize.kanbanimg);
        if (hidden) return;
        box.style.width = 128 * size / 100 + 'px';
        box.style.opacity = Number(customize.kbopacity) / 100;
        if (!start) {
            let point;
            try { point = JSON.parse(accountData.getItem(positionKey) || 'null'); }
            catch { console.warn(tr('error.legacyData'), positionKey); }
            position(point);
        }
    }

    function upload() {
        const candidates = editors.filter(isVisibleEditor);
        const target = chooseEditor(candidates);
        if (target) target.picker.click();
        else if (candidates.length > 1) sppUi.notice('dialog.multipleEditors');
    }
    handle.addEventListener('click', event => { if (event.detail === 0) upload(); });
    box.addEventListener('pointerdown', event => {
        if (start || event.button !== 0 || !event.isPrimary) return;
        if (event.target !== hit && !handle.contains(event.target)) return;
        const bounds = box.getBoundingClientRect();
        start = { id: event.pointerId, left: bounds.left, top: bounds.top, x: event.clientX, y: event.clientY };
        box.setPointerCapture(event.pointerId);
    });
    box.addEventListener('pointermove', event => {
        if (start?.id !== event.pointerId) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!start.point && Math.abs(dx) + Math.abs(dy) < 4) return;
        start.point = [
            Math.min(mobile ? 0.82 : 0.95, Math.max(0, (start.left + dx) / window.innerWidth)),
            Math.min(mobile ? 0.99 : 0.9, Math.max(0, (start.top + dy) / window.innerHeight))
        ];
        if (!frame) frame = requestAnimationFrame(() => { frame = null; if (start) position(start.point); });
    });
    function stopDrag() {
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        start = null;
    }
    function finish(event) {
        if (start?.id !== event.pointerId) return;
        const point = start.point;
        stopDrag();
        if (point) {
            position(point);
            observeEditors();
            try { accountData.setItem(positionKey, JSON.stringify(point)); }
            catch (exception) { sppUi.failure('error.position', { source: 'mascot', exception }); }
        } else if (event.type === 'pointerup' && box.contains(document.elementFromPoint(event.clientX, event.clientY))) {
            upload();
        }
    }
    box.addEventListener('pointerup', finish);
    box.addEventListener('pointercancel', finish);
    box.addEventListener('lostpointercapture', finish);
    update();
    return { update, box, observeEditors };
}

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

// 从任意角落拖动。固定比例先化为整数倍，再约束在当前可见像素内。
function cropRegion(a,b,ratio,width,height) {
    const [rw,rh] = ratio.split(':').map(Number);
    const ax = Math.round(a.x), ay = Math.round(a.y);
    const dx = Math.round(b.x)-ax, dy = Math.round(b.y)-ay;
    let w = Math.abs(dx), h = Math.abs(dy);
    if (rw && rh) {
        const n = Math.floor(Math.min(w/rw,h/rh));
        w = n*rw;
        h = n*rh;
    }
    if (!w || !h || w>width || h>height) return null;
    return {x:dx < 0 ? ax-w : ax, y:dy < 0 ? ay-h : ay, w,h};
}

function imageCropControls(paper,dimensions,apply,changed) {
    const {node,button,label} = sppUi;
    const controls = node('div','photo-crop-controls');
    const ratio = node('select','photo-ratio');
    ratio.dataset.sppTitle = 'photo.ratio';
    const free = label('option','','photo.free');
    free.value = 'free';
    ratio.append(free);
    for (const key of ['1:1','4:3','3:4','16:9','9:16']) ratio.append(node('option','',key));
    const frame = node('div','photo-crop-frame');
    for (const corner of ['nw','ne','sw','se']) frame.append(node('i',corner));
    const size = node('span','photo-crop-size');
    size.setAttribute('role','status');
    const cancel = button('photo.clearCrop',()=>set(null),'quiet');
    const confirm = button('photo.apply',()=>{
        if (!region) return;
        const selection = region;
        set(null);
        apply(selection);
    },'soft','check');
    controls.append(ratio,size,cancel,confirm);
    paper.append(frame);
    let region = null;
    function set(rect) {
        region = rect;
        frame.hidden = !rect;
        size.textContent = rect ? rect.w+' × '+rect.h : '';
        if (rect) {
            const [w,h] = dimensions();
            Object.assign(frame.style,{left:100*rect.x/w+'%',top:100*rect.y/h+'%',
                width:100*rect.w/w+'%',height:100*rect.h/h+'%'});
        }
        changed();
    }
    ratio.addEventListener('change',()=>{
        const [w,h] = dimensions();
        const next = cropRegion({x:0,y:0},{x:w,y:h},ratio.value,w,h);
        if (next) {
            next.x = Math.floor((w-next.w)/2);
            next.y = Math.floor((h-next.h)/2);
        }
        set(ratio.value === 'free' ? null : next);
    });
    function start(op) {
        op.previous = region;
        if (!region) return;
        const {x,y} = op.a;
        const right = region.x + region.w, bottom = region.y + region.h;
        const [w,h] = dimensions();
        const size = paper.getBoundingClientRect();
        const dx = Math.min(region.w/3, 16*w/size.width), dy = Math.min(region.h/3, 16*h/size.height);
        const west = Math.abs(x-region.x) <= dx, north = Math.abs(y-region.y) <= dy;
        if ((west || Math.abs(x-right) <= dx) && (north || Math.abs(y-bottom) <= dy)) {
            op.anchor = {x:west ? right : region.x, y:north ? bottom : region.y};
            return;
        }
        op.move = x>region.x && x<right && y>region.y && y<bottom;
    }
    function update(op) {
        const [width,height] = dimensions();
        if (!op.move) {
            set(cropRegion(op.anchor || op.a,op.b,ratio.value,width,height) || op.previous);
            return;
        }
        const {x,y,w,h} = op.previous;
        set({x:Math.max(0,Math.min(width-w,x+Math.round(op.b.x-op.a.x))),
            y:Math.max(0,Math.min(height-h,y+Math.round(op.b.y-op.a.y))),w,h});
    }
    frame.hidden = true;
    return {controls,start,update,clear:()=>set(null),cancel:op=>set(op.previous),
        get active(){return !!region;},
        lock(locked) {
            ratio.disabled = locked;
            cancel.disabled = confirm.disabled = locked || !region;
        }};
}

// 编辑过程仅保留一份解码图和绘图命令。保存和上传各从原图重绘，缩放预览不降低导出画质。
function imageScene(bitmap) {
    const history = [], future = [];
    const {width, height} = bitmap;
    const original = {x:0,y:0,w:width,h:height};
    let box = original;
    let turn = 0;
    function dimensions(limit) {
        const k = Math.min(1, limit / Math.max(box.w,box.h));
        const w = Math.max(1, Math.round(box.w * k)), h = Math.max(1, Math.round(box.h * k));
        return turn % 2 ? [h, w] : [w, h];
    }

    // 裁剪框始终记录在未旋转的原图中。标注按落笔时的裁剪框和方向映射到当前视图。
    function cropBox({x,y,w,h}) {
        const right = box.w - y - h, bottom = box.h - x - w;
        const [left,top] = [[x,y],[y,bottom],[box.w-x-w,box.h-y-h],[right,x]][turn];
        return {x:box.x+left, y:box.y+top, w:turn%2?h:w, h:turn%2?w:h};
    }
    function orient(ctx, angle, from) {
        const [w,h] = dimensions(Infinity);
        const {canvas} = ctx;
        ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, canvas.width / 2, canvas.height / 2);
        ctx.rotate(turn * Math.PI / 2);
        ctx.translate(from.x-box.x+(from.w-box.w)/2, from.y-box.y+(from.h-box.h)/2);
        ctx.rotate(-angle * Math.PI / 2);
        ctx.translate(-(angle % 2 ? from.h : from.w) / 2, -(angle % 2 ? from.w : from.h) / 2);
    }
    function redact(ctx, op) {
        const m = ctx.getTransform();
        const mapX = p => m.a * p.x + m.c * p.y + m.e;
        const mapY = p => m.b * p.x + m.d * p.y + m.f;
        const {a,b} = op;
        const left = Math.max(0, Math.floor(Math.min(mapX(a),mapX(b))));
        const top = Math.max(0, Math.floor(Math.min(mapY(a),mapY(b))));
        const w = Math.min(ctx.canvas.width, Math.ceil(Math.max(mapX(a),mapX(b)))) - left;
        const h = Math.min(ctx.canvas.height, Math.ceil(Math.max(mapY(a),mapY(b)))) - top;
        if (w < 1 || h < 1) return;
        ctx.resetTransform();
        if (op.tool === 'cover') {
            ctx.fillStyle = '#14151b';
            ctx.fillRect(left,top,w,h);
            return;
        }
        const grid = document.createElement('canvas');
        const block = Math.max(6, op.weight * 5 * Math.hypot(m.a,m.b));
        grid.width = Math.max(1, Math.round(w / block));
        grid.height = Math.max(1, Math.round(h / block));
        const sample = grid.getContext('2d');
        sample.imageSmoothingQuality = 'high';
        sample.drawImage(ctx.canvas,left,top,w,h,0,0,grid.width,grid.height);
        // 替换选区，避免带透明度的色块叠加时仍能看到原图。
        ctx.clearRect(left,top,w,h);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(grid,left,top,w,h);
        grid.width = grid.height = 0;
    }
    function draw(canvas, op, draft = false) {
        if (op.tool === 'rotate' || op.tool === 'crop') return;
        const ctx = canvas.getContext('2d');
        ctx.save();
        try {
            orient(ctx, op.turn, op.box || box);
            const {a,b,tool,color,weight} = op;
            const dx = b.x - a.x, dy = b.y - a.y;
            ctx.fillStyle = ctx.strokeStyle = color;
            ctx.lineWidth = weight;
            ctx.lineCap = ctx.lineJoin = 'round';
            if (tool === 'cover' || tool === 'mosaic') {
                if (!draft) { redact(ctx,op); return; }
                ctx.fillStyle = tool === 'cover' ? '#14151b' : '#232135aa';
                ctx.fillRect(a.x,a.y,dx,dy);
                ctx.strokeStyle = 'white';
                ctx.lineWidth = Math.max(1,weight/2);
                ctx.setLineDash([weight*2,weight]);
                ctx.strokeRect(a.x,a.y,dx,dy);
            } else if (tool === 'rect') {
                ctx.strokeRect(a.x,a.y,dx,dy);
            } else if (tool === 'text') {
                const size = weight * 6;
                ctx.font = 'bold ' + size + 'px system-ui,sans-serif';
                ctx.textBaseline = 'middle';
                ctx.lineWidth = size / 9;
                ctx.strokeStyle = color === '#151820' ? '#fff' : '#151820';
                ctx.strokeText(op.text,b.x,b.y);
                ctx.fillText(op.text,b.x,b.y);
            } else if (tool === 'arrow') {
                const length = Math.hypot(dx,dy);
                const tip = Math.min(length * .52, weight * 4.6);
                ctx.translate(a.x,a.y);
                ctx.rotate(Math.atan2(dy,dx));
                ctx.beginPath();
                ctx.moveTo(0,0);
                ctx.lineTo(length-tip*.65,0);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(length,0);
                ctx.lineTo(length-tip,tip*.48);
                ctx.lineTo(length-tip*.76,0);
                ctx.lineTo(length-tip,-tip*.48);
                ctx.closePath();
                ctx.fill();
            } else if (tool === 'pen') {
                ctx.beginPath();
                ctx.moveTo(a.x,a.y);
                for (const p of op.points) ctx.lineTo(p.x,p.y);
                ctx.lineTo(b.x,b.y);
                ctx.stroke();
            }
        } finally { ctx.restore(); }
    }
    function render(canvas,limit) {
        [canvas.width, canvas.height] = dimensions(limit);
        const ctx = canvas.getContext('2d');
        ctx.save();
        orient(ctx,0,box);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
        ctx.restore();
        for (const op of history) draw(canvas,op);
    }
    function commit(op) {
        op.box = box;
        future.length = 0;
        history.push(op);
        if (op.tool === 'rotate') turn = (turn + 1) % 4;
        if (op.tool === 'crop') box = op.result = cropBox(op.region);
    }
    function step(redo) {
        const op = (redo ? future : history).pop();
        if (!op) return;
        (redo ? history : future).push(op);
        if (op.tool === 'rotate') turn = (turn + (redo ? 1 : 3)) % 4;
        if (op.tool === 'crop') box = redo ? op.result : op.box;
    }
    return {dimensions, render, draw, commit, step, get edge() {return Math.max(box.w,box.h);},
        get turn() {return turn;}, get undoable() {return !!history.length;}, get redoable() {return !!future.length;}};
}

async function decodeClipboardImage(file) {
    if (typeof createImageBitmap === 'function') return createImageBitmap(file);
    const localUrl = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = localUrl;
        await img.decode();
        const still = document.createElement('canvas');
        still.width = img.naturalWidth;
        still.height = img.naturalHeight;
        still.getContext('2d').drawImage(img,0,0);
        return still;
    } finally { URL.revokeObjectURL(localUrl); }
}

async function encodeImageScene(scene, settings) {
    const canvas = document.createElement('canvas');
    try {
        // 导出像素只来自扁平化画布，不复制原文件、EXIF 或任何可移除的遮挡图层。
        scene.render(canvas, settings?.limit || Infinity);
        const format = settings?.format || 'png';
        if (format === 'jpeg') {
            const ctx = canvas.getContext('2d');
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#fff';
            ctx.fillRect(0,0,canvas.width,canvas.height);
        }
        const quality = format === 'png' ? undefined : settings.quality/100;
        const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/'+format,quality));
        const extension = {'image/png':'png','image/webp':'webp','image/jpeg':'jpg'}[blob?.type];
        if (!blob?.size || !extension) throw Error('Canvas export failed');
        return new File([blob], 'sticker-' + Date.now() + '.' + extension, {type:blob.type});
    } finally { canvas.width = canvas.height = 0; }
}

// 粘贴窗口使用封闭的影子树，原图不进入论坛 DOM、贴纸缓存或看板。
function openImageEditor(state, file) {
    const {node, label, button, panel} = sppUi;
    const view = panel({title:'photo.title',kind:'upload',symbol:'image',privateForm:true});
    view.dialog.classList.add('photo-editor');
    const session = localStorage.logindata, endpoint = iApi;
    const settings = uploadSettings();
    const form = state.textArea.form, frame = state.frame?.contentDocument;
    const visual = state.visual, markdown = state.markdown;
    const target = frame?.body || (visual ? state.editor : markdown ? state.source : state.textArea);
    const selection = target.ownerDocument.getSelection();
    const range = selection?.rangeCount && target.contains(selection.getRangeAt(0).commonAncestorContainer)
        ? selection.getRangeAt(0).cloneRange() : null;
    const caret = !frame && !visual && [target.selectionStart, target.selectionEnd, target.selectionDirection];
    const draft = caret ? target.value : target.innerHTML;
    let scene, bitmap, pending, drawing, observer, paintFrame, zoom = 1, panning = false;
    let tool = 'mosaic', color = '#ef414b', work = 'photo.loading';
    const meta = node('span','photo-meta muted');
    view.closeButton.before(meta);
    const bar = node('div','photo-bar'), tools = node('div','photo-tools'), history = node('div','photo-history');
    const options = node('div','photo-options');
    const viewport = node('div','photo-viewport');
    const paper = node('div','photo-paper'), base = node('canvas'), layer = node('canvas','photo-layer');
    const info = node('div','photo-info'), tip = node('span','photo-tip'), zoomTools = node('div','photo-zoom');
    const status = node('span','photo-status muted');
    status.setAttribute('role','status');
    paper.append(base,layer);
    viewport.append(paper,status);
    bar.append(tools,history);
    info.append(tip,zoomTools);
    const note = label('p','photo-note muted','photo.local');
    const destination = node('bdi');
    try { destination.textContent = new URL(endpoint,document.baseURI).host; }
    catch { destination.textContent = tr('error.invalidEndpoint'); }
    const footer = node('div','photo-footer');
    const summary = node('span','photo-output-info');
    footer.append(note,destination,summary);
    view.body.append(bar,options,viewport,info);
    view.actions.append(footer);

    const labels = {crop:'photo.crop',mosaic:'photo.mosaic', cover:'photo.cover', arrow:'photo.arrow',
        rect:'photo.rect', pen:'photo.pen', text:'photo.text'};
    const hints = {crop:'photo.cropHint',mosaic:'photo.mosaicHint',cover:'photo.coverHint',arrow:'photo.arrowHint',
        rect:'photo.rectHint',pen:'photo.penHint',text:'photo.textHint'};
    const choices = new Map();
    for (const [name,key] of Object.entries(labels)) {
        const item = button(key,()=>{
            panning = false;
            tool = name;
            refresh();
            if (tool === 'text') caption.focus();
        },'quiet',name);
        item.dataset.tool = name;
        choices.set(name,item);
        tools.append(item);
    }
    const rotate = button('photo.rotate',()=>{
        scene.commit({tool:'rotate'});
        zoom = 1;
        render();
    },'quiet square','rotate',true);
    const undo = button('editor.undo',()=>step(false),'quiet square','undo',true);
    const redo = button('editor.redo',()=>step(true),'quiet square','redo',true);
    history.append(rotate,undo,redo);
    const caption = node('input','photo-caption');
    caption.type = 'text';
    caption.maxLength = 160;
    caption.autocomplete = 'off';
    caption.dataset.sppPlaceholder = 'photo.caption';
    const palette = node('div','photo-palette');
    const colors = ['#ef414b','#ffb51c','#00b887','#2684ff','#151820','#ffffff'];
    const colorKeys = ['photo.red','photo.gold','photo.green','photo.blue','photo.black','photo.white'];
    colors.forEach((value,index)=>{
        const swatch = button(colorKeys[index],()=>{color=value;refresh();},'photo-swatch',null,true);
        swatch.style.setProperty('--swatch',value);
        swatch.dataset.color = value;
        palette.append(swatch);
    });
    const weightLabel = node('label','photo-weight');
    const weight = node('input');
    weight.type = 'range';
    weight.min = '1';
    weight.max = '5';
    weight.value = '3';
    weightLabel.append(label('span','','photo.weight'),weight);
    const solid = label('span','muted','photo.solid');
    const crop = imageCropControls(paper,()=>scene.dimensions(Infinity),region=>{
        scene.commit({tool:'crop',region});
        zoom = 1;
        render();
    },()=>{if (!drawing) refresh();});
    options.append(caption,palette,weightLabel,solid,crop.controls);
    const zoomOut = button('photo.zoomOut',()=>magnify(-1),'quiet square','minus',true);
    const pan = button('photo.pan',()=>{ panning = !panning; refresh(); },'quiet square','move',true);
    const zoomIn = button('photo.zoomIn',()=>magnify(1),'quiet square','plus',true);
    const fit = button('photo.fit',()=>magnify(0),'quiet');
    zoomTools.append(pan,zoomOut,fit,zoomIn);
    const save = button('photo.save',()=>output('save'),'photo-save','download');
    const copy = button('photo.copy',()=>output('copy'),'photo-copy','copy');
    view.actions.append(save,copy);
    view.cancel();
    // 使用独立按钮，输入标注文字时 Enter 绝不触发上传。
    const send = button('photo.done',()=>output('upload'),'primary','upload');
    send.dataset.action = 'accept';
    view.actions.append(send);

    function refresh() {
        const locked = !!work || !scene || !!drawing;
        for (const el of [...bar.querySelectorAll('button'),...options.querySelectorAll('input,button'),save,copy,send]) {
            el.disabled = locked || crop.active;
        }
        crop.controls.hidden = tool !== 'crop';
        crop.lock(locked);
        if (crop.active && !locked) choices.get('crop').disabled = false;
        if (zoom === 1) panning = false;
        pan.hidden = zoom === 1;
        pan.disabled = locked;
        pan.setAttribute('aria-pressed',String(panning));
        layer.style.cursor = panning ? (drawing ? 'grabbing' : 'grab') : 'crosshair';
        for (const [name,el] of choices) el.setAttribute('aria-pressed',String(!panning && name === tool));
        for (const el of palette.children) el.setAttribute('aria-pressed',String(el.dataset.color === color));
        palette.hidden = tool === 'mosaic' || tool === 'cover' || tool === 'crop';
        weightLabel.hidden = tool === 'cover' || tool === 'crop';
        caption.hidden = tool !== 'text';
        solid.hidden = tool !== 'cover';
        status.hidden = !work;
        status.textContent = work ? tr(work) : '';
        paper.hidden = !scene;
        undo.disabled = locked || (!crop.active && !scene.undoable);
        redo.disabled = locked || crop.active || !scene.redoable;
        zoomOut.disabled = fit.disabled = locked || zoom <= 1;
        zoomIn.disabled = locked || zoom >= 4;
        tip.textContent = tr(panning ? 'photo.panHint' : crop.active ? 'photo.cropMove' : hints[tool]);
        tip.setAttribute('role','status');
        layer.setAttribute('aria-label',tip.textContent);
        if (scene) {
            meta.textContent = scene.dimensions(Infinity).join(' × ') + ' px';
            const format = settings.format === 'webp' ? 'WebP' : settings.format.toUpperCase();
            summary.textContent = ' · ' + format + ' · ' + scene.dimensions(settings.limit || Infinity).join(' × ') +
                (settings.format === 'png' ? '' : ' · ' + settings.quality + '%');
        }
        view.dialog.setAttribute('aria-busy',String(!!work));
    }
    function layout() {
        if (!scene || !view.active) return;
        const [w,h] = scene.dimensions(Infinity);
        const factor = Math.min((viewport.clientWidth-24)/w,(viewport.clientHeight-24)/h,2) * zoom;
        if (factor <= 0) return;
        paper.style.width = Math.max(1,w*factor) + 'px';
        paper.style.height = Math.max(1,h*factor) + 'px';
    }
    function magnify(delta) {
        if (!scene || drawing) return;
        const x = (viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth;
        const y = (viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight;
        zoom = delta ? Math.max(1,Math.min(4,zoom+delta)) : 1;
        layout();
        viewport.scrollLeft = x*viewport.scrollWidth-viewport.clientWidth/2;
        viewport.scrollTop = y*viewport.scrollHeight-viewport.clientHeight/2;
        refresh();
    }
    function render() {
        scene.render(base,2048);
        layer.width = base.width;
        layer.height = base.height;
        refresh();
        layout();
    }
    function step(forward) {
        if (!scene || drawing || work) return;
        if (crop.active) { if (!forward) crop.clear(); return; }
        scene.step(forward);
        render();
    }
    view.dialog.addEventListener('keydown',event=>{
        if (event.isComposing || event.target === caption || !(event.ctrlKey || event.metaKey)) return;
        if (event.code === 'KeyZ' || event.code === 'KeyY') {
            event.preventDefault();
            step(event.shiftKey || event.code === 'KeyY');
        }
    });
    function point(event) {
        const bounds = layer.getBoundingClientRect();
        const [w,h] = scene.dimensions(Infinity);
        return {x:w*Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width)),
            y:h*Math.max(0,Math.min(1,(event.clientY-bounds.top)/bounds.height))};
    }
    function preview() {
        paintFrame = null;
        if (drawing?.tool === 'crop') { crop.update(drawing); return; }
        layer.getContext('2d').clearRect(0,0,layer.width,layer.height);
        if (drawing) scene.draw(layer,drawing,true);
    }
    layer.addEventListener('pointerdown',event=>{
        if (!scene || work || drawing || event.button !== 0) return;
        event.preventDefault();
        if (panning) {
            layer.setPointerCapture?.(event.pointerId);
            drawing = {id:event.pointerId,x:viewport.scrollLeft+event.clientX,y:viewport.scrollTop+event.clientY};
            refresh();
            return;
        }
        if (tool === 'text' && !caption.value.trim()) { caption.focus(); return; }
        layer.setPointerCapture?.(event.pointerId);
        const a = point(event);
        const size = Math.max(1,scene.edge/240) * [0,.4,.65,1,1.65,2.5][Number(weight.value)];
        drawing = {id:event.pointerId,tool,turn:scene.turn,color,weight:size,a,b:a,points:[],text:caption.value.trim()};
        if (tool === 'crop') crop.start(drawing);
        view.error('');
        refresh();
        preview();
    });
    layer.addEventListener('pointermove',event=>{
        if (!drawing || drawing.id !== event.pointerId) return;
        if (panning) {
            viewport.scrollLeft = drawing.x-event.clientX;
            viewport.scrollTop = drawing.y-event.clientY;
            return;
        }
        drawing.b = point(event);
        if (tool === 'pen') drawing.points.push(drawing.b);
        if (!paintFrame) paintFrame = requestAnimationFrame(preview);
    });
    function finish(event) {
        if (!drawing || drawing.id !== event.pointerId) return;
        const op = drawing;
        drawing = null;
        if (panning) { refresh(); return; }
        if (paintFrame) cancelAnimationFrame(paintFrame);
        paintFrame = null;
        if (op.tool === 'crop') {
            if (event.type === 'pointerup') {
                op.b = point(event);
                crop.update(op);
            } else crop.cancel(op);
            return;
        }
        preview();
        if (event.type === 'pointerup') {
            op.b = point(event);
            if (tool === 'text' || tool === 'pen' || (tool === 'arrow' ?
                Math.hypot(op.b.x-op.a.x,op.b.y-op.a.y) > 0 : op.a.x !== op.b.x && op.a.y !== op.b.y)) {
                scene.draw(base,op);
                scene.commit(op);
            }
        }
        refresh();
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) layer.addEventListener(type,finish);
    function fail(problem) {
        if (!view.active) return;
        work = '';
        pending = null;
        refresh();
        view.error(problem);
    }
    function validTarget() {
        if (!view.active) return false;
        if (session !== localStorage.logindata || endpoint !== iApi) { fail('common.accountChanged'); return false; }
        try {
            const url = new URL(endpoint + 'upload',document.baseURI);
            if (!/^https?:$/.test(url.protocol) || url.host !== destination.textContent) throw Error();
        } catch { fail('error.invalidEndpoint'); return false; }
        if (!canEdit(state) || state.textArea.form !== form || state.frame?.contentDocument !== frame ||
            !target.isConnected || visual !== state.visual || markdown !== state.markdown ||
            (caret ? target.value : target.innerHTML) !== draft) {
            fail('photo.changed');
            return false;
        }
        return true;
    }
    function restore() {
        if (caret) target.setSelectionRange(...caret);
        else if (range && target.contains(range.commonAncestorContainer)) {
            if (visual) state.savedRange = range.cloneRange();
            if (view.restoreFocus !== false) {
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    }
    function complete() {
        if (!validTarget()) return false;
        pending = null;
        view.close();
        return true;
    }
    async function output(action) {
        if (!scene || work || drawing || crop.active || !view.active || (action === 'upload' && !validTarget())) return;
        view.error('');
        work = action === 'copy' ? 'photo.copying' : action === 'save' ? 'photo.saving' : 'photo.compressing';
        refresh();
        try {
            if (action === 'copy') {
                if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') {
                    fail('photo.noCopy');
                    return;
                }
                // 在用户点击的同一事件中请求写入。部分浏览器在 await 后不再允许访问剪贴板。
                const png = encodeImageScene(scene).then(blob=>{
                    if (!view.active) throw Error('Closed');
                    return blob;
                });
                png.catch(()=>{}); // 若浏览器同步拒绝写入，也要接住随后发生的编码失败。
                await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
                if (!view.active) return;
                work = '';
                refresh();
                sppUi.success('photo.copied');
                return;
            }
            const exported = await encodeImageScene(scene,action === 'upload' ? settings : null);
            if (!view.active) return;
            if (action === 'save') {
                const link = node('a');
                link.download = exported.name;
                const href = link.href = URL.createObjectURL(exported);
                try { link.click(); }
                finally { setTimeout(URL.revokeObjectURL.bind(URL,href),60000); }
                work = '';
                refresh();
                return;
            }
            if (!validTarget()) return;
            work = 'photo.uploading';
            refresh();
            pending = upimgfunc(exported,state,{complete,fail});
        } catch { fail(action === 'copy' ? 'photo.noCopy' : 'photo.exportError'); }
    }
    function release(image) {
        if (image?.close) image.close();
        else if (image) image.width = image.height = 0;
    }
    view.refresh = refresh;
    view.onClose = ()=>{
        observer?.disconnect();
        window.removeEventListener('resize',layout);
        if (paintFrame) cancelAnimationFrame(paintFrame);
        pending?.abort?.();
        release(bitmap);
        bitmap = scene = drawing = null;
        base.width = base.height = layer.width = layer.height = 0;
        view.restoreFocus = !activeEditor || activeEditor === state;
    };
    view.afterClose = ()=>{
        if (target.isConnected && (caret ? target.value : target.innerHTML) === draft) restore();
    };
    translateControls(view.dialog);
    refresh();
    view.open(view.closeButton);
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(layout);
        observer.observe(viewport);
    } else window.addEventListener('resize',layout);
    decodeClipboardImage(file).then(image=>{
        if (!view.active) { release(image); return; }
        bitmap = image;
        if (!image.width || !image.height) throw Error('Empty image');
        scene = imageScene(image);
        work = '';
        render();
    }).catch(()=>{
        if (!view.active) return;
        scene = null;
        fail('photo.decodeError');
    });
}

const stickerImageCss = "/* 60 px 的固定点击区域始终占位，只有实际加载的图片启动旋转动画。 */\n.stickerpp-image-panel { line-height: 0; }\n.stickerpp-image-panel button.stickerpp-tile {\n    position: relative; display: inline-block; box-sizing: border-box; vertical-align: top;\n    width: 60px; height: 60px; min-width: 0; min-height: 0; padding: 0; margin: 0;\n    background: transparent; border: 0; border-radius: 9px; box-shadow: none;\n    appearance: none; cursor: pointer; opacity: 1; line-height: 0;\n    -webkit-tap-highlight-color: transparent; touch-action: manipulation;\n}\n.stickerpp-tile .stickerpp-smile {\n    display: block; width: 60px; height: 60px; object-fit: scale-down; padding: 0;\n    border: 0; margin: 0; visibility: hidden;\n}\n.stickerpp-tile:not([data-state=\"ready\"])::before {\n    content: \"\"; position: absolute; inset: 3px; border-radius: 8px;\n    background-color: rgba(103, 134, 169, .09);\n}\n.stickerpp-tile[data-state=\"loading\"]::after, .stickerpp-tile[data-state=\"error\"]::after {\n    content: \"\"; position: absolute; inset: 19px;\n    background: center / contain no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%233b82ce' stroke-width='2.5'%3E%3Ccircle cx='12' cy='12' r='9' opacity='.2'/%3E%3Cpath d='M12 3a9 9 0 0 1 9 9' stroke-linecap='round'/%3E%3C/svg%3E\");\n}\n.stickerpp-tile[data-state=\"loading\"]::after { animation: stickerpp-rotate .85s linear infinite; }\n.stickerpp-image-panel button.stickerpp-tile:disabled { cursor: progress; opacity: 1; }\n.stickerpp-tile[data-state=\"error\"]::before { background-color: rgba(220, 119, 44, .11); }\n.stickerpp-tile[data-state=\"error\"]::after {\n    background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23cc7024' stroke-width='2.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 10a8 8 0 1 0-1 7M20 4v6h-6'/%3E%3C/svg%3E\");\n}\n.stickerpp-tile[data-state=\"ready\"] .stickerpp-smile { visibility: visible; animation: stickerpp-appear .12s ease-out; }\n.stickerpp-image-panel button.stickerpp-tile:is(:enabled:hover, :focus-visible) {\n    outline: 2px solid var(--spp-focus, #4386ca); outline-offset: -2px;\n}\n@keyframes stickerpp-rotate { to { transform: rotate(360deg); } }\n@keyframes stickerpp-appear { from { opacity: 0; } to { opacity: 1; } }\n@media (prefers-reduced-motion: reduce) {\n    .stickerpp-tile[data-state=\"loading\"]::after, .stickerpp-tile[data-state=\"ready\"] .stickerpp-smile { animation: none; }\n}";

// END GENERATED IMAGES

function refreshMenus(clear = false) {
    const previous = menus;
    menus = buildMenus();
    // 只淘汰已停用或内容已变的组，保留其他编辑器的图片、滚动位置和加载队列。
    $('.stickerpp-menu .stickerpp-smile-panel').each(function () {
        const key = this.dataset.key;
        const group = menus[key]?.group;
        if (!clear && menus[key] && (previous[key]?.group === group ||
            (group && JSON.stringify(previous[key]?.group) === JSON.stringify(group)))) return;
        stickerImages.disconnect(this);
        this.remove();
    });
    $('.stickerpp-menu .stickerpp-links').html(getSubMenuHtml());
    for (const state of editors) state.toolbar.refresh();
}

const settings = ['kanbanimg', 'kanbansize', 'kbopacity', 'onlineraw', 'imgapi'];
const preferences = [...settings, 'showMascot', 'markdown', 'notauthed', 'olimglists'];

function displaySettings(keys = preferences) {
    for (const key of keys) {
        $('.stickerpp-conf-panel input[id^="' + key + '"]').each(function () {
            if (this.type === 'checkbox' || this.type === 'radio') this.checked = customize[key];
            // 保留正在输入的内容。未修改的字段失焦时也不应覆盖其他标签页的新值。
            else if (this !== document.activeElement || this.value === this.defaultValue) {
                this.defaultValue = this.value = String(customize[key]);
            }
        });
    }
}

function displayLocalGroups() {
    const selected = new Set(customize.lcimglists.map(Number));
    $('.stickerpp-loc-panel .locbt').each(function () { this.checked = selected.has(Number(this.value)); });
}

function cancelOnlineLoad() {
    const load = onlineLoad;
    if (!load) return;
    onlineLoad = null;
    for (const request of load.pending) request.abort?.();
    $('.stickerpp-refresh-olimglists').prop('disabled', false);
}

function applyConfig(next) {
    if (configNotice) {
        const notice = configNotice;
        configNotice = null;
        sppUi.failure(notice, { source: 'settings' });
        if (notice === 'error.configRead') return;
    }
    const languageChanged = next.language !== customize.language;
    const cacheChanged = next.cacheImages !== customize.cacheImages || next.preloadImages !== customize.preloadImages;
    const raw = accountData.getItem('onlineraws');
    const localChanged = next.lcimglists.join(',') !== customize.lcimglists.join(',');
    const onlineChanged = next.olimglists.join(',') !== customize.olimglists.join(',') || onlineRaw !== raw;
    const changed = preferences.filter(key => key === 'olimglists' ? onlineChanged : next[key] !== customize[key]);
    if (onlineChanged || next.onlineraw !== customize.onlineraw) {
        cancelOnlineLoad();
        if (!onlineChanged) changed.push('olimglists');
    }
    customize = next;
    iApi = next.imgapi;
    cApi = next.cloudapi;
    if (onlineChanged) {
        onlineRaw = raw;
        onlineGroups = readOnlineGroups();
    }
    if (localChanged) displayLocalGroups();
    displaySettings(changed);
    if (changed.some(key => ['kbopacity', 'kanbansize', 'kanbanimg', 'showMascot'].includes(key))) mascot?.update();
    sppAppearance.refresh();
    preferencesWindow.sync();
    if (localChanged || onlineChanged) refreshMenus();
    if (editors.length && (localChanged || onlineChanged || cacheChanged)) stickerImages.schedule();
    if (onlineChanged || changed.some(key => ['onlineraw', 'notauthed'].includes(key))) stickerShop.sync();
    if (cacheChanged) stickerImages.settings();
    if (languageChanged) refreshLanguage();
}

function saveOnlineGroups(groups, ids = groups.map(group => group.id), resetAll = false) {
    cancelOnlineLoad();
    sessionStorage.removeItem('OnlineSmile');
    const related = { onlineraws: groups.length ? JSON.stringify(groups) : null };
    if (resetAll) Object.assign(related, { imgmovePc: null, imgmoveMb: null });
    const saved = saveConfig({ olimglists: ids }, resetAll, related);
    displaySettings(['olimglists']);
    return saved;
}

function updateAccountStatus() {
    const message = accountData.status();
    const signedIn = localStorage.logindata != null;
    $('.stickerpp-acc-panel .stickerpp-user-log, .stickerpp-acc-panel .stickerpp-user-reg').prop('hidden', signedIn);
    $('.stickerpp-acc-panel .stickerpp-user-img, .stickerpp-acc-panel .stickerpp-user-ltc, .stickerpp-acc-panel .stickerpp-user-ctl, .stickerpp-acc-panel .stickerpp-user-out').prop('hidden', !signedIn);
    $('.stickerpp-acc-panel .stickerpp-user-undo-restore').prop('hidden', accountData.getItem(stickerBackupKey) === null);
    const report = message?.reason ? sppDiagnostics.record(message, 'account') : null;
    $('.stickerpp-account-status').text(uiText(message)).each(function () {
        if (this.nextElementSibling?.classList.contains('stickerpp-copy-log')) {
            sppDiagnostics.bind(this.nextElementSibling, report);
        } else if (report) this.after(sppDiagnostics.copyButton(report, { inline: true }));
    });
}

function refreshAccount(switched = false) {
    if (switched) cancelOnlineLoad();
    applyConfig(readConfig(switched));
    if (switched) preferencesWindow.resetAppearance();
    refreshUserStickers();
    mascot?.update();
    updateAccountStatus();
}

function refreshUserStickers() {
    updateAccountStatus();
    const latest = readUserStickers();
    const next = latest || [];
    if (JSON.stringify(next) !== JSON.stringify(UserSmileList)) {
        UserSmileList = next;
        UsersSmileList.length = 0;
        next.forEach((url, index) => UsersSmileList.push(url + '#num=' + (index + 1)));
        $('.stickerpp-smile-panel[data-key="Userimg"]').each(function () {
            stickerImages.disconnect(this);
            this.remove();
        });
        for (const state of editors) state.toolbar.refresh();
    }
}

function syncSettings(event) {
    if (event && (event.storageArea !== localStorage || !['StickerConf', 'onlineraws', null].includes(event.key))) return;
    applyConfig(readConfig());
}


// BEGIN GENERATED EDITOR — npm run build:editor
/*
# License information

## Contribution License Agreement

If you contribute code to this project, you are implicitly allowing your code
to be distributed under the MIT license. You are also implicitly verifying that
all code is your original work. `</legalese>`

## Marked

Copyright (c) 2018+, MarkedJS (https://github.com/markedjs/)
Copyright (c) 2011-2018, Christopher Jeffrey (https://github.com/chjj/)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Markdown

Copyright © 2004, John Gruber
http://daringfireball.net/
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
* Neither the name “Markdown” nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

This software is provided by the copyright holders and contributors “as is” and any express or implied warranties, including, but not limited to, the implied warranties of merchantability and fitness for a particular purpose are disclaimed. In no event shall the copyright owner or contributors be liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including, but not limited to, procurement of substitute goods or services; loss of use, data, or profits; or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort (including negligence or otherwise) arising in any way out of the use of this software, even if advised of the possibility of such damage.
*/
const stickerMarkdown = (() => {
    const module = { exports: {} }, exports = module.exports;
/**
 * marked v17.0.5 - a markdown parser
 * Copyright (c) 2018-2026, MarkedJS. (MIT License)
 * Copyright (c) 2011-2018, Christopher Jeffrey. (MIT License)
 * https://github.com/markedjs/marked
 */

/**
 * DO NOT EDIT THIS FILE
 * The code in this file is generated from files in ./src/
 */
(function(g,f){if(typeof exports=="object"&&typeof module<"u"){module.exports=f()}else if("function"==typeof define && define.amd){define("marked",f)}else {g["marked"]=f()}}(typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : this,function(){var exports={};var __exports=exports;var module={exports};
"use strict";var G=Object.defineProperty;var Re=Object.getOwnPropertyDescriptor;var Te=Object.getOwnPropertyNames;var Oe=Object.prototype.hasOwnProperty;var we=(l,e)=>{for(var t in e)G(l,t,{get:e[t],enumerable:!0})},ye=(l,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of Te(e))!Oe.call(l,r)&&r!==t&&G(l,r,{get:()=>e[r],enumerable:!(n=Re(e,r))||n.enumerable});return l};var Pe=l=>ye(G({},"__esModule",{value:!0}),l);var xt={};we(xt,{Hooks:()=>P,Lexer:()=>x,Marked:()=>A,Parser:()=>b,Renderer:()=>y,TextRenderer:()=>S,Tokenizer:()=>w,defaults:()=>R,getDefaults:()=>_,lexer:()=>mt,marked:()=>g,options:()=>pt,parse:()=>gt,parseInline:()=>dt,parser:()=>ft,setOptions:()=>ct,use:()=>ht,walkTokens:()=>kt});module.exports=Pe(xt);function _(){return{async:!1,breaks:!1,extensions:null,gfm:!0,hooks:null,pedantic:!1,renderer:null,silent:!1,tokenizer:null,walkTokens:null}}var R=_();function N(l){R=l}var L={exec:()=>null};function k(l,e=""){let t=typeof l=="string"?l:l.source,n={replace:(r,i)=>{let s=typeof i=="string"?i:i.source;return s=s.replace(m.caret,"$1"),t=t.replace(r,s),n},getRegex:()=>new RegExp(t,e)};return n}var Se=(()=>{try{return!!new RegExp("(?<=1)(?<!1)")}catch{return!1}})(),m={codeRemoveIndent:/^(?: {1,4}| {0,3}\t)/gm,outputLinkReplace:/\\([\[\]])/g,indentCodeCompensation:/^(\s+)(?:```)/,beginningSpace:/^\s+/,endingHash:/#$/,startingSpaceChar:/^ /,endingSpaceChar:/ $/,nonSpaceChar:/[^ ]/,newLineCharGlobal:/\n/g,tabCharGlobal:/\t/g,multipleSpaceGlobal:/\s+/g,blankLine:/^[ \t]*$/,doubleBlankLine:/\n[ \t]*\n[ \t]*$/,blockquoteStart:/^ {0,3}>/,blockquoteSetextReplace:/\n {0,3}((?:=+|-+) *)(?=\n|$)/g,blockquoteSetextReplace2:/^ {0,3}>[ \t]?/gm,listReplaceNesting:/^ {1,4}(?=( {4})*[^ ])/g,listIsTask:/^\[[ xX]\] +\S/,listReplaceTask:/^\[[ xX]\] +/,listTaskCheckbox:/\[[ xX]\]/,anyLine:/\n.*\n/,hrefBrackets:/^<(.*)>$/,tableDelimiter:/[:|]/,tableAlignChars:/^\||\| *$/g,tableRowBlankLine:/\n[ \t]*$/,tableAlignRight:/^ *-+: *$/,tableAlignCenter:/^ *:-+: *$/,tableAlignLeft:/^ *:-+ *$/,startATag:/^<a /i,endATag:/^<\/a>/i,startPreScriptTag:/^<(pre|code|kbd|script)(\s|>)/i,endPreScriptTag:/^<\/(pre|code|kbd|script)(\s|>)/i,startAngleBracket:/^</,endAngleBracket:/>$/,pedanticHrefTitle:/^([^'"]*[^\s])\s+(['"])(.*)\2/,unicodeAlphaNumeric:/[\p{L}\p{N}]/u,escapeTest:/[&<>"']/,escapeReplace:/[&<>"']/g,escapeTestNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,escapeReplaceNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,caret:/(^|[^\[])\^/g,percentDecode:/%25/g,findPipe:/\|/g,splitPipe:/ \|/,slashPipe:/\\\|/g,carriageReturn:/\r\n|\r/g,spaceLine:/^ +$/gm,notSpaceStart:/^\S*/,endingNewline:/\n$/,listItemRegex:l=>new RegExp(`^( {0,3}${l})((?:[	 ][^\\n]*)?(?:\\n|$))`),nextBulletRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`),hrRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}((?:- *){3,}|(?:_ *){3,}|(?:\\* *){3,})(?:\\n+|$)`),fencesBeginRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}(?:\`\`\`|~~~)`),headingBeginRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}#`),htmlBeginRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}<(?:[a-z].*>|!--)`,"i"),blockquoteBeginRegex:l=>new RegExp(`^ {0,${Math.min(3,l-1)}}>`)},$e=/^(?:[ \t]*(?:\n|$))+/,_e=/^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/,Le=/^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/,B=/^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/,Me=/^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/,j=/ {0,3}(?:[*+-]|\d{1,9}[.)])/,ie=/^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |blockCode|fences|blockquote|heading|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/,oe=k(ie).replace(/bull/g,j).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/\|table/g,"").getRegex(),ze=k(ie).replace(/bull/g,j).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/table/g,/ {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex(),F=/^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table| +\n)[^\n]+)*)/,Ee=/^[^\n]+/,U=/(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/,Ie=k(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label",U).replace("title",/(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex(),Ae=k(/^(bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g,j).getRegex(),v="address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul",K=/<!--(?:-?>|[\s\S]*?(?:-->|$))/,Ce=k("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n+|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>\\n*|$)|<![A-Z][\\s\\S]*?(?:>\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][\\w-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][\\w-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))","i").replace("comment",K).replace("tag",v).replace("attribute",/ +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex(),ae=k(F).replace("hr",B).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("|lheading","").replace("|table","").replace("blockquote"," {0,3}>").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",v).getRegex(),Be=k(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph",ae).getRegex(),W={blockquote:Be,code:_e,def:Ie,fences:Le,heading:Me,hr:B,html:Ce,lheading:oe,list:Ae,newline:$e,paragraph:ae,table:L,text:Ee},re=k("^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr",B).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("blockquote"," {0,3}>").replace("code","(?: {4}| {0,3}	)[^\\n]").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",v).getRegex(),De={...W,lheading:ze,table:re,paragraph:k(F).replace("hr",B).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("|lheading","").replace("table",re).replace("blockquote"," {0,3}>").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",v).getRegex()},qe={...W,html:k(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace("comment",K).replace(/tag/g,"(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(),def:/^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,heading:/^(#{1,6})(.*)(?:\n+|$)/,fences:L,lheading:/^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,paragraph:k(F).replace("hr",B).replace("heading",` *#{1,6} *[^
]`).replace("lheading",oe).replace("|table","").replace("blockquote"," {0,3}>").replace("|fences","").replace("|list","").replace("|html","").replace("|tag","").getRegex()},ve=/^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/,He=/^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/,le=/^( {2,}|\\)\n(?!\s*$)/,Ze=/^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/,z=/[\p{P}\p{S}]/u,H=/[\s\p{P}\p{S}]/u,X=/[^\s\p{P}\p{S}]/u,Ge=k(/^((?![*_])punctSpace)/,"u").replace(/punctSpace/g,H).getRegex(),ue=/(?!~)[\p{P}\p{S}]/u,Ne=/(?!~)[\s\p{P}\p{S}]/u,Qe=/(?:[^\s\p{P}\p{S}]|~)/u,je=k(/link|precode-code|html/,"g").replace("link",/\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-",Se?"(?<!`)()":"(^^|[^`])").replace("code",/(?<b>`+)[^`]+\k<b>(?!`)/).replace("html",/<(?! )[^<>]*?>/).getRegex(),pe=/^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/,Fe=k(pe,"u").replace(/punct/g,z).getRegex(),Ue=k(pe,"u").replace(/punct/g,ue).getRegex(),ce="^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)",Ke=k(ce,"gu").replace(/notPunctSpace/g,X).replace(/punctSpace/g,H).replace(/punct/g,z).getRegex(),We=k(ce,"gu").replace(/notPunctSpace/g,Qe).replace(/punctSpace/g,Ne).replace(/punct/g,ue).getRegex(),Xe=k("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)","gu").replace(/notPunctSpace/g,X).replace(/punctSpace/g,H).replace(/punct/g,z).getRegex(),Je=k(/^~~?(?:((?!~)punct)|[^\s~])/,"u").replace(/punct/g,z).getRegex(),Ve="^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)",Ye=k(Ve,"gu").replace(/notPunctSpace/g,X).replace(/punctSpace/g,H).replace(/punct/g,z).getRegex(),et=k(/\\(punct)/,"gu").replace(/punct/g,z).getRegex(),tt=k(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme",/[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email",/[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex(),nt=k(K).replace("(?:-->|$)","-->").getRegex(),rt=k("^comment|^</[a-zA-Z][\\w:-]*\\s*>|^<[a-zA-Z][\\w-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment",nt).replace("attribute",/\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex(),q=/(?:\[(?:\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/,st=k(/^!?\[(label)\]\(\s*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?\s*\)/).replace("label",q).replace("href",/<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]*/).replace("title",/"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex(),he=k(/^!?\[(label)\]\[(ref)\]/).replace("label",q).replace("ref",U).getRegex(),ke=k(/^!?\[(ref)\](?:\[\])?/).replace("ref",U).getRegex(),it=k("reflink|nolink(?!\\()","g").replace("reflink",he).replace("nolink",ke).getRegex(),se=/[hH][tT][tT][pP][sS]?|[fF][tT][pP]/,J={_backpedal:L,anyPunctuation:et,autolink:tt,blockSkip:je,br:le,code:He,del:L,delLDelim:L,delRDelim:L,emStrongLDelim:Fe,emStrongRDelimAst:Ke,emStrongRDelimUnd:Xe,escape:ve,link:st,nolink:ke,punctuation:Ge,reflink:he,reflinkSearch:it,tag:rt,text:Ze,url:L},ot={...J,link:k(/^!?\[(label)\]\((.*?)\)/).replace("label",q).getRegex(),reflink:k(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label",q).getRegex()},Q={...J,emStrongRDelimAst:We,emStrongLDelim:Ue,delLDelim:Je,delRDelim:Ye,url:k(/^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("protocol",se).replace("email",/[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![-_])/).getRegex(),_backpedal:/(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,del:/^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/,text:k(/^([`~]+|[^`~])(?:(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)))/).replace("protocol",se).getRegex()},at={...Q,br:k(le).replace("{2,}","*").getRegex(),text:k(Q.text).replace("\\b_","\\b_| {2,}\\n").replace(/\{2,\}/g,"*").getRegex()},D={normal:W,gfm:De,pedantic:qe},E={normal:J,gfm:Q,breaks:at,pedantic:ot};var lt={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"},de=l=>lt[l];function O(l,e){if(e){if(m.escapeTest.test(l))return l.replace(m.escapeReplace,de)}else if(m.escapeTestNoEncode.test(l))return l.replace(m.escapeReplaceNoEncode,de);return l}function V(l){try{l=encodeURI(l).replace(m.percentDecode,"%")}catch{return null}return l}function Y(l,e){let t=l.replace(m.findPipe,(i,s,a)=>{let o=!1,u=s;for(;--u>=0&&a[u]==="\\";)o=!o;return o?"|":" |"}),n=t.split(m.splitPipe),r=0;if(n[0].trim()||n.shift(),n.length>0&&!n.at(-1)?.trim()&&n.pop(),e)if(n.length>e)n.splice(e);else for(;n.length<e;)n.push("");for(;r<n.length;r++)n[r]=n[r].trim().replace(m.slashPipe,"|");return n}function I(l,e,t){let n=l.length;if(n===0)return"";let r=0;for(;r<n;){let i=l.charAt(n-r-1);if(i===e&&!t)r++;else if(i!==e&&t)r++;else break}return l.slice(0,n-r)}function ge(l,e){if(l.indexOf(e[1])===-1)return-1;let t=0;for(let n=0;n<l.length;n++)if(l[n]==="\\")n++;else if(l[n]===e[0])t++;else if(l[n]===e[1]&&(t--,t<0))return n;return t>0?-2:-1}function fe(l,e=0){let t=e,n="";for(let r of l)if(r==="	"){let i=4-t%4;n+=" ".repeat(i),t+=i}else n+=r,t++;return n}function me(l,e,t,n,r){let i=e.href,s=e.title||null,a=l[1].replace(r.other.outputLinkReplace,"$1");n.state.inLink=!0;let o={type:l[0].charAt(0)==="!"?"image":"link",raw:t,href:i,title:s,text:a,tokens:n.inlineTokens(a)};return n.state.inLink=!1,o}function ut(l,e,t){let n=l.match(t.other.indentCodeCompensation);if(n===null)return e;let r=n[1];return e.split(`
`).map(i=>{let s=i.match(t.other.beginningSpace);if(s===null)return i;let[a]=s;return a.length>=r.length?i.slice(r.length):i}).join(`
`)}var w=class{options;rules;lexer;constructor(e){this.options=e||R}space(e){let t=this.rules.block.newline.exec(e);if(t&&t[0].length>0)return{type:"space",raw:t[0]}}code(e){let t=this.rules.block.code.exec(e);if(t){let n=t[0].replace(this.rules.other.codeRemoveIndent,"");return{type:"code",raw:t[0],codeBlockStyle:"indented",text:this.options.pedantic?n:I(n,`
`)}}}fences(e){let t=this.rules.block.fences.exec(e);if(t){let n=t[0],r=ut(n,t[3]||"",this.rules);return{type:"code",raw:n,lang:t[2]?t[2].trim().replace(this.rules.inline.anyPunctuation,"$1"):t[2],text:r}}}heading(e){let t=this.rules.block.heading.exec(e);if(t){let n=t[2].trim();if(this.rules.other.endingHash.test(n)){let r=I(n,"#");(this.options.pedantic||!r||this.rules.other.endingSpaceChar.test(r))&&(n=r.trim())}return{type:"heading",raw:t[0],depth:t[1].length,text:n,tokens:this.lexer.inline(n)}}}hr(e){let t=this.rules.block.hr.exec(e);if(t)return{type:"hr",raw:I(t[0],`
`)}}blockquote(e){let t=this.rules.block.blockquote.exec(e);if(t){let n=I(t[0],`
`).split(`
`),r="",i="",s=[];for(;n.length>0;){let a=!1,o=[],u;for(u=0;u<n.length;u++)if(this.rules.other.blockquoteStart.test(n[u]))o.push(n[u]),a=!0;else if(!a)o.push(n[u]);else break;n=n.slice(u);let p=o.join(`
`),c=p.replace(this.rules.other.blockquoteSetextReplace,`
    $1`).replace(this.rules.other.blockquoteSetextReplace2,"");r=r?`${r}
${p}`:p,i=i?`${i}
${c}`:c;let d=this.lexer.state.top;if(this.lexer.state.top=!0,this.lexer.blockTokens(c,s,!0),this.lexer.state.top=d,n.length===0)break;let h=s.at(-1);if(h?.type==="code")break;if(h?.type==="blockquote"){let T=h,f=T.raw+`
`+n.join(`
`),$=this.blockquote(f);s[s.length-1]=$,r=r.substring(0,r.length-T.raw.length)+$.raw,i=i.substring(0,i.length-T.text.length)+$.text;break}else if(h?.type==="list"){let T=h,f=T.raw+`
`+n.join(`
`),$=this.list(f);s[s.length-1]=$,r=r.substring(0,r.length-h.raw.length)+$.raw,i=i.substring(0,i.length-T.raw.length)+$.raw,n=f.substring(s.at(-1).raw.length).split(`
`);continue}}return{type:"blockquote",raw:r,tokens:s,text:i}}}list(e){let t=this.rules.block.list.exec(e);if(t){let n=t[1].trim(),r=n.length>1,i={type:"list",raw:"",ordered:r,start:r?+n.slice(0,-1):"",loose:!1,items:[]};n=r?`\\d{1,9}\\${n.slice(-1)}`:`\\${n}`,this.options.pedantic&&(n=r?n:"[*+-]");let s=this.rules.other.listItemRegex(n),a=!1;for(;e;){let u=!1,p="",c="";if(!(t=s.exec(e))||this.rules.block.hr.test(e))break;p=t[0],e=e.substring(p.length);let d=fe(t[2].split(`
`,1)[0],t[1].length),h=e.split(`
`,1)[0],T=!d.trim(),f=0;if(this.options.pedantic?(f=2,c=d.trimStart()):T?f=t[1].length+1:(f=d.search(this.rules.other.nonSpaceChar),f=f>4?1:f,c=d.slice(f),f+=t[1].length),T&&this.rules.other.blankLine.test(h)&&(p+=h+`
`,e=e.substring(h.length+1),u=!0),!u){let $=this.rules.other.nextBulletRegex(f),ee=this.rules.other.hrRegex(f),te=this.rules.other.fencesBeginRegex(f),ne=this.rules.other.headingBeginRegex(f),xe=this.rules.other.htmlBeginRegex(f),be=this.rules.other.blockquoteBeginRegex(f);for(;e;){let Z=e.split(`
`,1)[0],C;if(h=Z,this.options.pedantic?(h=h.replace(this.rules.other.listReplaceNesting,"  "),C=h):C=h.replace(this.rules.other.tabCharGlobal,"    "),te.test(h)||ne.test(h)||xe.test(h)||be.test(h)||$.test(h)||ee.test(h))break;if(C.search(this.rules.other.nonSpaceChar)>=f||!h.trim())c+=`
`+C.slice(f);else{if(T||d.replace(this.rules.other.tabCharGlobal,"    ").search(this.rules.other.nonSpaceChar)>=4||te.test(d)||ne.test(d)||ee.test(d))break;c+=`
`+h}T=!h.trim(),p+=Z+`
`,e=e.substring(Z.length+1),d=C.slice(f)}}i.loose||(a?i.loose=!0:this.rules.other.doubleBlankLine.test(p)&&(a=!0)),i.items.push({type:"list_item",raw:p,task:!!this.options.gfm&&this.rules.other.listIsTask.test(c),loose:!1,text:c,tokens:[]}),i.raw+=p}let o=i.items.at(-1);if(o)o.raw=o.raw.trimEnd(),o.text=o.text.trimEnd();else return;i.raw=i.raw.trimEnd();for(let u of i.items){if(this.lexer.state.top=!1,u.tokens=this.lexer.blockTokens(u.text,[]),u.task){if(u.text=u.text.replace(this.rules.other.listReplaceTask,""),u.tokens[0]?.type==="text"||u.tokens[0]?.type==="paragraph"){u.tokens[0].raw=u.tokens[0].raw.replace(this.rules.other.listReplaceTask,""),u.tokens[0].text=u.tokens[0].text.replace(this.rules.other.listReplaceTask,"");for(let c=this.lexer.inlineQueue.length-1;c>=0;c--)if(this.rules.other.listIsTask.test(this.lexer.inlineQueue[c].src)){this.lexer.inlineQueue[c].src=this.lexer.inlineQueue[c].src.replace(this.rules.other.listReplaceTask,"");break}}let p=this.rules.other.listTaskCheckbox.exec(u.raw);if(p){let c={type:"checkbox",raw:p[0]+" ",checked:p[0]!=="[ ]"};u.checked=c.checked,i.loose?u.tokens[0]&&["paragraph","text"].includes(u.tokens[0].type)&&"tokens"in u.tokens[0]&&u.tokens[0].tokens?(u.tokens[0].raw=c.raw+u.tokens[0].raw,u.tokens[0].text=c.raw+u.tokens[0].text,u.tokens[0].tokens.unshift(c)):u.tokens.unshift({type:"paragraph",raw:c.raw,text:c.raw,tokens:[c]}):u.tokens.unshift(c)}}if(!i.loose){let p=u.tokens.filter(d=>d.type==="space"),c=p.length>0&&p.some(d=>this.rules.other.anyLine.test(d.raw));i.loose=c}}if(i.loose)for(let u of i.items){u.loose=!0;for(let p of u.tokens)p.type==="text"&&(p.type="paragraph")}return i}}html(e){let t=this.rules.block.html.exec(e);if(t)return{type:"html",block:!0,raw:t[0],pre:t[1]==="pre"||t[1]==="script"||t[1]==="style",text:t[0]}}def(e){let t=this.rules.block.def.exec(e);if(t){let n=t[1].toLowerCase().replace(this.rules.other.multipleSpaceGlobal," "),r=t[2]?t[2].replace(this.rules.other.hrefBrackets,"$1").replace(this.rules.inline.anyPunctuation,"$1"):"",i=t[3]?t[3].substring(1,t[3].length-1).replace(this.rules.inline.anyPunctuation,"$1"):t[3];return{type:"def",tag:n,raw:t[0],href:r,title:i}}}table(e){let t=this.rules.block.table.exec(e);if(!t||!this.rules.other.tableDelimiter.test(t[2]))return;let n=Y(t[1]),r=t[2].replace(this.rules.other.tableAlignChars,"").split("|"),i=t[3]?.trim()?t[3].replace(this.rules.other.tableRowBlankLine,"").split(`
`):[],s={type:"table",raw:t[0],header:[],align:[],rows:[]};if(n.length===r.length){for(let a of r)this.rules.other.tableAlignRight.test(a)?s.align.push("right"):this.rules.other.tableAlignCenter.test(a)?s.align.push("center"):this.rules.other.tableAlignLeft.test(a)?s.align.push("left"):s.align.push(null);for(let a=0;a<n.length;a++)s.header.push({text:n[a],tokens:this.lexer.inline(n[a]),header:!0,align:s.align[a]});for(let a of i)s.rows.push(Y(a,s.header.length).map((o,u)=>({text:o,tokens:this.lexer.inline(o),header:!1,align:s.align[u]})));return s}}lheading(e){let t=this.rules.block.lheading.exec(e);if(t){let n=t[1].trim();return{type:"heading",raw:t[0],depth:t[2].charAt(0)==="="?1:2,text:n,tokens:this.lexer.inline(n)}}}paragraph(e){let t=this.rules.block.paragraph.exec(e);if(t){let n=t[1].charAt(t[1].length-1)===`
`?t[1].slice(0,-1):t[1];return{type:"paragraph",raw:t[0],text:n,tokens:this.lexer.inline(n)}}}text(e){let t=this.rules.block.text.exec(e);if(t)return{type:"text",raw:t[0],text:t[0],tokens:this.lexer.inline(t[0])}}escape(e){let t=this.rules.inline.escape.exec(e);if(t)return{type:"escape",raw:t[0],text:t[1]}}tag(e){let t=this.rules.inline.tag.exec(e);if(t)return!this.lexer.state.inLink&&this.rules.other.startATag.test(t[0])?this.lexer.state.inLink=!0:this.lexer.state.inLink&&this.rules.other.endATag.test(t[0])&&(this.lexer.state.inLink=!1),!this.lexer.state.inRawBlock&&this.rules.other.startPreScriptTag.test(t[0])?this.lexer.state.inRawBlock=!0:this.lexer.state.inRawBlock&&this.rules.other.endPreScriptTag.test(t[0])&&(this.lexer.state.inRawBlock=!1),{type:"html",raw:t[0],inLink:this.lexer.state.inLink,inRawBlock:this.lexer.state.inRawBlock,block:!1,text:t[0]}}link(e){let t=this.rules.inline.link.exec(e);if(t){let n=t[2].trim();if(!this.options.pedantic&&this.rules.other.startAngleBracket.test(n)){if(!this.rules.other.endAngleBracket.test(n))return;let s=I(n.slice(0,-1),"\\");if((n.length-s.length)%2===0)return}else{let s=ge(t[2],"()");if(s===-2)return;if(s>-1){let o=(t[0].indexOf("!")===0?5:4)+t[1].length+s;t[2]=t[2].substring(0,s),t[0]=t[0].substring(0,o).trim(),t[3]=""}}let r=t[2],i="";if(this.options.pedantic){let s=this.rules.other.pedanticHrefTitle.exec(r);s&&(r=s[1],i=s[3])}else i=t[3]?t[3].slice(1,-1):"";return r=r.trim(),this.rules.other.startAngleBracket.test(r)&&(this.options.pedantic&&!this.rules.other.endAngleBracket.test(n)?r=r.slice(1):r=r.slice(1,-1)),me(t,{href:r&&r.replace(this.rules.inline.anyPunctuation,"$1"),title:i&&i.replace(this.rules.inline.anyPunctuation,"$1")},t[0],this.lexer,this.rules)}}reflink(e,t){let n;if((n=this.rules.inline.reflink.exec(e))||(n=this.rules.inline.nolink.exec(e))){let r=(n[2]||n[1]).replace(this.rules.other.multipleSpaceGlobal," "),i=t[r.toLowerCase()];if(!i){let s=n[0].charAt(0);return{type:"text",raw:s,text:s}}return me(n,i,n[0],this.lexer,this.rules)}}emStrong(e,t,n=""){let r=this.rules.inline.emStrongLDelim.exec(e);if(!r||!r[1]&&!r[2]&&!r[3]&&!r[4]||r[4]&&n.match(this.rules.other.unicodeAlphaNumeric))return;if(!(r[1]||r[3]||"")||!n||this.rules.inline.punctuation.exec(n)){let s=[...r[0]].length-1,a,o,u=s,p=0,c=r[0][0]==="*"?this.rules.inline.emStrongRDelimAst:this.rules.inline.emStrongRDelimUnd;for(c.lastIndex=0,t=t.slice(-1*e.length+s);(r=c.exec(t))!=null;){if(a=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!a)continue;if(o=[...a].length,r[3]||r[4]){u+=o;continue}else if((r[5]||r[6])&&s%3&&!((s+o)%3)){p+=o;continue}if(u-=o,u>0)continue;o=Math.min(o,o+u+p);let d=[...r[0]][0].length,h=e.slice(0,s+r.index+d+o);if(Math.min(s,o)%2){let f=h.slice(1,-1);return{type:"em",raw:h,text:f,tokens:this.lexer.inlineTokens(f)}}let T=h.slice(2,-2);return{type:"strong",raw:h,text:T,tokens:this.lexer.inlineTokens(T)}}}}codespan(e){let t=this.rules.inline.code.exec(e);if(t){let n=t[2].replace(this.rules.other.newLineCharGlobal," "),r=this.rules.other.nonSpaceChar.test(n),i=this.rules.other.startingSpaceChar.test(n)&&this.rules.other.endingSpaceChar.test(n);return r&&i&&(n=n.substring(1,n.length-1)),{type:"codespan",raw:t[0],text:n}}}br(e){let t=this.rules.inline.br.exec(e);if(t)return{type:"br",raw:t[0]}}del(e,t,n=""){let r=this.rules.inline.delLDelim.exec(e);if(!r)return;if(!(r[1]||"")||!n||this.rules.inline.punctuation.exec(n)){let s=[...r[0]].length-1,a,o,u=s,p=this.rules.inline.delRDelim;for(p.lastIndex=0,t=t.slice(-1*e.length+s);(r=p.exec(t))!=null;){if(a=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!a||(o=[...a].length,o!==s))continue;if(r[3]||r[4]){u+=o;continue}if(u-=o,u>0)continue;o=Math.min(o,o+u);let c=[...r[0]][0].length,d=e.slice(0,s+r.index+c+o),h=d.slice(s,-s);return{type:"del",raw:d,text:h,tokens:this.lexer.inlineTokens(h)}}}}autolink(e){let t=this.rules.inline.autolink.exec(e);if(t){let n,r;return t[2]==="@"?(n=t[1],r="mailto:"+n):(n=t[1],r=n),{type:"link",raw:t[0],text:n,href:r,tokens:[{type:"text",raw:n,text:n}]}}}url(e){let t;if(t=this.rules.inline.url.exec(e)){let n,r;if(t[2]==="@")n=t[0],r="mailto:"+n;else{let i;do i=t[0],t[0]=this.rules.inline._backpedal.exec(t[0])?.[0]??"";while(i!==t[0]);n=t[0],t[1]==="www."?r="http://"+t[0]:r=t[0]}return{type:"link",raw:t[0],text:n,href:r,tokens:[{type:"text",raw:n,text:n}]}}}inlineText(e){let t=this.rules.inline.text.exec(e);if(t){let n=this.lexer.state.inRawBlock;return{type:"text",raw:t[0],text:t[0],escaped:n}}}};var x=class l{tokens;options;state;inlineQueue;tokenizer;constructor(e){this.tokens=[],this.tokens.links=Object.create(null),this.options=e||R,this.options.tokenizer=this.options.tokenizer||new w,this.tokenizer=this.options.tokenizer,this.tokenizer.options=this.options,this.tokenizer.lexer=this,this.inlineQueue=[],this.state={inLink:!1,inRawBlock:!1,top:!0};let t={other:m,block:D.normal,inline:E.normal};this.options.pedantic?(t.block=D.pedantic,t.inline=E.pedantic):this.options.gfm&&(t.block=D.gfm,this.options.breaks?t.inline=E.breaks:t.inline=E.gfm),this.tokenizer.rules=t}static get rules(){return{block:D,inline:E}}static lex(e,t){return new l(t).lex(e)}static lexInline(e,t){return new l(t).inlineTokens(e)}lex(e){e=e.replace(m.carriageReturn,`
`),this.blockTokens(e,this.tokens);for(let t=0;t<this.inlineQueue.length;t++){let n=this.inlineQueue[t];this.inlineTokens(n.src,n.tokens)}return this.inlineQueue=[],this.tokens}blockTokens(e,t=[],n=!1){for(this.tokenizer.lexer=this,this.options.pedantic&&(e=e.replace(m.tabCharGlobal,"    ").replace(m.spaceLine,""));e;){let r;if(this.options.extensions?.block?.some(s=>(r=s.call({lexer:this},e,t))?(e=e.substring(r.raw.length),t.push(r),!0):!1))continue;if(r=this.tokenizer.space(e)){e=e.substring(r.raw.length);let s=t.at(-1);r.raw.length===1&&s!==void 0?s.raw+=`
`:t.push(r);continue}if(r=this.tokenizer.code(e)){e=e.substring(r.raw.length);let s=t.at(-1);s?.type==="paragraph"||s?.type==="text"?(s.raw+=(s.raw.endsWith(`
`)?"":`
`)+r.raw,s.text+=`
`+r.text,this.inlineQueue.at(-1).src=s.text):t.push(r);continue}if(r=this.tokenizer.fences(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.heading(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.hr(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.blockquote(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.list(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.html(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.def(e)){e=e.substring(r.raw.length);let s=t.at(-1);s?.type==="paragraph"||s?.type==="text"?(s.raw+=(s.raw.endsWith(`
`)?"":`
`)+r.raw,s.text+=`
`+r.raw,this.inlineQueue.at(-1).src=s.text):this.tokens.links[r.tag]||(this.tokens.links[r.tag]={href:r.href,title:r.title},t.push(r));continue}if(r=this.tokenizer.table(e)){e=e.substring(r.raw.length),t.push(r);continue}if(r=this.tokenizer.lheading(e)){e=e.substring(r.raw.length),t.push(r);continue}let i=e;if(this.options.extensions?.startBlock){let s=1/0,a=e.slice(1),o;this.options.extensions.startBlock.forEach(u=>{o=u.call({lexer:this},a),typeof o=="number"&&o>=0&&(s=Math.min(s,o))}),s<1/0&&s>=0&&(i=e.substring(0,s+1))}if(this.state.top&&(r=this.tokenizer.paragraph(i))){let s=t.at(-1);n&&s?.type==="paragraph"?(s.raw+=(s.raw.endsWith(`
`)?"":`
`)+r.raw,s.text+=`
`+r.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=s.text):t.push(r),n=i.length!==e.length,e=e.substring(r.raw.length);continue}if(r=this.tokenizer.text(e)){e=e.substring(r.raw.length);let s=t.at(-1);s?.type==="text"?(s.raw+=(s.raw.endsWith(`
`)?"":`
`)+r.raw,s.text+=`
`+r.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=s.text):t.push(r);continue}if(e){let s="Infinite loop on byte: "+e.charCodeAt(0);if(this.options.silent){console.error(s);break}else throw new Error(s)}}return this.state.top=!0,t}inline(e,t=[]){return this.inlineQueue.push({src:e,tokens:t}),t}inlineTokens(e,t=[]){this.tokenizer.lexer=this;let n=e,r=null;if(this.tokens.links){let o=Object.keys(this.tokens.links);if(o.length>0)for(;(r=this.tokenizer.rules.inline.reflinkSearch.exec(n))!=null;)o.includes(r[0].slice(r[0].lastIndexOf("[")+1,-1))&&(n=n.slice(0,r.index)+"["+"a".repeat(r[0].length-2)+"]"+n.slice(this.tokenizer.rules.inline.reflinkSearch.lastIndex))}for(;(r=this.tokenizer.rules.inline.anyPunctuation.exec(n))!=null;)n=n.slice(0,r.index)+"++"+n.slice(this.tokenizer.rules.inline.anyPunctuation.lastIndex);let i;for(;(r=this.tokenizer.rules.inline.blockSkip.exec(n))!=null;)i=r[2]?r[2].length:0,n=n.slice(0,r.index+i)+"["+"a".repeat(r[0].length-i-2)+"]"+n.slice(this.tokenizer.rules.inline.blockSkip.lastIndex);n=this.options.hooks?.emStrongMask?.call({lexer:this},n)??n;let s=!1,a="";for(;e;){s||(a=""),s=!1;let o;if(this.options.extensions?.inline?.some(p=>(o=p.call({lexer:this},e,t))?(e=e.substring(o.raw.length),t.push(o),!0):!1))continue;if(o=this.tokenizer.escape(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.tag(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.link(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.reflink(e,this.tokens.links)){e=e.substring(o.raw.length);let p=t.at(-1);o.type==="text"&&p?.type==="text"?(p.raw+=o.raw,p.text+=o.text):t.push(o);continue}if(o=this.tokenizer.emStrong(e,n,a)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.codespan(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.br(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.del(e,n,a)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.autolink(e)){e=e.substring(o.raw.length),t.push(o);continue}if(!this.state.inLink&&(o=this.tokenizer.url(e))){e=e.substring(o.raw.length),t.push(o);continue}let u=e;if(this.options.extensions?.startInline){let p=1/0,c=e.slice(1),d;this.options.extensions.startInline.forEach(h=>{d=h.call({lexer:this},c),typeof d=="number"&&d>=0&&(p=Math.min(p,d))}),p<1/0&&p>=0&&(u=e.substring(0,p+1))}if(o=this.tokenizer.inlineText(u)){e=e.substring(o.raw.length),o.raw.slice(-1)!=="_"&&(a=o.raw.slice(-1)),s=!0;let p=t.at(-1);p?.type==="text"?(p.raw+=o.raw,p.text+=o.text):t.push(o);continue}if(e){let p="Infinite loop on byte: "+e.charCodeAt(0);if(this.options.silent){console.error(p);break}else throw new Error(p)}}return t}};var y=class{options;parser;constructor(e){this.options=e||R}space(e){return""}code({text:e,lang:t,escaped:n}){let r=(t||"").match(m.notSpaceStart)?.[0],i=e.replace(m.endingNewline,"")+`
`;return r?'<pre><code class="language-'+O(r)+'">'+(n?i:O(i,!0))+`</code></pre>
`:"<pre><code>"+(n?i:O(i,!0))+`</code></pre>
`}blockquote({tokens:e}){return`<blockquote>
${this.parser.parse(e)}</blockquote>
`}html({text:e}){return e}def(e){return""}heading({tokens:e,depth:t}){return`<h${t}>${this.parser.parseInline(e)}</h${t}>
`}hr(e){return`<hr>
`}list(e){let t=e.ordered,n=e.start,r="";for(let a=0;a<e.items.length;a++){let o=e.items[a];r+=this.listitem(o)}let i=t?"ol":"ul",s=t&&n!==1?' start="'+n+'"':"";return"<"+i+s+`>
`+r+"</"+i+`>
`}listitem(e){return`<li>${this.parser.parse(e.tokens)}</li>
`}checkbox({checked:e}){return"<input "+(e?'checked="" ':"")+'disabled="" type="checkbox"> '}paragraph({tokens:e}){return`<p>${this.parser.parseInline(e)}</p>
`}table(e){let t="",n="";for(let i=0;i<e.header.length;i++)n+=this.tablecell(e.header[i]);t+=this.tablerow({text:n});let r="";for(let i=0;i<e.rows.length;i++){let s=e.rows[i];n="";for(let a=0;a<s.length;a++)n+=this.tablecell(s[a]);r+=this.tablerow({text:n})}return r&&(r=`<tbody>${r}</tbody>`),`<table>
<thead>
`+t+`</thead>
`+r+`</table>
`}tablerow({text:e}){return`<tr>
${e}</tr>
`}tablecell(e){let t=this.parser.parseInline(e.tokens),n=e.header?"th":"td";return(e.align?`<${n} align="${e.align}">`:`<${n}>`)+t+`</${n}>
`}strong({tokens:e}){return`<strong>${this.parser.parseInline(e)}</strong>`}em({tokens:e}){return`<em>${this.parser.parseInline(e)}</em>`}codespan({text:e}){return`<code>${O(e,!0)}</code>`}br(e){return"<br>"}del({tokens:e}){return`<del>${this.parser.parseInline(e)}</del>`}link({href:e,title:t,tokens:n}){let r=this.parser.parseInline(n),i=V(e);if(i===null)return r;e=i;let s='<a href="'+e+'"';return t&&(s+=' title="'+O(t)+'"'),s+=">"+r+"</a>",s}image({href:e,title:t,text:n,tokens:r}){r&&(n=this.parser.parseInline(r,this.parser.textRenderer));let i=V(e);if(i===null)return O(n);e=i;let s=`<img src="${e}" alt="${O(n)}"`;return t&&(s+=` title="${O(t)}"`),s+=">",s}text(e){return"tokens"in e&&e.tokens?this.parser.parseInline(e.tokens):"escaped"in e&&e.escaped?e.text:O(e.text)}};var S=class{strong({text:e}){return e}em({text:e}){return e}codespan({text:e}){return e}del({text:e}){return e}html({text:e}){return e}text({text:e}){return e}link({text:e}){return""+e}image({text:e}){return""+e}br(){return""}checkbox({raw:e}){return e}};var b=class l{options;renderer;textRenderer;constructor(e){this.options=e||R,this.options.renderer=this.options.renderer||new y,this.renderer=this.options.renderer,this.renderer.options=this.options,this.renderer.parser=this,this.textRenderer=new S}static parse(e,t){return new l(t).parse(e)}static parseInline(e,t){return new l(t).parseInline(e)}parse(e){this.renderer.parser=this;let t="";for(let n=0;n<e.length;n++){let r=e[n];if(this.options.extensions?.renderers?.[r.type]){let s=r,a=this.options.extensions.renderers[s.type].call({parser:this},s);if(a!==!1||!["space","hr","heading","code","table","blockquote","list","html","def","paragraph","text"].includes(s.type)){t+=a||"";continue}}let i=r;switch(i.type){case"space":{t+=this.renderer.space(i);break}case"hr":{t+=this.renderer.hr(i);break}case"heading":{t+=this.renderer.heading(i);break}case"code":{t+=this.renderer.code(i);break}case"table":{t+=this.renderer.table(i);break}case"blockquote":{t+=this.renderer.blockquote(i);break}case"list":{t+=this.renderer.list(i);break}case"checkbox":{t+=this.renderer.checkbox(i);break}case"html":{t+=this.renderer.html(i);break}case"def":{t+=this.renderer.def(i);break}case"paragraph":{t+=this.renderer.paragraph(i);break}case"text":{t+=this.renderer.text(i);break}default:{let s='Token with "'+i.type+'" type was not found.';if(this.options.silent)return console.error(s),"";throw new Error(s)}}}return t}parseInline(e,t=this.renderer){this.renderer.parser=this;let n="";for(let r=0;r<e.length;r++){let i=e[r];if(this.options.extensions?.renderers?.[i.type]){let a=this.options.extensions.renderers[i.type].call({parser:this},i);if(a!==!1||!["escape","html","link","image","strong","em","codespan","br","del","text"].includes(i.type)){n+=a||"";continue}}let s=i;switch(s.type){case"escape":{n+=t.text(s);break}case"html":{n+=t.html(s);break}case"link":{n+=t.link(s);break}case"image":{n+=t.image(s);break}case"checkbox":{n+=t.checkbox(s);break}case"strong":{n+=t.strong(s);break}case"em":{n+=t.em(s);break}case"codespan":{n+=t.codespan(s);break}case"br":{n+=t.br(s);break}case"del":{n+=t.del(s);break}case"text":{n+=t.text(s);break}default:{let a='Token with "'+s.type+'" type was not found.';if(this.options.silent)return console.error(a),"";throw new Error(a)}}}return n}};var P=class{options;block;constructor(e){this.options=e||R}static passThroughHooks=new Set(["preprocess","postprocess","processAllTokens","emStrongMask"]);static passThroughHooksRespectAsync=new Set(["preprocess","postprocess","processAllTokens"]);preprocess(e){return e}postprocess(e){return e}processAllTokens(e){return e}emStrongMask(e){return e}provideLexer(){return this.block?x.lex:x.lexInline}provideParser(){return this.block?b.parse:b.parseInline}};var A=class{defaults=_();options=this.setOptions;parse=this.parseMarkdown(!0);parseInline=this.parseMarkdown(!1);Parser=b;Renderer=y;TextRenderer=S;Lexer=x;Tokenizer=w;Hooks=P;constructor(...e){this.use(...e)}walkTokens(e,t){let n=[];for(let r of e)switch(n=n.concat(t.call(this,r)),r.type){case"table":{let i=r;for(let s of i.header)n=n.concat(this.walkTokens(s.tokens,t));for(let s of i.rows)for(let a of s)n=n.concat(this.walkTokens(a.tokens,t));break}case"list":{let i=r;n=n.concat(this.walkTokens(i.items,t));break}default:{let i=r;this.defaults.extensions?.childTokens?.[i.type]?this.defaults.extensions.childTokens[i.type].forEach(s=>{let a=i[s].flat(1/0);n=n.concat(this.walkTokens(a,t))}):i.tokens&&(n=n.concat(this.walkTokens(i.tokens,t)))}}return n}use(...e){let t=this.defaults.extensions||{renderers:{},childTokens:{}};return e.forEach(n=>{let r={...n};if(r.async=this.defaults.async||r.async||!1,n.extensions&&(n.extensions.forEach(i=>{if(!i.name)throw new Error("extension name required");if("renderer"in i){let s=t.renderers[i.name];s?t.renderers[i.name]=function(...a){let o=i.renderer.apply(this,a);return o===!1&&(o=s.apply(this,a)),o}:t.renderers[i.name]=i.renderer}if("tokenizer"in i){if(!i.level||i.level!=="block"&&i.level!=="inline")throw new Error("extension level must be 'block' or 'inline'");let s=t[i.level];s?s.unshift(i.tokenizer):t[i.level]=[i.tokenizer],i.start&&(i.level==="block"?t.startBlock?t.startBlock.push(i.start):t.startBlock=[i.start]:i.level==="inline"&&(t.startInline?t.startInline.push(i.start):t.startInline=[i.start]))}"childTokens"in i&&i.childTokens&&(t.childTokens[i.name]=i.childTokens)}),r.extensions=t),n.renderer){let i=this.defaults.renderer||new y(this.defaults);for(let s in n.renderer){if(!(s in i))throw new Error(`renderer '${s}' does not exist`);if(["options","parser"].includes(s))continue;let a=s,o=n.renderer[a],u=i[a];i[a]=(...p)=>{let c=o.apply(i,p);return c===!1&&(c=u.apply(i,p)),c||""}}r.renderer=i}if(n.tokenizer){let i=this.defaults.tokenizer||new w(this.defaults);for(let s in n.tokenizer){if(!(s in i))throw new Error(`tokenizer '${s}' does not exist`);if(["options","rules","lexer"].includes(s))continue;let a=s,o=n.tokenizer[a],u=i[a];i[a]=(...p)=>{let c=o.apply(i,p);return c===!1&&(c=u.apply(i,p)),c}}r.tokenizer=i}if(n.hooks){let i=this.defaults.hooks||new P;for(let s in n.hooks){if(!(s in i))throw new Error(`hook '${s}' does not exist`);if(["options","block"].includes(s))continue;let a=s,o=n.hooks[a],u=i[a];P.passThroughHooks.has(s)?i[a]=p=>{if(this.defaults.async&&P.passThroughHooksRespectAsync.has(s))return(async()=>{let d=await o.call(i,p);return u.call(i,d)})();let c=o.call(i,p);return u.call(i,c)}:i[a]=(...p)=>{if(this.defaults.async)return(async()=>{let d=await o.apply(i,p);return d===!1&&(d=await u.apply(i,p)),d})();let c=o.apply(i,p);return c===!1&&(c=u.apply(i,p)),c}}r.hooks=i}if(n.walkTokens){let i=this.defaults.walkTokens,s=n.walkTokens;r.walkTokens=function(a){let o=[];return o.push(s.call(this,a)),i&&(o=o.concat(i.call(this,a))),o}}this.defaults={...this.defaults,...r}}),this}setOptions(e){return this.defaults={...this.defaults,...e},this}lexer(e,t){return x.lex(e,t??this.defaults)}parser(e,t){return b.parse(e,t??this.defaults)}parseMarkdown(e){return(n,r)=>{let i={...r},s={...this.defaults,...i},a=this.onError(!!s.silent,!!s.async);if(this.defaults.async===!0&&i.async===!1)return a(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));if(typeof n>"u"||n===null)return a(new Error("marked(): input parameter is undefined or null"));if(typeof n!="string")return a(new Error("marked(): input parameter is of type "+Object.prototype.toString.call(n)+", string expected"));if(s.hooks&&(s.hooks.options=s,s.hooks.block=e),s.async)return(async()=>{let o=s.hooks?await s.hooks.preprocess(n):n,p=await(s.hooks?await s.hooks.provideLexer():e?x.lex:x.lexInline)(o,s),c=s.hooks?await s.hooks.processAllTokens(p):p;s.walkTokens&&await Promise.all(this.walkTokens(c,s.walkTokens));let h=await(s.hooks?await s.hooks.provideParser():e?b.parse:b.parseInline)(c,s);return s.hooks?await s.hooks.postprocess(h):h})().catch(a);try{s.hooks&&(n=s.hooks.preprocess(n));let u=(s.hooks?s.hooks.provideLexer():e?x.lex:x.lexInline)(n,s);s.hooks&&(u=s.hooks.processAllTokens(u)),s.walkTokens&&this.walkTokens(u,s.walkTokens);let c=(s.hooks?s.hooks.provideParser():e?b.parse:b.parseInline)(u,s);return s.hooks&&(c=s.hooks.postprocess(c)),c}catch(o){return a(o)}}}onError(e,t){return n=>{if(n.message+=`
Please report this to https://github.com/markedjs/marked.`,e){let r="<p>An error occurred:</p><pre>"+O(n.message+"",!0)+"</pre>";return t?Promise.resolve(r):r}if(t)return Promise.reject(n);throw n}}};var M=new A;function g(l,e){return M.parse(l,e)}g.options=g.setOptions=function(l){return M.setOptions(l),g.defaults=M.defaults,N(g.defaults),g};g.getDefaults=_;g.defaults=R;g.use=function(...l){return M.use(...l),g.defaults=M.defaults,N(g.defaults),g};g.walkTokens=function(l,e){return M.walkTokens(l,e)};g.parseInline=M.parseInline;g.Parser=b;g.parser=b.parse;g.Renderer=y;g.TextRenderer=S;g.Lexer=x;g.lexer=x.lex;g.Tokenizer=w;g.Hooks=P;g.parse=g;var pt=g.options,ct=g.setOptions,ht=g.use,kt=g.walkTokens,dt=g.parseInline,gt=g,ft=b.parse,mt=x.lex;

if(__exports != exports)module.exports = exports;return module.exports}));
    return module.exports;
})();

// src/bb-render.js
// 正文、预览和编辑器工具栏共用同一套链接规则。协议检查与 HTML 转义相互独立。
function isSafeBBUrl(value, link = false) {
    if (typeof value !== 'string' || /[\x00-\x1f\x7f<>"\\]/.test(value)) return false;
    const url = value.trim();
    if (link && /^mailto:[^@\s?]+@[^@\s?]+(?:\?[^\s]*)?$/i.test(url)) return true;
    if (!/^(?:https?:\/\/[^/?#\s]|\.\.?\/|[/?#])/i.test(url)) return false;
    try {
        const parsed = new URL(url, 'https://forum.example/');
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

// 只在遇到配对的结束标签后才生成 HTML，避免浏览器自动修补未闭合的 BBCode。
function bb2html(str, textArea) {
    const source = String(str ?? '');
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    const stack = [{ tag: '', parts: [] }];
    const token = /\[(?:s:(\d+)|(\/?)([a-z][a-z0-9]*|\*)(?:=([^\[\]\r\n]*))?)\]/gi;
    const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const current = () => stack[stack.length - 1];

    function append(html, tag = '') {
        const parent = current();
        // 表格的结构元素中不能插入任意 HTML，否则浏览器会将文字移到表格前面。
        if ((parent.tag === 'table' && tag !== 'tr') ||
            (parent.tag === 'tr' && tag !== 'td' && tag !== 'th')) {
            if (html.trim()) parent.invalid = true;
        }
        parent.parts.push(html);
    }

    function text(raw) {
        if (!raw) return;
        const parent = current().tag;
        if (parent === 'table' || parent === 'tr' || (parent === 'list' && !raw.trim())) {
            append(escape(raw));
        } else {
            let html = escape(raw).replace(/\r\n?|\n/g, '<br data-bb-tag="br">');
            if (bangumi && raw.includes('(bgm')) {
                html = html.replace(/\(bgm\d{2,3}\)/g, code => {
                    const src = bangumiSmileUrl(code);
                    return src ? '<img src="' + src + '" data-bgm-code="' + code + '" alt="' + code + '">' : code;
                });
            }
            append(html);
        }
    }

    function forumImage(tag, id) {
        // 上传预览可能使用本地 blob 或文件图标，只接受论坛辅助函数生成的图片地址。
        if (typeof document === 'undefined' || !document.createElement) return '';
        try {
            const preview = tag === 's' ? smilepath(id) : attpath(id, tag, textArea);
            if (!preview) return '';
            const template = document.createElement('template');
            template.innerHTML = preview;
            const src = template.content.querySelector('img')?.getAttribute('src');
            if (!src) return '';
            const local = (tag === 'upload' && /^blob:/i.test(src)) ||
                (typeof uploadfile === 'string' && src === uploadfile);
            const relative = !/^[a-z][a-z\d+.-]*:/i.test(src.trim());
            if (!local && !isSafeBBUrl(relative ? './' + src : src)) return '';
            const marker = tag === 's' ? 'smile="' + id + '"' : 'type="' + tag + '_' + id + '" width="240"';
            return '<img src="' + escape(src) + '" ' + marker + '>';
        } catch {
            // 不支持对应论坛接口时，保留原贴中的附件和表情编号。
            return '';
        }
    }

    function render(node, end) {
        const { tag, arg, parts, start } = node;
        const hasArg = arg !== undefined;
        const value = hasArg ? escape(arg) : '';
        const attrs = ' data-bb-tag="' + tag + '"' + (hasArg ? ' data-bb-arg="' + value + '"' : '');
        const body = parts.join('');
        const raw = () => source.slice(start, end);

        if (/^(b|i|u|strike|sub|sup)$/.test(tag)) return '<' + tag + '>' + body + '</' + tag + '>';
        if (bangumi && tag === 's') return '<s>' + body + '</s>';
        if (bangumi && tag === 'mask') return '<span' + attrs + '>' + body + '</span>';
        if (/^(blockquote|h[1-6]|tr|li)$/.test(tag)) return '<' + tag + attrs + '>' + body + '</' + tag + '>';
        if (/^(quote|sell|hide|collapse|spoiler)$/.test(tag)) {
            const legend = tag + (hasArg ? '=' + value : ':');
            return '<fieldset' + attrs + '><legend>' + legend + '</legend>' + body + '</fieldset>';
        }
        switch (tag) {
            case 'pre':
                return '<pre' + attrs + '><span>' + escape(raw()) + '</span></pre>';
            case 'code': {
                const language = arg && /^[\w#+.-]+$/.test(arg) ? ' class="language-' + value + '"' : '';
                return '<pre' + attrs + '><code' + language + '>' + escape(raw()) + '</code></pre>';
            }
            case 'url':
            case 'email': {
                let href = (arg ?? raw()).trim();
                if (tag === 'email' && !/^mailto:/i.test(href)) href = 'mailto:' + href;
                if (!isSafeBBUrl(href, true)) return '';
                const plain = hasArg ? '' : ' data-bb-plain="1"';
                return '<a href="' + escape(href) + '"' + attrs + plain + '>' + (hasArg ? body : escape(raw())) + '</a>';
            }
            case 'img': {
                const src = raw().trim();
                if (!isSafeBBUrl(src)) return '';
                const size = hasArg && /^(\d{1,5})(?:[,x](\d{1,5}))?$/i.exec(arg);
                if (hasArg && !size) return '';
                const width = size ? ' width="' + size[1] + '"' : '';
                const height = size && size[2] ? ' height="' + size[2] + '"' : '';
                return '<img src="' + escape(src) + '"' + attrs + width + height + '>';
            }
            case 'audio':
            case 'video': {
                const src = raw().trim();
                if (!isSafeBBUrl(src)) return '';
                const hint = typeof tr === 'function' ? tr(tag === 'audio' ? 'editor.audioFallback' : 'editor.videoFallback') : '';
                return '<' + tag + ' src="' + escape(src) + '"' + attrs + ' controls preload="none">' +
                    escape(hint) + '</' + tag + '>';
            }
            case 'size':
            case 'font':
            case 'color':
            case 'backcolor': {
                if (!arg || (tag === 'size' && !/^\d+$/.test(arg))) return '';
                if (bangumi && tag === 'size') {
                    if (!(Number(arg) >= 1 && Number(arg) <= 49)) return '';
                    return '<span style="font-size:' + value + 'px"' + attrs + '>' + body + '</span>';
                }
                if ((tag === 'color' || tag === 'backcolor') &&
                    !/^(?:#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,%+\s/-]+\))$/i.test(arg)) return '';
                const style = tag === 'backcolor' ? 'style="background-color:' + value + '"'
                    : (tag === 'font' ? 'face' : tag) + '="' + value + '"';
                return '<font ' + style + attrs + '>' + body + '</font>';
            }
            case 'align':
                if (!arg || !/^(left|center|right|justify)$/i.test(arg)) return '';
                return '<div align="' + value + '"' + attrs + '>' + body + '</div>';
            case 'list':
                if (!hasArg) return '<ul' + attrs + '>' + body + '</ul>';
                if (!/^[1aAiI]$/.test(arg)) return '';
                return '<ol type="' + value + '"' + attrs + '>' + body + '</ol>';
            case '*':
                return '<li data-bb-marker="*"' + attrs + '>' + body + '</li>';
            case 'table':
                if (hasArg && !/^\d{1,5}%?$/.test(arg)) return '';
                return '<table class="t" cellspacing="0"' + (hasArg ? ' width="' + value + '"' : '') + attrs + '>' + body + '</table>';
            case 'td':
            case 'th': {
                const spans = hasArg && /^(\d{1,3}),(\d{1,3})(?:,(\d{1,5}%?))?$/.exec(arg);
                if (hasArg && !spans) return '';
                const dimensions = spans ? ' colspan="' + spans[1] + '" rowspan="' + spans[2] + '"' +
                    (spans[3] ? ' width="' + spans[3] + '"' : '') : '';
                return '<' + tag + attrs + dimensions + '>' + body + '</' + tag + '>';
            }
            default:
                return '';
        }
    }

    function close(end, next) {
        const node = stack.pop();
        const html = !node.invalid && render(node, end);
        if (html) append(html, node.tag);
        else text(source.slice(node.open, next));
    }

    let cursor = 0, match;
    while ((match = token.exec(source))) {
        text(source.slice(cursor, match.index));
        cursor = token.lastIndex;
        const [raw, smile, closing, name, attribute] = match;
        if (smile) {
            const image = forumImage('s', smile);
            if (image) append(image);
            else text(raw);
            continue;
        }
        const tag = name.toLowerCase();
        const hasArg = attribute !== undefined;
        if (current().tag === '*' && ((closing && tag === 'list') || (!closing && (tag === '*' || tag === 'li')))) {
            close(match.index, match.index);
        }
        if (closing) {
            if (current().tag === tag && !hasArg) close(match.index, cursor);
            else text(raw);
            continue;
        }
        if (tag === 'hr' && !hasArg) {
            append('<hr data-bb-tag="hr">');
            continue;
        }
        if ((tag === 'upload' || tag === 'attachment') && /^\d+$/.test(attribute)) {
            const image = forumImage(tag, attribute);
            if (image) append(image);
            else text(raw);
            continue;
        }

        const parent = current().tag;
        const simple = !hasArg && (/^(b|i|u|strike|sub|sup|blockquote|h[1-6]|pre|li|\*|tr|audio|video)$/.test(tag) ||
            (bangumi && (tag === 's' || tag === 'mask')));
        const configurable = /^(quote|code|sell|hide|collapse|spoiler|url|email|img|size|font|color|backcolor|align|list|table|td|th)$/.test(tag);
        if ((!simple && !configurable) ||
            ((tag === 'li' || tag === '*') && parent !== 'list') ||
            (tag === 'tr' && parent !== 'table') || ((tag === 'th' || tag === 'td') && parent !== 'tr')) {
            text(raw);
            continue;
        }
        // 极深嵌套原样保留，避免生成会被浏览器截断的 DOM。
        if (stack.length >= 128) {
            text(source.slice(match.index));
            cursor = source.length;
            break;
        }
        const arg = attribute?.replace(/^(["'])(.*)\1$/, '$2');
        stack.push({ tag, arg, open: match.index, start: cursor, parts: [] });

        // 代码块、媒体地址和无参数链接的正文是原文，其中的方括号不触发嵌套解析。
        if (/^(code|pre|img|audio|video)$/.test(tag) || (!hasArg && (tag === 'url' || tag === 'email'))) {
            const end = new RegExp('\\[/' + tag + '\\]', 'ig');
            end.lastIndex = cursor;
            const found = end.exec(source);
            if (!found) break;
            close(found.index, end.lastIndex);
            cursor = token.lastIndex = end.lastIndex;
        }
    }
    if (stack.length > 1) {
        cursor = stack[1].open;
        stack.length = 1;
    }
    text(source.slice(cursor));
    return stack[0].parts.join('');
}

// src/bb-serialize.js
// 编辑器直接传容器节点，外部 HTML 片段在惰性模板中解析，不修改原稿 DOM。
function html2bb(input) {
    let root = input;
    if (typeof input === 'string') {
        const template = document.createElement('template');
        template.innerHTML = input;
        root = template.content;
    }
    if (!root) return '';
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    const editing = root.nodeType === 1 && root.getAttribute('contenteditable') === 'true';
    const omitted = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'head', 'title']);
    const blocks = new Set(['p', 'div', 'main', 'address', 'article', 'aside', 'header', 'footer', 'section',
        'figure', 'figcaption', 'blockquote', 'center', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'table', 'hr']);
    const inline = { strong: 'b', b: 'b', em: 'i', i: 'i', ins: 'u', u: 'u', del: 'strike', s: 'strike',
        strike: 'strike', sup: 'sup', sub: 'sub' };

    function wrap(tag, value, arg) {
        if (bangumi && tag === 'strike') tag = 's';
        return '[' + tag + (arg ? '=' + arg : '') + ']' + value + '[/' + tag + ']';
    }

    function argument(value) {
        return value && !/[\[\]\r\n]/.test(value) ? value : '';
    }

    function color(value) {
        if (!value || /^(transparent|inherit|initial|currentcolor|unset)$/i.test(value)) return '';
        const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(value);
        if (rgb) {
            if (rgb[4] != null && !Number(rgb[4])) return '';
            return '#' + rgb.slice(1, 4).map(n => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('');
        }
        return /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(value) ? value : '';
    }

    function fontSize(value) {
        if (!value) return '';
        const index = ['xx-small', 'x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'xxx-large'].indexOf(value);
        if (index >= 0) return String(Math.max(1, index));
        const match = /^([\d.]+)(pt|px)$/i.exec(value);
        if (!match) return '';
        const px = Number(match[1]) * (match[2] === 'pt' ? 4 / 3 : 1);
        return String(1 + [11.5, 14.5, 17, 21, 28, 40].filter(limit => px >= limit).length);
    }

    function formatted(el, value) {
        const tag = el.localName;
        if (Object.hasOwn(inline, tag) && !el.hasAttributes()) return wrap(inline[tag], value);
        const css = el.style;
        const attr = name => el.getAttribute(name) || '';
        const original = attr('data-bb-arg');
        const face = argument(css.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '') || attr('face'));
        let size = fontSize(css.fontSize) || (/^\d+$/.test(attr('size')) ? attr('size') : '');
        if (bangumi && size) {
            const px = /^([\d.]+)px$/i.exec(css.fontSize);
            size = px ? Math.max(1, Math.min(49, Math.round(+px[1]))) : bangumiFontSize(size);
        }
        const ink = attr('data-bb-tag') === 'color' && !css.color && attr('color') === original ?
            argument(original) : color(css.color || attr('color'));
        let background = color(css.backgroundColor || attr('bgcolor'));
        // CSSOM 会把 #abc 规范化为 rgb(170, 187, 204)，保留原本的写法。
        if (attr('data-bb-tag') === 'backcolor' && argument(original)) {
            const probe = el.ownerDocument.createElement('span');
            probe.style.color = original;
            if (probe.style.color && probe.style.color === css.backgroundColor) background = original;
        }
        const align = (tag === 'center' ? 'center' : css.textAlign || attr('align')).toLowerCase();
        const decoration = css.textDecorationLine || css.textDecoration || '';
        const formats = new Set();
        if (Object.hasOwn(inline, tag)) formats.add(inline[tag]);
        if (css.fontWeight === 'bold' || Number(css.fontWeight) >= 600) formats.add('b');
        if (/^(italic|oblique)/.test(css.fontStyle)) formats.add('i');
        if (/\bunderline\b/.test(decoration)) formats.add('u');
        if (/\bline-through\b/.test(decoration)) formats.add('strike');
        if (css.verticalAlign === 'super') formats.add('sup');
        if (css.verticalAlign === 'sub') formats.add('sub');
        for (const format of formats) value = wrap(format, value);
        if (size) value = wrap('size', value, size);
        if (ink) value = wrap('color', value, ink);
        if (face) value = wrap('font', value, face);
        if (background) value = wrap('backcolor', value, background);
        if (/^(left|center|right|justify)$/.test(align)) value = wrap('align', value, align);
        return value;
    }

    function image(el) {
        const smile = el.getAttribute('smile');
        if (smile && /^\d+$/.test(smile)) return '[s:' + smile + ']';
        const attachment = /^(attachment|upload)_(\d+)$/i.exec(el.getAttribute('type'));
        if (attachment) return '[' + attachment[1].toLowerCase() + '=' + attachment[2] + ']';
        const src = el.getAttribute('src');
        // 仅还原本站预览生成的表情，换图或粘贴的伪造标记按普通图片处理。
        const code = el.dataset.bgmCode;
        if (bangumi && code && src && src === bangumiSmileUrl(code)) return code;
        if (!src || !isSafeBBUrl(src)) return el.getAttribute('alt') || '';
        const size = el.getAttribute('data-bb-arg');
        return wrap('img', src, size && /^\d+(?:[x,]\d+)?$/i.test(size) ? size : '');
    }

    function link(el, value) {
        const href = el.getAttribute('href');
        if (!href || !isSafeBBUrl(href, true)) return value;
        const mail = /^mailto:/i.test(href) && el.dataset.bbTag !== 'url';
        const target = mail && !/^mailto:/i.test(el.dataset.bbArg || '') ? href.slice(7) : href;
        const tag = mail ? 'email' : 'url';
        if ((!value && !el.dataset.bbArg) || (el.dataset.bbPlain && value === target)) return wrap(tag, target);
        // 查询参数中的数组下标不能提前结束 [url=...]。
        return wrap(tag, value, target.replace(/\[/g, '%5B').replace(/\]/g, '%5D'));
    }

    function fieldset(el) {
        const legend = Array.from(el.children).find(child => child.localName === 'legend');
        const info = legend && /^(quote|code|sell|hide|collapse|spoiler)(?::|=(.*))?$/i.exec(legend.textContent.trim());
        if (!info) return children(el);
        const tag = info[1].toLowerCase();
        return wrap(tag, children(el, tag === 'code', legend), argument(info[2]));
    }

    function width(el) {
        const value = el.style.width || el.getAttribute('width') || '';
        return /^\d+(%|px)?$/.test(value) ? value.replace(/px$/, '') : '';
    }

    function serialize(el) {
        // 粘贴的公式或矢量图可能包含 MathML/SVG 节点，保留其中的文字。
        if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml') return children(el);
        const tag = el.localName, original = el.dataset.bbTag;
        if (tag === 'img') return image(el);
        if (tag === 'hr') return '[hr]';
        if (tag === 'fieldset') return fieldset(el);
        if (tag === 'pre' || tag === 'code') {
            const code = tag === 'pre' ? el.querySelector('code') : el;
            const kind = original === 'pre' ? 'pre' : 'code';
            const language = code && Array.from(code.classList).find(name => name.startsWith('language-'));
            const arg = argument(el.dataset.bbArg || (language && language.slice(9)));
            return wrap(kind, children(el, true), arg);
        }
        if (tag === 'audio' || tag === 'video') {
            const src = el.getAttribute('src') || el.querySelector('source[src]')?.getAttribute('src');
            if (src && isSafeBBUrl(src)) return wrap(tag, src);
        }
        let value = children(el);
        if (bangumi && tag === 'span' && original === 'mask') return wrap('mask', value);
        if (tag === 'a') return link(el, el.hasAttribute('style') ? formatted(el, value) : value);
        if (tag === 'table') return wrap('table', value, width(el));
        if (tag === 'tr') return wrap('tr', value);
        if (tag === 'td' || tag === 'th') {
            const w = width(el), c = el.colSpan || 1, r = el.rowSpan || 1;
            const arg = c > 1 || r > 1 || w || el.dataset.bbArg ? [c, r, ...(w ? [w] : [])].join(',') : '';
            return wrap(original === 'th' ? 'th' : 'td', formatted(el, value), arg);
        }
        if (tag === 'ol' || tag === 'ul') {
            const type = el.getAttribute('type');
            return wrap('list', value, tag === 'ol' ? (/^[1aAiI]$/.test(type) ? type : '1') : '');
        }
        if (tag === 'li') {
            value = formatted(el, value);
            return original === 'li' ? wrap('li', value) : '[*]' + value;
        }
        if (tag === 'blockquote') value = wrap(original === 'blockquote' ? 'blockquote' : 'quote', value);
        if (/^h[1-6]$/.test(tag)) {
            const level = 7 - Number(tag[1]);
            value = original === tag ? wrap(tag, value) : wrap('size', wrap('b', value), bangumi ? bangumiFontSize(level) : level);
        }
        return el.hasAttribute('style') || el.hasAttribute('align') || tag === 'font' || tag === 'center' ||
            Object.hasOwn(inline, tag) ? formatted(el, value) : value;
    }

    // 原稿中的换行由 br 表示，已标记的 BBCode 块之间不凭空插入空行。
    // 对浏览器新建的段落和粘贴的块级结构按实际行边界补换行。
    function children(parent, literal = false, skip = null) {
        const parts = [];
        let previousBlock = false, previousBreak = false;
        for (let node = parent.firstChild; node; node = node.nextSibling) {
            if (node === skip) continue;
            let block = false, value;
            if (node.nodeType === 3) {
                value = node.data.replace(/\r\n?/g, '\n');
                if (!literal) value = value.replace(/\u00a0/g, ' ');
            } else if (node.nodeType === 1 && !omitted.has(node.localName)) {
                const tag = node.localName;
                if (tag === 'br') {
                    // Chrome 在空段落和末尾的软换行后放入一个额外的光标占位。
                    const placeholder = !node.dataset.bbTag && !node.nextSibling &&
                        ((editing && node.previousSibling?.localName === 'br') ||
                        (!node.previousSibling && !literal && (editing || parent.localName === 'div' || parent.localName === 'p')));
                    if (placeholder || node.hasAttribute('data-spp-tail')) continue;
                    value = '\n';
                } else {
                    block = blocks.has(tag) && !node.dataset.bbTag && !(parent.localName === 'li' && (tag === 'ol' || tag === 'ul'));
                    value = literal ? children(node, true) : serialize(node);
                }
            } else continue;
            if (!value && !block) continue;
            if (parts.length && (block || previousBlock) && !previousBreak && !value.startsWith('\n')) parts.push('\n');
            parts.push(value);
            previousBlock = block;
            previousBreak = value.endsWith('\n');
        }
        return parts.join('');
    }
    return children(root);
}

// src/markdown.js
// 兼容旧版插入的 ![](…/akarin (1).gif) 等带空格的表情地址。
// 标准图片、行内代码和围栏仍交给正常的 Markdown 解析流程。
const stickerLexer = new stickerMarkdown.Marked({ gfm: true, breaks: true }, {
    extensions: [{
        name: 'legacySticker', level: 'inline',
        start(source) { return source.indexOf('![]('); },
        tokenizer(source) {
            const m = /^!\[\]\((https?:\/\/[^\s()\[\]<>"]+ [^\r\n<>\[\]"]*?\.(?:png|jpe?g|webp|gif|bmp)(?:[?#][^\s()]+)?)\)/i.exec(source);
            if (m) return { type: 'image', raw: m[0], href: m[1], text: '' };
        }
    }]
});

// 只读取 Marked 的语法树，直接生成论坛标签，不把 Markdown 渲染的 HTML 写入页面。
function markdownToBBCode(markdown) {
    const source = String(markdown ?? '').replace(/\r\n?/g, '\n');
    const bangumi = typeof isBangumiSite === 'function' && isBangumiSite();
    // 混排时保护原有的论坛代码、媒体和链接，防止把地址再次识别为自动链接。
    let prefix = '\ue000';
    while (source.includes(prefix)) prefix += '\ue000';
    const original = [];
    const masked = source.replace(/\[(code|pre|img|url|email|audio|video|attach|flash|media)(?:=[^\]\n]*)?\](?!\()[\s\S]*?\[\/\1\]|\[\*\](?!\()/gi,
        value => prefix + (original.push(value) - 1) + '\ue001');
    const restore = value => value.replace(new RegExp(prefix + '(\\d+)\ue001', 'g'), (_, index) => original[index]);
    const tokens = stickerLexer.lexer(masked);

    function code(text) {
        // BBCode 没有统一的闭合标签转义规则。禁止在代码中悄悄截断，提示用户检查原稿。
        if (/\[\/code\]/i.test(restore(text))) throw new Error(tr('convert.codeEnd'));
        return '[code]' + text + '[/code]';
    }

    function link(token) {
        const isImage = token.type === 'image';
        // GFM 自动链接可能一路读到 [/quote] 之后，不能把论坛的闭合标签编码进 URL。
        if (token.raw === token.text && (/\[\/?[a-z][\w]*(?:=[^\]]*)?\]/i.test(token.raw) || token.raw.includes(prefix))) {
            return token.raw;
        }
        const label = token.tokens ? inline(token.tokens) : token.text;
        let url = token.href.trim().replace(/&amp;/gi, '&').replace(/ /g, '%20');
        if (!url) return label || token.raw;
        if (!/^(?:[a-z][a-z\d+.-]*:|\.\.?\/|[/?#])/i.test(url)) url = './' + url;
        if (!isSafeBBUrl(url, !isImage)) return label || (isImage ? tr('toolbar.image') : tr('menu.link'));
        // 方括号不能原样出现在 BBCode 参数里，保留查询串和锚点。
        const target = url.replace(/\[/g, '%5B').replace(/\]/g, '%5D');
        if (isImage) return '[img]' + target + '[/img]';
        if (/^mailto:/i.test(target)) {
            const address = target.slice(7);
            return label === address ? '[email]' + address + '[/email]' : '[email=' + address + ']' + label + '[/email]';
        }
        return '[url=' + target + ']' + (label || target) + '[/url]';
    }

    function inline(items) {
        // 行内 HTML 与 Markdown 混排时先隔离普通文本，再交给同一套 DOM 转换器。
        // 标签中不直接插入动态 Markdown 字符串，图片和链接仍走协议校验。
        if (items.some(token => token.type === 'html')) {
            const html = items.map(token => token.type === 'html' ? token.raw :
                inline([token]).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join('');
            return html2bb(html);
        }
        return items.map(token => {
            switch (token.type) {
                case 'strong': return '[b]' + inline(token.tokens) + '[/b]';
                case 'em': return '[i]' + inline(token.tokens) + '[/i]';
                case 'del': return bangumi ? '[s]' + inline(token.tokens) + '[/s]' : '[strike]' + inline(token.tokens) + '[/strike]';
                case 'codespan': return code(token.text);
                case 'image':
                case 'link': return link(token);
                case 'br': return '\n';
                default: return token.text ?? token.raw;
            }
        }).join('');
    }

    function block(token) {
        switch (token.type) {
            case 'heading': {
                const level = 7 - token.depth;
                return '[size=' + (bangumi ? bangumiFontSize(level) : level) + '][b]' + inline(token.tokens) + '[/b][/size]';
            }
            case 'hr': return '[hr]';
            case 'space': return token.raw;
            case 'code': return code(token.text);
            case 'blockquote': return '[quote]' + blocks(token.tokens) + '[/quote]';
            case 'list': {
                const items = token.items.map(item => '[*]' + blocks(item.tokens)).join('');
                return (token.ordered ? '[list=1]' : '[list]') + items + '[/list]';
            }
            case 'checkbox': return token.checked ? '☑ ' : '☐ ';
            case 'table': {
                const row = (cells, heading) => '[tr]' + cells.map(cell => {
                    const text = inline(cell.tokens);
                    return '[td]' + (heading ? '[b]' + text + '[/b]' : text) + '[/td]';
                }).join('') + '[/tr]';
                return '[table]' + row(token.header, true) + token.rows.map(cells => row(cells, false)).join('') + '[/table]';
            }
            case 'text':
            case 'paragraph': return token.tokens ? inline(token.tokens) : token.text;
            case 'html': return html2bb(token.text.replace(/\n+$/, ''));
            case 'def': return '';
            default: return token.raw;
        }
    }

    function blocks(items) {
        return items.map(token => {
            const value = block(token);
            if (token.type === 'space' || token.type === 'def') return value;
            const tail = token.raw.match(/\n+$/)?.[0] || '';
            return value + tail;
        }).join('');
    }
    return restore(blocks(tokens));
}

// src/rich-toolbar.js
// 浏览器的原生撤销栈由同一文档共享。工具栏只撤销当前编辑器连续产生的改动，
// 其他输入框开始编辑后，不再从本工具栏操作它们的历史。
let richHistory;

function bindRichToolbar($container, state) {
    const editor = state.editor;
    const doc = editor.ownerDocument;
    const bar = $container.find('.StickerPPHtmlediterF')[0];
    if (!richHistory) {
        richHistory = {};
        doc.addEventListener('input', event => {
            // syncVisual 也会在隐藏的源文本框派发 input，它没有产生另一条撤销记录。
            if (event.target.id === 'stickerpp-ui' || (!event.isTrusted && event.target === richHistory.source)) return;
            if (event.target !== richHistory.owner) richHistory.owner = null;
            else if (event.inputType === 'historyUndo') richHistory.redo++;
            else if (event.inputType === 'historyRedo') richHistory.redo--;
            else richHistory.redo = 0;
        }, true);
    }
    function startEdit() {
        if (richHistory.owner !== editor) {
            richHistory = { owner: editor, source: state.textArea, initial: editor.innerHTML, redo: 0 };
        }
    }
    state.toggle?.addEventListener('change', () => {
        if (richHistory.owner === editor) richHistory.owner = null;
    });
    // 回车、输入法上屏及键盘撤销交给浏览器，避免再插入一次换行。
    editor.addEventListener('beforeinput', event => {
        if (state.visual && !/^history/.test(event.inputType)) startEdit();
    });

    function remember() {
        const selection = doc.getSelection();
        const range = selection?.rangeCount && selection.getRangeAt(0);
        if (state.visual && range && editor.contains(range.commonAncestorContainer)) {
            state.savedRange = range.cloneRange();
        }
    }
    function restore() {
        const selection = doc.getSelection();
        if (!selection) return null;
        let range = state.savedRange;
        if (!range || !editor.contains(range.commonAncestorContainer)) {
            range = doc.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
        }
        editor.focus({ preventScroll: true });
        if (doc.activeElement !== editor) return null;
        selection.removeAllRanges();
        selection.addRange(range);
        return range;
    }
    editor.addEventListener('blur', remember);
    bar.addEventListener('mousedown', event => {
        if (!state.visual) return;
        remember();
        if (event.target.closest('button')) event.preventDefault();
    });

    function command(name, value) {
        if (name === 'undo' || name === 'redo') {
            if (richHistory.owner !== editor) return false;
            if (name === 'undo' ? editor.innerHTML === richHistory.initial : !richHistory.redo) return false;
        } else startEdit();
        return doc.execCommand?.(name, false, value);
    }

    function insert(node, block = false) {
        const range = restore();
        if (!range) return;
        // Chromium 会把可编辑块的首尾合并到相邻段落，插入完成后再开放编辑。
        if (block) node.setAttribute('contenteditable', 'false');
        node.setAttribute('data-spp-inserting', '');
        const native = command('insertHTML', node.outerHTML);
        let inserted = editor.querySelector('[data-spp-inserting]');
        if (!inserted && !native) {
            range.deleteContents();
            range.insertNode(node);
            inserted = node;
        }
        if (!inserted) return;
        inserted.removeAttribute('data-spp-inserting');
        inserted.removeAttribute('contenteditable');
        if (block && !inserted.nextSibling) {
            const tail = doc.createElement('br');
            tail.setAttribute('data-spp-tail', '');
            inserted.after(tail);
        }
        const caret = doc.createRange();
        caret.setStartAfter(inserted);
        caret.collapse(true);
        state.savedRange = caret;
        restore();
        if (!native) editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function insertBlock(tag, text) {
        const code = tag === 'code';
        const block = doc.createElement(code ? 'pre' : 'fieldset');
        block.dataset.bbTag = tag;
        const labels = { quote: 'editor.quoteText', code: 'editor.codeText', hide: 'editor.hideText', sell: 'editor.sellText' };
        const content = text || tr(labels[tag]);
        if (code) {
            block.appendChild(doc.createElement('code')).textContent = content;
        } else {
            const arg = tag === 'sell' ? '10' : tag === 'hide' ? '300' : '';
            if (arg) block.dataset.bbArg = arg;
            block.appendChild(doc.createElement('legend')).textContent = tag + (arg ? '=' + arg : ':');
            content.split(/\r\n?|\n/).forEach((line, i) => {
                if (i) block.appendChild(doc.createElement('br'));
                block.append(line);
            });
        }
        insert(block, true);
    }

    function selectedText(range) {
        if (range.collapsed) return '';
        // 直接读取文本节点保留连续空格。跨段落时使用浏览器的可见行边界。
        if (range.commonAncestorContainer.nodeType === 3) return range.toString();
        const fragment = range.cloneContents();
        if (fragment.querySelector('p, div, li, pre, blockquote, fieldset')) return doc.getSelection().toString();
        for (const br of fragment.querySelectorAll('br')) br.replaceWith('\n');
        return fragment.textContent;
    }

    function insertResource(kind, text) {
        // 对话框获得焦点会触发富文本失焦。先写回论坛可能直接修改过的 DOM，再记录草稿。
        syncVisual(state);
        if (!state.visual) return;
        const link = kind === 'link';
        const useSelection = link && text.length > 0;
        const [title, urlLabel] = {
            link: ['editor.link', 'editor.linkUrl'], image: ['editor.image', 'editor.imageUrl'],
            audio: ['editor.audio', 'editor.audioUrl'], video: ['editor.video', 'editor.videoUrl']
        }[kind];
        const view = sppUi.panel({ title, kind: 'resource', symbol: link ? 'link' : 'image' });
        const address = view.field(useSelection ? 'editor.selectedUrl' : urlLabel, {
            type: 'url', placeholder: 'https://'
        });
        const caption = link && !useSelection && view.field('editor.linkText');
        const draft = state.textArea.value;
        view.cancel();
        view.accept('ui.insert', () => {
            const url = address.value.trim() || (useSelection && text.trim());
            if (!url || !isSafeBBUrl(url, link) || /[\[\]]/.test(url)) {
                view.error('editor.invalidUrl', address);
                return;
            }
            if (!canEdit(state) || !state.visual || state.textArea.value !== draft || editor.innerHTML !== state.lastHtml) {
                view.error('ui.changed');
                return;
            }
            view.close();
            if (link) {
                const a = doc.createElement('a');
                a.setAttribute('href', url);
                a.textContent = useSelection ? text : caption.value || url;
                insert(a);
            } else insertMedia(kind, url);
            remember();
            syncVisual(state);
        });
        view.open(address);
    }

    function insertMedia(kind, url) {
        const node = doc.createElement(kind === 'image' ? 'img' : kind);
        if (kind === 'audio' || kind === 'video') {
            if (kind === 'audio') {
                const song = /^https?:\/\/music\.163\.com\/(?:#\/)?song\?id=(\d+)/i.exec(url);
                const xiami = /^https?:\/\/www\.xiami\.com\/song\/(\w+)/i.exec(url);
                if (song) url = 'https://music.miaola.work/163/' + song[1] + '.mp3';
                else if (xiami) url = 'https://music.miaola.work/xiami/' + xiami[1] + '.mp3';
            } else {
                const youtube = /^https?:\/\/(?:(?:www\.)?youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/i.exec(url);
                if (youtube) url = 'https://video.miaola.work/youtube/' + youtube[1];
            }
            node.controls = true;
            node.preload = 'none';
            node.textContent = tr(kind === 'audio' ? 'editor.audioFallback' : 'editor.videoFallback');
        }
        node.setAttribute('src', url);
        insert(node);
    }

    function apply(control) {
        if (!state.visual) return;
        remember();
        const range = restore();
        if (!range) return;
        const [action, value] = control.dataset.edit.split(':');
        if (/^(quote|code|sell|hide)$/.test(action)) {
            insertBlock(action, selectedText(range));
        } else if (/^(link|image|audio|video)$/.test(action)) {
            insertResource(action, action === 'link' ? selectedText(range) : '');
            return;
        } else if (action === 'hr') {
            const rule = doc.createElement('hr');
            rule.dataset.bbTag = 'hr';
            insert(rule);
        } else {
            command(action, control.type === 'color' ? control.value : value);
        }
        remember();
        syncVisual(state);
    }
    bar.addEventListener('click', event => {
        const button = event.target.closest('button[data-edit]');
        if (!button) return;
        event.preventDefault();
        apply(button);
    });
    bar.addEventListener('change', event => {
        if (event.target.matches('input[type="color"][data-edit]')) apply(event.target);
    });
}

// src/editor.js
// 论坛的原始 textarea 始终是提交字段。Markdown 原稿只存在于没有 name 的辅助编辑区。
const editors = [];
let activeEditor;

function insertTextCode(target, code, markdown) {
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    const selection = target.value.slice(start, end);
    let offset = code.length;
    // 选中内容时插入成对模板应包住原文，不能用一对空标签替换选区。
    const pair = /^(\[([a-z]+)(?:=[^\]]*)?\])(\[\/\2\])$/i.exec(code);
    const delimiters = ['**', '****', '~~~~', '<u></u>', '``'];
    if (selection && pair) {
        code = pair[1] + selection + pair[3];
        offset = pair[1].endsWith('=]') ? pair[1].length - 1 : code.length;
    } else if (selection && markdown && (code === '[]()' || code === '![]()')) {
        code = code.replace('[]', () => '[' + selection + ']');
        offset = code.length - 1;
    } else if (selection && markdown && (code === '> ' || code === '# ' || code === '---')) {
        code = code === '---' ? selection + '\n\n---\n' : selection.split('\n').map(line => code + line).join('\n');
        offset = code.length;
    } else if (selection && markdown && delimiters.includes(code)) {
        offset = Math.floor(code.length / 2);
        code = code.slice(0, offset) + selection + code.slice(offset);
        offset = code.length;
    } else if (markdown) {
        if (code === '[]()' || code === '![]()') offset--;
        else if (delimiters.includes(code)) offset = Math.floor(code.length / 2);
    } else if (!code.includes('[img]') && code.includes(']')) offset = code.indexOf(']') + 1;
    const next = target.value.slice(0, start) + code + target.value.slice(end);
    if (target.localName === 'input') {
        if (/[\r\n]/.test(next)) { sppUi.notice('editor.singleLine'); return; }
        if (target.maxLength >= 0 && next.length > target.maxLength) { sppUi.notice('editor.replyLimit'); return; }
    }
    target.value = next;
    target.setSelectionRange?.(start + offset, start + offset);
    target.dispatchEvent(new Event('input', { bubbles: true }));
}

function showPreview(state, visible) {
    state.previewToggle.checked = visible;
    state.preview.hidden = !visible;
    if (visible) renderPreview(state);
}

function reflectMode(state) {
    const plain = state.container.querySelector('.spp-plain');
    plain.setAttribute('aria-pressed', String(!state.visual && !state.markdown));
}

function syncPreviewSource(state) {
    const value = state.singleLine && fastPostIsHint(state.textArea) ? '' : state.textArea.value;
    if (state.output.textContent !== value) state.output.textContent = value;
    if (state.copySource.disabled !== !value) state.copySource.disabled = !value;
    return value;
}

async function copyPreviewSource(state) {
    if (!canEdit(state)) return;
    syncVisual(state);
    if (!syncMarkdown(state)) return;
    const value = syncPreviewSource(state);
    if (!value) return;
    try {
        await navigator.clipboard.writeText(value);
        sppUi.success('library.copied');
    } catch {
        // 剪贴板权限对话框可能一直开着，不能误选用户随后写的新草稿。
        if (!state.mounted || state.preview.hidden || state.output.textContent !== value) return;
        document.getSelection()?.selectAllChildren(state.output);
        sppUi.notice('convert.manualCopy');
    }
}

function renderPreview(state) {
    clearTimeout(state.previewTimer);
    if (state.preview.hidden) return;
    const value = syncPreviewSource(state);
    const previous = state.previewValue;
    if (previous === value) return;
    // 文末续写普通文字时保留已有图片、链接和媒体节点。可能改变标签或换行时仍完整解析。
    if (previous && value.startsWith(previous)) {
        const suffix = value.slice(previous.length);
        if (!/[\[\]\r\n\0]/.test(suffix) && !(isBangumiSite() && suffix.includes(')'))) {
            const tail = state.rendered.lastChild;
            if (tail?.nodeType === 3) tail.appendData(suffix);
            else state.rendered.append(suffix);
            state.previewValue = value;
            return;
        }
    }
    state.rendered.innerHTML = bb2html(value, state.textArea);
    if (isBangumiSite()) {
        for (const mask of state.rendered.querySelectorAll('[data-bb-tag="mask"]')) mask.tabIndex = 0;
    }
    // 论坛附件和表情的实际地址可能变化，不能单凭原文复用上次的预览。
    state.previewValue = /\[(?:upload=|attachment=|s:)\d+\]/i.test(value) ? null : value;
    for (const link of state.rendered.querySelectorAll('a')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    }
}

function queuePreview(state) {
    if (state.preview.hidden) return;
    syncPreviewSource(state);
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => renderPreview(state), 120);
}

function writeOutput(state, value) {
    state.written = value;
    if (state.textArea.value !== value) {
        state.textArea.value = value;
        // 原始文本框的 input 监听器会同步源码并安排预览。
        state.textArea.dispatchEvent(new Event('input', { bubbles: true }));
        return;
    }
    queuePreview(state);
}

// 引用、附件、站点草稿恢复及 AJAX 发帖后的清空都可能直接改写原字段。
// 发现外部修改时交还原字段，保留一份仅供复制的旧稿，不用旧编辑器内容覆盖它。
function keepForumChange(state) {
    if (state.pendingReply) return false;
    if ((!state.visual && !state.markdown) || state.written === state.textArea.value) return false;
    const draft = state.markdown ? state.source.value : html2bb(state.editor);
    state.previous.querySelector('pre').textContent = draft;
    state.previous.open = false;
    state.previous.hidden = !draft;
    state.markdown = state.visual = state.failed = false;
    state.mdToggle.checked = state.toggle.checked = false;
    reflectMode(state);
    state.mdBox.hidden = state.warning.hidden = true;
    state.source?.setCustomValidity('');
    state.converted = state.savedRange = null;
    $(state.panel).hide();
    $(state.textArea).show();
    updateForumButtons();
    queuePreview(state);
    return true;
}

function syncVisual(state) {
    if (state.pendingReply || !state.visual || keepForumChange(state)) return;
    const html = state.editor.innerHTML;
    if (state.lastHtml === html) return;
    // 从预览直接返回，或撤销到打开时的内容时，保留原稿中的空格、大小写及论坛专有标签。
    const text = html === state.initialHtml ? state.initialSource : html2bb(state.editor);
    state.lastHtml = html;
    writeOutput(state, text);
}

function syncMarkdown(state) {
    if (state.pendingReply || !state.markdown || keepForumChange(state)) return true;
    const draft = state.source.value;
    if (state.converted?.source === draft && !state.failed && state.textArea.value === state.converted.output) return true;
    // 原生回复框生成的 BBCode 引用保留原样，避免把楼层中的星号等再次解析为 Markdown。
    const prefix = state.converted?.prefix && draft.startsWith(state.converted.prefix) ? state.converted.prefix : '';
    const content = draft.slice(prefix.length);
    let output;
    try {
        output = markdownToBBCode(content);
        if (content.trim() && !output.trim()) throw new Error(tr('convert.failed'));
        output = prefix + output;
    } catch (error) {
        const key = error.message === tr('convert.codeEnd') ? 'convert.codeEnd' : 'convert.failed';
        if (!state.failed || state.warning.dataset.sppText !== key) {
            const report = sppDiagnostics.record(key, 'editor', { exception: error });
            if (!state.copyError) {
                state.copyError = sppDiagnostics.copyButton(report, { inline: true });
                state.warning.after(state.copyError);
            } else sppDiagnostics.bind(state.copyError, report);
        }
        state.failed = true;
        state.warning.dataset.sppText = key;
        state.warning.textContent = tr(state.warning.dataset.sppText);
        state.warning.hidden = false;
        state.source.setCustomValidity(state.warning.textContent);
        writeOutput(state, '');
        return false;
    }
    state.failed = false;
    state.warning.hidden = true;
    state.source.setCustomValidity('');
    state.converted = { source: draft, output, prefix };
    writeOutput(state, output);
    return true;
}

// 在站点提交处理函数序列化表单前再同步一次，覆盖输入法和直接修改 DOM 的情形。
function syncSubmittedEditors(event) {
    for (const state of editors) {
        if (state.textArea.form !== event.target || !canEdit(state)) continue;
        syncVisual(state);
        if (!syncMarkdown(state)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            state.source.focus();
            return;
        }
    }
}

function setVisual(state, enabled) {
    if (state.singleLine && enabled) { state.toggle.checked = false; return false; }
    state.savedRange = null;
    if (enabled) {
        if (state.markdown && !setMarkdown(state, false)) {
            state.toggle.checked = false;
            return false;
        }
        state.initialSource = state.textArea.value;
        state.written = state.initialSource;
        state.editor.innerHTML = bb2html(state.initialSource, state.textArea);
        state.lastHtml = state.initialHtml = state.editor.innerHTML;
    } else {
        syncVisual(state);
    }
    state.visual = enabled;
    state.toggle.checked = enabled;
    reflectMode(state);
    $(state.panel).toggle(enabled);
    $(state.textArea).toggle(!enabled && !state.markdown);
    updateForumButtons();
    queuePreview(state);
    return true;
}

function setMarkdown(state, enabled, restore = false) {
    if (state.singleLine && enabled) { state.mdToggle.checked = false; return false; }
    if (enabled) {
        if (state.visual) setVisual(state, false);
        if (!state.source) {
            const source = document.createElement('textarea');
            source.className = 'stickerpp-md-source';
            source.rows = Math.max(state.textArea.rows, 8);
            source.setAttribute('aria-label', 'Markdown');
            state.source = source;
            state.mdBox.appendChild(source);
            source.addEventListener('focus', () => { activeEditor = state; });
            source.addEventListener('input', event => {
                // 外层论坛的 input 监听器只应收到已转换的原始提交字段。
                event.stopPropagation();
                syncMarkdown(state);
            });
        }
        state.source.value = state.converted?.output === state.textArea.value ? state.converted.source : state.textArea.value;
        state.written = state.textArea.value;
    } else if (!restore && !syncMarkdown(state)) {
        state.mdToggle.checked = true;
        return false;
    }
    state.markdown = enabled;
    state.mdToggle.checked = enabled;
    reflectMode(state);
    state.mdBox.hidden = !enabled;
    $(state.textArea).toggle(!enabled);
    if (enabled) {
        syncMarkdown(state);
        showPreview(state, true);
        state.source.focus({ preventScroll: true });
    } else {
        if (restore) {
            state.source.setCustomValidity('');
            state.warning.hidden = true;
            state.failed = false;
            state.converted = null;
            writeOutput(state, state.source.value);
            showPreview(state, false);
        }
        state.textArea.focus({ preventScroll: true });
    }
    return true;
}

function bindComposer($container, state) {
    state.mdToggle = $container.find('.stickerpp-md-mode')[0];
    state.previewToggle = $container.find('.stickerpp-preview-toggle')[0];
    const area = state.textArea;
    const tools = document.createElement('div');
    state.tools = tools;
    tools.className = 'stickerpp-output';
    tools.innerHTML = '<details class="stickerpp-previous" hidden><summary data-spp-text="convert.external"></summary><pre style="white-space:pre-wrap"></pre></details>' +
        '<div class="stickerpp-md-box" hidden>' +
        '<div class="stickerpp-md-help"><span data-spp-text="convert.hint"></span> ' +
        '<button type="button" class="stickerpp-md-restore" data-spp-text="convert.restore"></button></div>' +
        '<div class="stickerpp-warning" role="alert" hidden></div></div>' +
        '<section class="stickerpp-preview" hidden><strong data-spp-text="convert.preview"></strong>' +
        '<div class="stickerpp-rendered"></div><div class="spp-source-head"><strong data-spp-text="convert.output"></strong></div>' +
        '<pre class="stickerpp-bb-source"></pre></section>';
    area.after(tools);
    translateControls(tools);
    state.mdBox = tools.querySelector('.stickerpp-md-box');
    state.warning = tools.querySelector('.stickerpp-warning');
    state.preview = tools.querySelector('.stickerpp-preview');
    state.rendered = tools.querySelector('.stickerpp-rendered');
    state.output = state.preview.querySelector('.stickerpp-bb-source');
    state.copySource = sppUi.button('convert.copy', () => copyPreviewSource(state), 'spp-copy-source', 'copy');
    state.preview.querySelector('.spp-source-head').append(state.copySource);
    state.previous = tools.querySelector('.stickerpp-previous');
    state.mdToggle.addEventListener('change', () => {
        const leaveVisual = state.visual && state.mdToggle.checked;
        if (setMarkdown(state, state.mdToggle.checked) && leaveVisual) saveConfig({ realedit: false });
    });
    tools.querySelector('.stickerpp-md-restore').addEventListener('click', () => setMarkdown(state, false, true));
    state.previewToggle.addEventListener('change', () => {
        syncVisual(state);
        syncMarkdown(state);
        showPreview(state, state.previewToggle.checked);
    });
    function activate() { if (state.mounted) activeEditor = state; }
    area.addEventListener('focus', activate);
    // 仍由原论坛字段执行 required / 长度 / 自定义校验。浏览器不能聚焦被隐藏的原字段。
    let dismissValidation;
    area.addEventListener('invalid', event => {
        if (event.defaultPrevented || (!state.visual && !state.markdown) || !isVisibleEditor(state)) return;
        event.preventDefault();
        focusComposer(state);
        if (!state.failed) {
            dismissValidation?.();
            dismissValidation = sppUi.failure(area.validity.valueMissing ? 'editor.required' : 'editor.invalidContent', { source: 'editor' });
        }
    });
    state.container.addEventListener('focusin', activate);
    state.container.addEventListener('pointerdown', activate);
    state.container.addEventListener('click', activate, true);
    area.addEventListener('input', () => {
        if (dismissValidation && area.validity.valid) {
            dismissValidation();
            dismissValidation = null;
        }
        if (state.mounted && !keepForumChange(state)) queuePreview(state);
    });
    area.addEventListener('change', () => { if (state.mounted) keepForumChange(state); });
    state.editor.addEventListener('input', () => syncVisual(state));
    bindRichToolbar($container, state);
}

function resetEditors(event) {
    queueMicrotask(() => {
        if (event.defaultPrevented) return;
        for (const state of editors) {
            if (state.textArea.form !== event.target || state.frame) continue;
            state.converted = null;
            if (state.markdown) {
                state.source.value = state.textArea.value;
                setMarkdown(state, false, true);
            }
            if (state.visual) setVisual(state, true);
            showPreview(state, false);
        }
    });
}

function insertInEditor(state, root, code, url) {
    const doc = root.ownerDocument;
    const smile = code && isBangumiSite() && bangumiSmileUrl(code);
    const node = code && !smile ? doc.createTextNode(code) : doc.createElement('img');
    if (smile) {
        node.src = smile;
        node.dataset.bgmCode = node.alt = code;
    } else if (!code) {
        node.src = url;
        node.alt = '';
        node.style.maxWidth = '400px';
    }
    const selection = doc.getSelection();
    let range = selection && selection.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !root.contains(range.commonAncestorContainer)) range = state.savedRange;
    if (range && root.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(node);
    } else {
        root.appendChild(node);
    }
    const caret = doc.createRange();
    caret.setStartAfter(node);
    caret.collapse(true);
    if (state.visual) state.savedRange = caret.cloneRange();
    // 图片上传期间用户可能已在另一个编辑框输入，不能抢走它的选区。
    if (selection && (!activeEditor || activeEditor === state)) {
        selection.removeAllRanges();
        selection.addRange(caret);
    }
    root.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
}

function insertSticker(state, url, code, bbcode, menuKey) {
    if (!canEdit(state)) return;
    const frameDoc = state.frame && state.frame.contentDocument;
    if (frameDoc && frameDoc.body) {
        insertInEditor(state, frameDoc.body, code, url);
    } else if (state.visual) {
        insertInEditor(state, state.editor, code, url);
        syncVisual(state);
    } else {
        const markdown = state.markdown || customize.markdown;
        const markdownUrl = url?.replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
        const image = markdown ? '![](' + markdownUrl + ')' : bbcode || '[img]' + url + '[/img]';
        const mdShortcut = menuKey === 'Markdown' || (menuKey !== 'Shortcut' && markdown);
        if (state.singleLine && fastPostIsHint(state.textArea)) {
            const hint = state.textArea.value;
            if (activeEditor === state) state.textArea.focus({ preventScroll: true });
            if (state.textArea.value === hint) state.textArea.value = '';
        }
        insertTextCode(state.markdown ? state.source : state.textArea, code || image, mdShortcut);
    }
}

// src/bangumi.js
// Bangumi 使用自己的 BBCode 编辑表单。仅接受三个主站域名，避免匹配 CDN 等子域。
// 这里的函数在初始化菜单时就会调用，不能依赖后面才初始化的变量。
function isBangumiSite(hostname = typeof window === 'undefined' ? '' : window.location.hostname) {
    return /^(?:bangumi\.tv|bgm\.tv|chii\.in)\.?$/i.test(hostname);
}

function isBangumiEditor(area, pathname = area.ownerDocument.location.pathname) {
    if (area.localName !== 'textarea' || area.name !== 'content' || !area.form) return false;
    const form = area.form;
    let action;
    try { action = new URL(form.action); } catch { return false; }
    if (action.origin !== area.ownerDocument.location.origin) return false;
    // 原站在条目页动态创建单集吐槽框。时间线、条目收藏短评等字段不使用这一表单。
    if (form.name === 'EpTsukkomiFrom') {
        return /^\/subject\/ep\/\d+\/new_reply\/?$/.test(action.pathname);
    }
    // 主楼、楼中楼、编辑回复和新建/编辑讨论。不要仅凭 name=content 接管站内其它表单。
    if (/^(?:ReplyForm|ReplysForm|ModifyReplyForm|newTopicForm|editTopicForm)$/.test(form.id)) return true;
    if (form.id || !/^(?:content|content_\d+)$/.test(area.id)) return false;
    // 简洁页和部分皮肤省略了表单 id，只在明确的讨论与日志路由上接受正文。
    return /^\/(?:(?:group|subject)\/(?:topic\/\d+|[^/]+\/(?:new_topic|topic\/new))|(?:rakuen|m)\/topic\/(?:group|subject|ep|person|crt|blog)\/\d+|(?:blog|ep|person|character)\/\d+|index\/\d+\/comments)(?:\/|$)/.test(pathname);
}

// 只在个人贴纸入口对脚本为排序附加的末尾片段做一次还原。保留地址自身的参数和片段。
function bangumiStickerUrl(url) {
    return url.replace(/#num=\d+$/, '');
}

// https://bgm.tv/help/bbcode 使用 [s] 和 [mask]。不提供其它论坛的售卖、权限等专用标签。
function bangumiShortcuts() {
    return [
        ['[b][/b]', tr('menu.bold')], ['[i][/i]', tr('menu.italic')], ['[u][/u]', tr('menu.underline')],
        ['[s][/s]', tr('menu.strike')], ['[mask][/mask]', tr('menu.blackout')],
        ['[color=][/color]', tr('menu.textColor')], ['[url=][/url]', tr('menu.insertLink')],
        ['[img][/img]', tr('menu.insertImage')], ['[quote][/quote]', tr('menu.quote')],
        ['[code][/code]', tr('menu.insertCode')]
    ];
}

// 粉色电视系列的站内表情码从 24 开始，而图片文件从 01 开始。
function bangumiSmileUrl(code) {
    const match = /^\(bgm([1-9]\d{1,2})\)$/.exec(code);
    if (!match || +match[1] < 24 || +match[1] > 125) return '';
    return '/img/smiles/tv/' + String(+match[1] - 23).padStart(2, '0') + '.gif';
}

function bangumiSmileMenu() {
    const ref = Array.from({length: 102}, (_, i) => '(bgm' + (24 + i) + ')');
    return { datatype: 'imageLink', title: 'Bangumi', desc: 'Bangumi', addr: ref.map(bangumiSmileUrl), ref };
}

// 站点 [size] 使用像素值，不能直接发送浏览器 font 标签的 1–7 档字号。
function bangumiFontSize(level) {
    return [10, 13, 16, 18, 24, 32, 48][level - 1];
}

// src/editor-fields.js
// 只把论坛原始字段作为编辑器标识。弹窗复用同一节点时可以复用草稿和事件绑定。
const fieldStates = new WeakMap();
const ownedControls = new WeakSet();
const hiddenForumButtons = new WeakSet();
const frameSelector = 'iframe#e_iframe, iframe[name="iframe"]';
const pluginFields = '.stickerpp-container, .stickerpp-output, .stickerpp-md-source, #StickerPP-shop-dialog';
const editorSelector = 'textarea, input#fastpostmessage';
const fastPostHints = new WeakMap();
let nextEditorId = 0;

// Discuz! 触屏版的单行框用 value 模拟占位。游客聚焦时只弹出登录提示，
// 有回复权限时才显示提交行。保留原控件、注册的事件和原表单的序列化方式。
function openFastPost(area) {
    if (area.id !== 'fastpostmessage' || area.name !== 'message' || area.type !== 'text' ||
        area.form?.id !== 'fastpostform') return false;
    const line = area.form.querySelector('#fastpostsubmitline');
    const submit = area.form.querySelector('#fastpostsubmit');
    const hint = area.getAttribute('color') === 'gray' || area.classList.contains('grey');
    if (hint && area.defaultValue && !fastPostHints.has(area)) fastPostHints.set(area, area.defaultValue);
    if (!submit || submit.disabled || submit.hidden) return false;
    if (!line) return !hint && getComputedStyle(submit).display !== 'none';
    return !line.hidden && line.getAttribute('aria-hidden') !== 'true' && getComputedStyle(line).display !== 'none';
}

function fastPostIsHint(area) {
    return (area.getAttribute('color') === 'gray' || area.classList.contains('grey')) &&
        area.value === (fastPostHints.get(area) || area.defaultValue);
}

function writableField(area) {
    if (!area.isConnected || area.matches(':disabled, [readonly]') || area.closest('[inert], ' + pluginFields)) return false;
    if (isBangumiSite()) return isBangumiEditor(area);
    return area.localName === 'textarea' || (area.localName === 'input' && openFastPost(area));
}

function canEdit(state) {
    return state.mounted && writableField(state.textArea);
}

function hiddenField(area, state) {
    if (area.closest('[hidden], [aria-hidden="true"]')) return true;
    // 切换 Markdown 或富文本时，插件会主动隐藏原始提交字段。
    if (state?.visual || state?.markdown) return false;
    const css = window.getComputedStyle(area);
    return css.display === 'none' || css.visibility === 'hidden';
}

function isVisibleEditor(state) {
    if (!canEdit(state)) return false;
    const target = state.frame || (state.visual ? state.editor : state.markdown ? state.source : state.textArea);
    if (!target.isConnected || target.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    if (target.checkVisibility) return target.checkVisibility({ visibilityProperty: true });
    for (let el = target; el; el = el.parentElement) {
        const css = window.getComputedStyle(el);
        if (css.display === 'none' || css.visibility === 'hidden') return false;
    }
    return true;
}

function chooseEditor(candidates) {
    if (candidates.length === 1) return candidates[0];
    return candidates.includes(activeEditor) ? activeEditor : null;
}

function focusComposer(state) {
    const target = state.markdown ? state.source : state.visual ? state.editor : state.textArea;
    target.focus();
    if (state.visual && state.savedRange && target.contains(state.savedRange.commonAncestorContainer)) {
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(state.savedRange.cloneRange());
    }
    // 某些浏览器不会滚动已经聚焦的编辑器，例如从上方楼层快速返回回复框时。
    const bounds = target.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
        target.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    }
}

function updateForumButtons() {
    for (const button of document.querySelectorAll('[id="editor-button"]')) {
        const form = button.closest('form');
        const hide = editors.some(item => item.visual && (!form || item.textArea.form === form));
        if (hide && !button.hidden) {
            hiddenForumButtons.add(button);
            button.hidden = true;
        } else if (!hide && hiddenForumButtons.delete(button)) button.hidden = false;
    }
}

function nativeFrame(area) {
    if (area.localName !== 'textarea') return null;
    const scope = area.form || document;
    const frame = Array.from(scope.querySelectorAll(frameSelector)).find(el => el.closest('form') === area.form);
    if (!frame?.contentDocument) return null;
    const fields = Array.from(scope.querySelectorAll('textarea')).filter(el => el.form === area.form && writableField(el));
    const target = fields.find(el => el.id === 'e_textarea') || fields.find(el => el.name === 'message') ||
        (fields.length === 1 ? fields[0] : null);
    return area === target ? frame : null;
}

function bindFrame(state, frame) {
    if (frame === state.frame) return;
    state.unbindFrame?.();
    state.frame = frame;
    $(state.container).find('.stickerpp-convert-controls').toggle(!frame);
    if (!frame) return;
    let doc;
    function activate() { activeEditor = state; }
    function transfer(event) {
        if (doc?.body?.contains(event.target) && !event.target.closest?.('input, textarea, [contenteditable=false]')) {
            transferImage(event, state);
        }
    }
    function detach() {
        doc?.removeEventListener('focusin', activate);
        for (const type of ['paste','dragover','drop']) doc?.removeEventListener(type, transfer, true);
    }
    function listen() {
        detach();
        doc = frame.contentDocument;
        doc?.addEventListener('focusin', activate);
        for (const type of ['paste','dragover','drop']) doc?.addEventListener(type, transfer, true);
    }
    frame.addEventListener('focus', activate);
    frame.addEventListener('load', listen);
    listen();
    state.unbindFrame = () => {
        detach();
        frame.removeEventListener('focus', activate);
        frame.removeEventListener('load', listen);
        state.unbindFrame = null;
    };
}

// KF 的额外上传入口仅在同一表单有唯一编辑器和唯一锚点时显示。
function updateUploadButtons() {
    if (!isKF && !isKfMobile) return;
    const selector = isKfMobile ? '[id="smileDropdownBtn"]' : '[name="Submit"]:not([value="全站搜索"])';
    for (const state of editors) {
        const form = state.textArea.form;
        const single = !editors.some(other => other !== state && other.textArea.form === form);
        const anchors = single ? Array.from((form || document).querySelectorAll(selector))
            .filter(el => el.closest('form') === form) : [];
        // 绯月手机皮肤的快捷回复有独立的宽按钮，旁边再放上传会让长译文换行。
        // 旧版的表情下拉菜单仍可使用它自己的上传入口。
        const native = anchors.length === 1 ? anchors[0] : null;
        const anchor = native && !native.closest('.k_fp_submit,.k_fp_btn') && (!isMobile || isKfMobile) ? native : null;
        $(state.container).find('.stickerpp-user-t').toggle(!anchor);
        if (!anchor) {
            state.extra?.remove();
            continue;
        }
        if (!state.extra) {
            const button = state.extra = document.createElement('button');
            button.type = 'button';
            button.className = 'stickerpp-upload-extra ' + (isKfMobile ? 'upload-image-btn' : 'stickerpp-user-pt');
            button.dataset.sppTitle = button.dataset.sppValue = 'toolbar.upload';
            button.append(sppUi.icon('image'), sppUi.label('span', 'spp-upload-caption', 'toolbar.upload'));
            ownedControls.add(state.extra);
            state.extra.addEventListener('click', () => { activeEditor = state; state.picker.click(); });
        }
        sppAppearance.paint(state.extra);
        translateControls(state.extra);
        if (anchor.nextElementSibling !== state.extra) anchor.after(state.extra);
    }
}

function unmountEditor(state) {
    state.mounted = false;
    state.form = null;
    editors.splice(editors.indexOf(state), 1);
    if (activeEditor === state) activeEditor = null;
    if (richHistory?.source === state.textArea) richHistory = {};
    clearTimeout(state.previewTimer);
    bindFrame(state, null);
    state.toolbar.unmount();
    $(state.container).find('.stickerpp-smile-panel').remove();
    state.container.remove();
    state.tools.remove();
    state.extra?.remove();
    if (state.markdown || state.visual) state.textArea.style.display = state.originalDisplay;
}

function watchEditorFields(start) {
    let started = false;
    // 在论坛处理粘贴之前接管图片，纯文本、插件弹窗及无关输入框仍走原生流程。
    function transfer(event) {
        const target = event.target;
        if (!target?.nodeType) return;
        const state = editors.find(s => target === s.textArea || (s.markdown && target === s.source) ||
            (s.visual && s.editor.contains(target)));
        if (state) transferImage(event, state);
    }
    for (const type of ['paste','dragover','drop']) window.addEventListener(type,transfer,true);
    function reconcile(fields) {
        let changed = false;
        const hadEditors = editors.length > 0;
        // 新出现的正文提交字段可能取代原先唯一的备注框，不能把一个 iframe 绑定两次。
        for (const state of editors) if (state.frame) fields.add(state.textArea);
        for (const area of fields) {
            let state = fieldStates.get(area);
            const mounting = !state?.mounted;
            const writable = writableField(area);
            const frame = writable && nativeFrame(area);
            if (!writable || (!frame && hiddenField(area, state))) {
                if (state?.mounted) { unmountEditor(state); changed = true; }
                continue;
            }
            if (!started) {
                started = true;
                start();
            }
            if (!state) {
                state = createContainer(area, nextEditorId++);
                fieldStates.set(area, state);
                ownedControls.add(state.container);
                ownedControls.add(state.tools);
                state.originalDisplay = area.style.display;
                editors.push(state);
                state.mounted = true;
                bindFrame(state, frame);
                if (customize.realedit && !frame && !isMQ && !state.singleLine) setVisual(state, true);
                changed = true;
            } else {
                if (!state.mounted) {
                    state.mounted = true;
                    editors.push(state);
                    translateControls(state.container);
                    translateControls(state.tools);
                    $(state.container).find('.stickerpp-links').html(getSubMenuHtml());
                    keepForumChange(state);
                    if (state.visual || state.markdown) $(area).hide();
                    changed = true;
                }
                if (!state.markdown && !state.visual) bindFrame(state, frame);
                if (state.container !== area.previousElementSibling) { area.before(state.container); changed = true; }
                if (state.tools !== area.nextElementSibling) { area.after(state.tools); changed = true; }
            }
            if (mounting) {
                sppAppearance.paint(state.container);
                sppAppearance.paint(state.tools);
                state.toolbar.mount();
                if (state.singleLine && document.activeElement === area) area.scrollIntoView?.({ block: 'nearest' });
            }
            if (state.form !== area.form) { state.form = area.form; changed = true; }
            if (document.activeElement === area || (frame && document.activeElement === frame)) activeEditor = state;
        }
        if (!changed) return;
        updateAccountStatus();
        updateUploadButtons();
        updateForumButtons();
        if (isBangumiSite() && hadEditors !== !!editors.length) mascot.update();
        else mascot.observeEditors();
        if (!editors.length) stickerImages.schedule(true);
        else if (!hadEditors) stickerImages.schedule();
    }

    reconcile(new Set(document.querySelectorAll(editorSelector)));
    // 祖先样式改变也可能使原先隐藏的输入框可用，聚焦时补查该字段。
    document.addEventListener('focusin', event => {
        const area = event.target;
        if (area.matches?.(editorSelector) && !fieldStates.get(area)?.mounted && !area.closest(pluginFields)) {
            reconcile(new Set([area]));
        }
    });
    if (typeof MutationObserver !== 'function') return;
    // 仅检查本批发生变化的字段和子树。不扫描帖子正文中的每一次输入或贴纸加载。
    const observer = new MutationObserver(records => {
        if (typeof document === 'undefined' || !document.body) return;
        const fields = new Set();
        const controls = '.stickerpp-container, .stickerpp-output, .stickerpp-upload-extra';
        function collect(node, parent) {
            if (node.nodeType !== 1 || ownedControls.has(node)) return;
            if (node.matches(editorSelector) || fieldStates.has(node)) {
                if (fieldStates.has(node) || !node.closest(pluginFields)) fields.add(node);
                return;
            }
            if (node.id === 'fastpostsubmitline' || node.id === 'fastpostsubmit') {
                const input = (node.closest('form') || parent.closest('form'))?.querySelector('input#fastpostmessage');
                if (input) fields.add(input);
                return;
            }
            if (node.matches(frameSelector)) {
                const scope = parent.closest('form') || document;
                for (const area of scope.querySelectorAll('textarea')) {
                    if (!area.closest(pluginFields)) fields.add(area);
                }
                return;
            }
            // 有些论坛直接复制已挂载的表单。克隆出的工具栏没有绑定，必须去掉重复 ID。
            if (node.matches(controls)) {
                if (!node.isConnected) return;
                const area = node.nextElementSibling;
                if (area?.localName === 'textarea' && node.querySelector('.stickerpp-md-mode:checked, .realeditclick:checked')) {
                    area.style.display = '';
                }
                node.remove();
                return;
            }
            if (!node.childElementCount || node.matches(pluginFields)) return;
            for (const child of node.querySelectorAll(editorSelector + ', ' + controls + ', ' + frameSelector)) {
                collect(child, child.parentElement || parent);
            }
        }
        for (const record of records) {
            const el = record.target;
            if (record.type === 'attributes') {
                if (el.localName === 'textarea' || el.id === 'fastpostmessage' ||
                    el.id === 'fastpostsubmitline' || el.id === 'fastpostsubmit' ||
                    (el.localName === 'fieldset' && record.attributeName === 'disabled') ||
                    ['hidden', 'aria-hidden', 'inert'].includes(record.attributeName)) collect(el, el);
                continue;
            }
            if (el.closest(pluginFields)) continue;
            for (const node of record.removedNodes) collect(node, el);
            for (const node of record.addedNodes) collect(node, el);
        }
        if (fields.size) reconcile(fields);
    });
    observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ['disabled', 'readonly', 'hidden', 'inert', 'aria-hidden', 'class', 'style', 'form']
    });
}

// src/forum-reply.js
// PHPWind 的楼层按钮和正文可能分属两个 form。由论坛生成标题或引用，
// 仅在能确定它写入了一段完整引用时合并现有草稿，不解析或执行 onclick 的参数。
const handledReplies = new WeakSet();

function replyEditor(control) {
    const candidates = editors.filter(item => item.textArea.name === 'atc_content' &&
        item.textArea.form && !item.frame && isVisibleEditor(item));
    const own = control.form || control.closest('form');
    const same = candidates.filter(item => item.textArea.form === own);
    if (same.length) return chooseEditor(same);
    const primary = candidates.filter(item => item.textArea.form.name === 'FORM');
    return chooseEditor(primary.length ? primary : candidates);
}

function replyPrefix(value, draft) {
    // 有的皮肤覆盖整框，有的已把原文接到引用后面。只保留一份草稿。
    const prefix = draft && value.endsWith(draft) ? value.slice(0, -draft.length) : value;
    const block = prefix.trim();
    if (!/^\[quote(?:=[^\]\r\n]*)?\][\s\S]*\[\/quote\]$/i.test(block)) return null;
    if (draft.trimStart().startsWith(block)) return '';
    return prefix.endsWith('\n') ? prefix : prefix + '\n';
}

function finishNativeReply(state, draft, selection) {
    const area = state.textArea;
    if (!canEdit(state)) return;
    if (area.value === draft) {
        // 手机版常常只修改标题。此时不能另造一个引用或切掉 Markdown 模式。
        if (state.markdown || state.visual) focusComposer(state);
        return;
    }
    const prefix = replyPrefix(area.value, draft);
    if (prefix === null) {
        // 原站有其他业务逻辑时保留它的结果，沿用已有的草稿恢复入口。
        keepForumChange(state);
        focusComposer(state);
        return;
    }
    const merged = prefix + draft;
    if (state.markdown && prefix) {
        const source = state.source;
        source.value = prefix + source.value;
        state.converted = { source: source.value, output: merged, prefix: prefix + (state.converted?.prefix || '') };
    } else if (state.visual && prefix) {
        // 在现有节点前插入经过 BBCode 解析和转义的引用，保留选区和用户已编辑的内容。
        state.editor.insertAdjacentHTML('afterbegin', bb2html(prefix, area));
        state.initialHtml = state.lastHtml = state.editor.innerHTML;
        state.initialSource = merged;
        if (!state.savedRange || !state.editor.contains(state.savedRange.commonAncestorContainer)) {
            const range = document.createRange();
            range.selectNodeContents(state.editor);
            range.collapse(false);
            state.savedRange = range;
        }
    }
    state.written = area.value = merged;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    focusComposer(state);
    if (selection && !state.visual) {
        const target = state.markdown ? state.source : area;
        target.setSelectionRange(prefix.length + selection[0], prefix.length + selection[1], selection[2]);
    }
}

function prepareNativeReply(event) {
    const control = event.target.closest?.('a[onclick],button[onclick]');
    if (!control || !/^\s*(?:return\s+)?(?:window\.)?postreply\s*\(/i.test(control.getAttribute('onclick'))) return false;
    const state = replyEditor(control);
    if (!state || state.pendingReply) return false;
    handledReplies.add(event);
    syncVisual(state);
    if (!syncMarkdown(state)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        focusComposer(state);
        return true;
    }
    const draft = state.textArea.value;
    const target = state.markdown ? state.source : state.textArea;
    const selection = state.visual ? null : [target.selectionStart, target.selectionEnd, target.selectionDirection];
    // 等待原站同步事件写完。原站可能停止冒泡，也可能在写入时触发 input。
    function finish() {
        if (state.pendingReply !== finish) return;
        state.pendingReply = null;
        clearTimeout(fallback);
        control.removeEventListener('click', finish);
        finishNativeReply(state, draft, selection);
    }
    state.pendingReply = finish;
    control.addEventListener('click', finish);
    const fallback = setTimeout(finish, 0);
    return true;
}
// END GENERATED EDITOR

/**
 * 显示放大的表情图片
 * @param {jQuery} $img 表情图片对象
 */
const showZoomInImage = function ($img) {
    const img = $img[0];
    if (img.parentElement.dataset.state !== 'ready' || (img.naturalWidth <= 60 && img.naturalHeight <= 60)) return;
    let offset = $img.offset(), $zoomIn = $('<img>', { class: 'stickerpp-zoom-in', src: img.src, alt: tr('toolbar.preview') }).appendTo('body'),
        windowWidth = $(window).width(), zoomInWidth = $zoomIn.outerWidth(),
        top = offset.top - $zoomIn.outerHeight() - 5, left = offset.left + $img.width() / 2 - zoomInWidth / 2;
    if (left < 0) left = 0;
    else if (left + zoomInWidth > windowWidth) left = windowWidth - zoomInWidth;
    sppAppearance.paint($zoomIn[0]);
    $zoomIn.css({ top, left });
};


/**
* 获取表情面板的HTML代码
* @param {string} key 菜单关键字
* @returns {string} 表情面板内容
*/
const createSmilePanel = function (key) {
    const data = menus[key];
    const panel = document.createElement('div');
    panel.className = 'stickerpp-smile-panel';
    if (data.datatype !== 'plain') panel.classList.add('stickerpp-image-panel');
    panel.dataset.key = key;
    const addresses = data.group ? groupImages(data.group) : data.addr;
    if (key === 'Userimg' && !addresses.length) {
        panel.classList.replace('stickerpp-image-panel', 'spp-empty');
        const hint = sppUi.label('span', '', 'dialog.emptyStickers');
        const add = sppUi.label('button', 'spp-add-empty', 'toolbar.add');
        add.type = 'button';
        panel.append(hint, add);
        return panel;
    }
    for (const [i, url] of addresses.entries()) {
        if (data.datatype === 'plain') {
            const link = document.createElement('a');
            link.className = 'stickerpp-smile-text';
            link.href = '#';
            link.dataset.code = url;
            link.textContent = data.ref?.[i] ?? url;
            panel.appendChild(link);
        } else {
            const source = key === 'Userimg' && isBangumiSite() ? bangumiStickerUrl(url) : url;
            panel.appendChild(stickerImages.createTile(source, data.ref?.[i], i + 1));
        }
    }
    return panel;
};


// BEGIN GENERATED TOOLBAR — npm run build:editor

const stickerToolbarCss = "/* 原生论坛表单内的工具栏仅重置插件按钮，不覆盖帖子正文和富文本内容。 */\n:is(.stickerpp-container, .stickerpp-output, #spp-preferences, .stickerpp-upload-extra, .stickerpp-zoom-in) {\n    --spp-ink: #27253e;\n    --spp-soft: #5e6077;\n    --spp-paper: #fff;\n    --spp-layer: #f6f6fb;\n    --spp-border: #e3e3ee;\n    --spp-red: #bd304c;\n    --spp-red-bg: #ffedf1;\n    --spp-ok: #158265;\n    --spp-ok-bg: #e0f6ef;\n    --spp-font: system-ui, -apple-system, \"Segoe UI\", \"Microsoft YaHei\", \"PingFang SC\", \"Yu Gothic UI\", sans-serif;\n    color-scheme: light;\n    box-sizing: border-box;\n    max-width: 100%; min-width: 0;\n    font: 400 14px/1.5 var(--spp-font); color: var(--spp-ink);\n    text-align: start; letter-spacing: normal; text-shadow: none; direction: ltr;\n    -webkit-text-size-adjust: 100%;\n}\n:is(.stickerpp-container, .stickerpp-output, #spp-preferences, .stickerpp-upload-extra, .stickerpp-zoom-in)[data-spp-theme=\"dark\"] {\n    color-scheme: dark;\n    --spp-ink: #f5f4ff; --spp-soft: #babcd1; --spp-paper: #222332;\n    --spp-layer: #2c2e41; --spp-border: #3e4155;\n    --spp-red: #ffa2b2; --spp-red-bg: #522735; --spp-ok: #86e6c6; --spp-ok-bg: #193d37;\n}\n:is(.stickerpp-container, .stickerpp-output, .stickerpp-conf-panel) :where(button:not(.stickerpp-tile), .stickerpp-sub-menu, .stickerpp-smile-text) {\n    all: unset;\n    font: 550 var(--spp-type, 13px)/1.4 var(--spp-font) !important;\n    display: inline-flex; position: relative; align-items: center; justify-content: center;\n    cursor: pointer; gap: 6px; padding: 7px 10px; min-height: 34px; min-width: 0; max-width: 100%;\n    border: 1px solid var(--spp-edge,transparent) !important; border-radius: 9px;\n    background: var(--spp-fill,transparent) !important; color: var(--spp-fg,var(--spp-soft)) !important;\n    text-align: center; vertical-align: middle; touch-action: manipulation; user-select: none;\n    text-decoration: none !important; box-sizing: border-box; white-space: normal; overflow-wrap: anywhere;\n    -webkit-tap-highlight-color: transparent;\n}\n:is(.stickerpp-container, .stickerpp-output, .stickerpp-conf-panel) :where(button:not(.stickerpp-tile), .stickerpp-sub-menu, .stickerpp-smile-text):is(:hover,:focus-visible):not(:disabled) {\n    --spp-fill: var(--spp-wash); --spp-fg: var(--spp-accent);\n}\n:is(.stickerpp-container, .stickerpp-output, #spp-preferences) :is(button,a,input,select,textarea):focus-visible:not(.spp-find input) {\n    outline: 2px solid var(--spp-focus); outline-offset: 1px;\n}\n:is(.stickerpp-menu, .StickerPPHtmlediterF, #spp-preferences) :is(button,a):focus:not(:focus-visible) {\n    outline: none;\n}\n:is(.stickerpp-container, .stickerpp-output, #spp-preferences) button:disabled { cursor: default; opacity: .45; }\n.stickerpp-container .icon, .stickerpp-output .spp-copy-source .icon, #spp-preferences .icon {\n    display: inline-flex; width: 17px; height: 17px; flex: none; pointer-events: none;\n}\n:is(.stickerpp-container, .stickerpp-output .spp-copy-source, #spp-preferences) .icon svg { display: block; width: 100%; height: 100%; }\n:is(.stickerpp-container, #spp-preferences) .stickerpp-menu [hidden], #spp-preferences[hidden],\n#spp-preferences [hidden], .stickerpp-output [hidden] { display: none !important; }\n.stickerpp-container {\n    position: relative; container: sticker-toolbar / inline-size;\n    width: 100%; margin: 7px 0; padding: 0;\n}\n/* 论坛提交区不在工具栏内，给插件自带的上传按钮独立的样式，不改变原站提交按钮。 */\nbutton.stickerpp-upload-extra[type=\"button\"] {\n    appearance: none !important; display: inline-flex !important; align-items: center; justify-content: center;\n    position: static !important; float: none !important; vertical-align: middle; box-sizing: border-box;\n    width: auto !important; height: var(--spp-upload-size, 34px) !important; min-height: 0 !important;\n    min-width: 0 !important; max-width: 100%; flex: 0 0 auto; gap: 6px;\n    padding: 0 12px !important; margin: 0 0 0 var(--spp-upload-gap, 6px) !important;\n    border: 1px solid var(--spp-border) !important; border-color: color-mix(in srgb, var(--spp-accent) 30%, var(--spp-paper)) !important;\n    border-radius: var(--spp-upload-radius, 8px) !important; cursor: pointer;\n    background: var(--spp-paper) !important; color: var(--spp-accent) !important;\n    font: 600 13px/1.35 var(--spp-font) !important; letter-spacing: normal; white-space: nowrap;\n    box-shadow: none !important; text-shadow: none !important; text-decoration: none !important;\n    touch-action: manipulation; -webkit-tap-highlight-color: transparent;\n}\nbutton.stickerpp-upload-extra[type=\"button\"]:is(:hover,:focus-visible) {\n    border-color: var(--spp-accent) !important; background: var(--spp-wash) !important;\n}\nbutton.stickerpp-upload-extra[type=\"button\"]:focus-visible { outline: 2px solid var(--spp-focus) !important; outline-offset: 2px; }\nbutton.stickerpp-upload-extra[type=\"button\"]::before, button.stickerpp-upload-extra[type=\"button\"]::after { content: none !important; }\nbutton.stickerpp-upload-extra > span { color: inherit !important; background: transparent !important; font: inherit !important; padding: 0 !important; margin: 0 !important; }\nbutton.stickerpp-upload-extra .icon, button.stickerpp-upload-extra .icon svg {\n    display: block !important; height: 16px !important; width: 16px !important; position: static !important; flex: none;\n}\n.k_fastact > button.stickerpp-upload-extra {\n    --spp-upload-size: 30px; --spp-upload-gap: 0px; --spp-upload-radius: 4px;\n}\n.stickerpp-menu {\n    background: var(--spp-paper); border: 1px solid var(--spp-border); border-radius: 15px;\n    box-shadow: 0 2px 6px #261a5010; box-sizing: border-box; width: 100%; min-width: 0;\n}\n.stickerpp-menu :is(div,span,label,input) { box-sizing: border-box; }\n.stickerpp-menu :is(.spp-head,.spp-actions,.spp-rail,.stickerpp-links,.stickerpp-convert-controls,.spp-modes,.spp-tools,.spp-drawer-head) {\n    display: flex; align-items: center; min-width: 0;\n}\n.stickerpp-menu .spp-head { justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 10px 12px; }\n.stickerpp-menu .spp-actions, .stickerpp-menu .spp-tools { gap: 4px; flex-wrap: wrap; }\n.stickerpp-menu .spp-short { display: none; }\n.stickerpp-menu .spp-compact-toggle {\n    flex: none; padding-inline: 7px; --spp-fill: var(--spp-layer); --spp-fg: var(--spp-accent);\n}\n.stickerpp-menu .spp-compact-toggle [data-spp-text] { display: none; }\n.stickerpp-menu .spp-compact-toggle[aria-expanded=\"false\"] .icon { transform: rotate(180deg); }\n.stickerpp-menu .spp-button > .icon:last-child { width: 13px; height: 13px; margin-left: -2px; }\n.stickerpp-menu .stickerpp-user-t.spp-button {\n    --spp-fill: var(--spp-main); --spp-fg: var(--spp-on-main); --spp-edge: var(--spp-main-edge);\n    margin-right: 4px; box-shadow: 0 2px 4px var(--spp-wash); padding-inline: 13px;\n}\n.stickerpp-menu .spp-actions .spp-button.stickerpp-user-t:hover { --spp-fill: var(--spp-hover); --spp-fg: var(--spp-on-main); }\n.stickerpp-menu .spp-button[aria-expanded=\"true\"], .stickerpp-menu .stickerpp-sub-menu[aria-expanded=\"true\"] {\n    --spp-fill: var(--spp-wash); --spp-fg: var(--spp-accent);\n}\n.stickerpp-menu .spp-button[aria-expanded=\"true\"] > .icon:last-child { transform: rotate(180deg); }\n.stickerpp-menu .stickerpp-convert-controls { gap: 8px; font-size: 13px; }\n.stickerpp-menu .spp-quick-label { color: var(--spp-soft); font-size: 12px; padding-inline: 5px; }\n.stickerpp-menu .spp-modes { background: var(--spp-layer); padding: 3px; border-radius: 11px; }\n.stickerpp-menu .stickerpp-convert-controls label {\n    display: inline-flex; margin: 0; cursor: pointer; position: relative; text-align: center; min-width: 0;\n}\n.stickerpp-menu .stickerpp-convert-controls label input {\n    position: absolute !important; appearance: none; opacity: 0; inset: 0; width: 100% !important; height: 100% !important;\n    margin: 0; padding: 0; cursor: pointer; z-index: 1;\n}\n.stickerpp-menu .stickerpp-convert-controls label > span, .stickerpp-menu .spp-modes .spp-plain {\n    display: inline-flex; align-items: center; justify-content: center; padding: 6px 10px; min-height: 31px;\n    border-radius: 8px; font: 550 13px/1.4 var(--spp-font); color: var(--spp-soft); white-space: nowrap;\n}\n.stickerpp-menu .spp-target { margin-left: 4px; }\n.stickerpp-menu .spp-modes input:checked + span, .stickerpp-menu .spp-plain[aria-pressed=\"true\"] {\n    --spp-fill: var(--spp-paper); --spp-fg: var(--spp-accent); color: var(--spp-accent);\n    background: var(--spp-paper); box-shadow: 0 1px 4px #24214922;\n}\n.stickerpp-menu .stickerpp-convert-controls label:hover > span { color: var(--spp-accent); }\n.stickerpp-menu .stickerpp-convert-controls input:focus-visible + span { outline: 2px solid var(--spp-focus); }\n.stickerpp-menu .spp-preview > span { gap: 6px; border: 1px solid var(--spp-border); }\n.stickerpp-menu .spp-preview input:checked + span { color: var(--spp-accent); border-color: var(--spp-focus); background: var(--spp-wash); }\n.stickerpp-menu .spp-rail { border-top: 1px solid var(--spp-border); padding: 5px 10px; min-width: 0; }\n.stickerpp-menu .stickerpp-links {\n    flex: 1; gap: 3px; padding: 3px; overflow: auto hidden; scrollbar-width: none;\n    overscroll-behavior-inline: contain; min-height: 38px;\n}\n.stickerpp-menu .stickerpp-links::-webkit-scrollbar { display: none; }\n.stickerpp-menu a.stickerpp-sub-menu { flex: none; min-height: 32px; padding: 6px 10px; border-radius: 8px; max-width: 100%; }\n.stickerpp-menu .spp-name { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }\n.stickerpp-menu .stickerpp-sub-menu[data-key=\"Userimg\"] .icon { color: var(--spp-accent); width: 16px; height: 16px; }\n.stickerpp-menu .stickerpp-sub-menu[data-key=\"Markdown\"] { margin-inline-end: 10px; }\n.stickerpp-menu .stickerpp-sub-menu[data-key=\"Markdown\"]::after {\n    content:\"\"; position: absolute; width: 1px; height: 16px; background: var(--spp-border); right: -7px; top: calc(50% - 8px);\n}\n.stickerpp-menu .spp-arrow { flex: none; width: 30px; min-height: 36px; padding-inline: 4px; border-radius: 6px; }\n.stickerpp-menu .spp-arrow:disabled { opacity: .3; }\n.stickerpp-menu .stickerpp-user-g { flex: none; margin-left: 6px; --spp-fg: var(--spp-accent); --spp-fill: var(--spp-layer); }\n.stickerpp-menu .spp-drawer { padding: 10px 14px 12px; border-top: 1px solid var(--spp-border); }\n.stickerpp-menu .spp-drawer-head { gap: 9px; margin: 0 0 5px; }\n.stickerpp-menu .spp-drawer-title { font-size: 14px; overflow-wrap: anywhere; }\n.stickerpp-menu .spp-drawer-count { font-size: 12px; color: var(--spp-soft); }\n.stickerpp-menu .stickerpp-close-panel { flex: none; margin-inline-start: auto; min-height: 28px; padding: 4px 6px; }\n.stickerpp-menu .spp-tools { gap: 8px; }\n.stickerpp-menu .spp-tools .spp-button { --spp-edge: var(--spp-border); --spp-fg: var(--spp-ink); }\n.stickerpp-menu .spp-tools :is(.stickerpp-user-d,.stickerpp-user-out) { --spp-fg: var(--spp-red); }\n.stickerpp-menu .spp-tools :is(.stickerpp-user-c,.stickerpp-user-log,.stickerpp-user-oln) {\n    --spp-fg: var(--spp-accent); --spp-fill: var(--spp-wash); --spp-edge: transparent;\n}\n.stickerpp-menu .stickerpp-account-status { font-size: 13px; color: var(--spp-soft); margin-bottom: 10px; }\n.stickerpp-menu .spp-find {\n    display: flex; gap: 6px; align-items: center; flex: 1 1 180px; min-width: 0; padding: 7px 10px;\n    color: var(--spp-soft); background: var(--spp-layer); border-radius: 9px; border: 1px solid var(--spp-border);\n}\n.stickerpp-menu .spp-find:focus-within { border-color: var(--spp-focus); outline: 1px solid var(--spp-focus); }\n.stickerpp-container .stickerpp-menu .spp-find input[type=\"search\"]:focus-visible { outline: none; }\n.stickerpp-menu .spp-find input { all: unset; flex: 1; min-width: 0; width: 100%; color: var(--spp-ink); font: 14px/1.4 var(--spp-font); }\n.stickerpp-menu .spp-directory { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; max-height: 180px; overflow: auto; padding: 3px; }\n.stickerpp-menu .spp-jump, .stickerpp-menu .stickerpp-smile-text { --spp-fill: var(--spp-layer); --spp-fg: var(--spp-ink); }\n.stickerpp-menu .spp-no-groups { text-align: center; color: var(--spp-soft); }\n.stickerpp-menu .stickerpp-smile-panel { display: none; overflow: auto; overscroll-behavior: contain; max-height: 194px; padding: 5px; }\n.stickerpp-menu .stickerpp-image-panel { max-height: 120px; margin-block: 5px; padding-block: 0; scrollbar-width: thin; }\n.stickerpp-menu .spp-empty { color: var(--spp-soft); font-size: 13px; }\n.stickerpp-menu .spp-empty .spp-add-empty { margin-left: 12px; --spp-fg: var(--spp-accent); --spp-fill: var(--spp-wash); }\n.stickerpp-menu .stickerpp-links.spp-more-left { --spp-left-fade: 14px; }\n.stickerpp-menu .stickerpp-links.spp-more-right { --spp-right-fade: 14px; }\n.stickerpp-menu .stickerpp-links {\n    mask-image: linear-gradient(to right, transparent, #000 var(--spp-left-fade, 0px), #000 calc(100% - var(--spp-right-fade, 0px)), transparent);\n}\n.stickerpp-menu .stickerpp-image-panel button.stickerpp-tile { font-size: 0 !important; background: transparent !important; border: 0 !important; }\n.stickerpp-menu .stickerpp-smile-text { margin: 0 5px 5px 0; }\n.stickerpp-zoom-in {\n    position: absolute; max-width: 150px; max-height: 150px; background: var(--spp-paper); border: 3px solid var(--spp-paper);\n    pointer-events: none; z-index: 1003; border-radius: 12px; box-shadow: 0 3px 16px #20135638;\n}\n/* 当编辑框比视口窄时按实际可用宽度重排。 */\n@container sticker-toolbar (max-width: 970px) {\n    .stickerpp-menu .spp-target { display: none; }\n    .stickerpp-menu .spp-head { padding: 8px; }\n    .stickerpp-menu .spp-actions .spp-button { padding-inline: 8px; }\n}\n@container sticker-toolbar (min-width: 771px) and (max-width: 865px) {\n    .stickerpp-menu .spp-actions .stickerpp-user-cfg .spp-caption,\n    .stickerpp-menu .spp-actions .spp-button > .icon:last-child { display: none; }\n}\n@container sticker-toolbar (max-width: 770px) {\n    .stickerpp-menu .spp-head { gap: 8px; }\n    .stickerpp-menu .spp-actions { width: 100%; gap: 5px; }\n    .stickerpp-menu .stickerpp-user-cfg { margin-left: auto; }\n    .stickerpp-menu .spp-actions .spp-button { min-height: 36px; }\n    .stickerpp-menu .spp-actions .stickerpp-user-t { margin-right: 0; }\n    .stickerpp-menu .stickerpp-convert-controls { width: 100%; justify-content: space-between; }\n    .stickerpp-menu .spp-target { display: inline; }\n    .stickerpp-menu .spp-rail { padding-inline: 6px; }\n    .stickerpp-menu .spp-drawer { padding: 8px 10px 10px; }\n}\n@container sticker-toolbar (max-width: 565px) {\n    .stickerpp-menu .spp-target, .stickerpp-menu .spp-actions .spp-button > .icon:last-child,\n    .stickerpp-menu .stickerpp-user-cfg .spp-caption { display: none; }\n    .stickerpp-menu .spp-modes { flex: 1; }\n    .stickerpp-menu .spp-modes > * { flex: 1 0 auto; }\n    .stickerpp-menu .spp-modes label > span { width: 100%; }\n    .stickerpp-menu .stickerpp-convert-controls label > span, .stickerpp-menu .spp-modes .spp-plain { padding-inline: 5px; }\n    .stickerpp-menu .stickerpp-convert-controls .spp-preview > span { padding-inline: 9px; }\n    .stickerpp-menu .spp-actions .spp-button { padding-inline: 7px; gap: 4px; }\n    .stickerpp-menu .spp-rail .stickerpp-user-g { padding-inline: 7px; }\n    .stickerpp-menu .spp-tools .spp-button { flex: 1 1 auto; min-height: 36px; }\n    .stickerpp-menu .spp-find { flex-basis: 100%; }\n    .stickerpp-menu .spp-find input { font-size: 16px; }\n    .stickerpp-menu a.stickerpp-sub-menu { padding-inline: 8px; }\n}\n@container sticker-toolbar (max-width: 475px) {\n    .stickerpp-menu .spp-actions .spp-button > .icon:last-child, .stickerpp-menu [data-key=\"Shortcut\"] .icon { display: none; }\n    .stickerpp-menu .spp-actions .spp-caption, .stickerpp-menu .stickerpp-user-g .spp-caption { display: none; }\n    .stickerpp-menu .spp-actions .spp-short, .stickerpp-menu .stickerpp-user-g .spp-short { display: inline; }\n    .stickerpp-menu .spp-actions .spp-button:not(.stickerpp-user-cfg) { flex: 1 1 auto; }\n}\n@container sticker-toolbar (max-width: 355px) {\n    .stickerpp-menu .spp-actions { gap: 2px; }\n    .stickerpp-menu .spp-actions .stickerpp-user-y .spp-short, .stickerpp-menu .stickerpp-user-g .spp-short,\n    .stickerpp-menu .spp-preview > span > span:last-child { display: none; }\n    .stickerpp-menu .spp-actions .spp-button { padding-inline: 6px; }\n}\n@container sticker-toolbar (max-width: 299px) {\n    .stickerpp-menu .spp-actions .spp-button .spp-short { display: none; }\n}\n@container sticker-toolbar (max-width: 278px) {\n    .stickerpp-menu .stickerpp-convert-controls { flex-wrap: wrap; }\n    .stickerpp-menu .spp-modes { flex-wrap: wrap; }\n    .stickerpp-menu .stickerpp-convert-controls label > span, .stickerpp-menu .spp-modes .spp-plain { padding-inline: 3px; }\n    .stickerpp-menu .stickerpp-convert-controls .spp-preview > span { padding-inline: 5px; }\n}\n/* 紧凑模式在同一行保留可滑动的分组栏与快捷按钮。按实际编辑框宽度缩短标签。 */\n.stickerpp-menu.spp-compact { border-radius: 12px; }\n.stickerpp-menu.spp-compact .spp-head { flex-wrap: nowrap; padding: 2px 7px; gap: 6px; }\n.stickerpp-menu.spp-compact .stickerpp-convert-controls { display: none !important; }\n.stickerpp-menu.spp-compact .spp-rail { flex: 1; border: 0; padding: 0; }\n.stickerpp-menu.spp-compact .spp-actions { width: auto; flex: none; gap: 2px; flex-wrap: nowrap; }\n.stickerpp-menu.spp-compact .spp-actions .spp-button { padding-inline: 7px; white-space: nowrap; margin: 0; }\n.stickerpp-menu.spp-compact .stickerpp-user-g { margin-left: 3px; }\n@container sticker-toolbar (min-width: 1150px) {\n    .stickerpp-menu .spp-compact-toggle [data-spp-text] { display: inline; }\n}\n@container sticker-toolbar (max-width: 820px) {\n    .stickerpp-menu.spp-compact .spp-actions .spp-button > :not(.icon:first-child),\n    .stickerpp-menu.spp-compact .stickerpp-user-g > :not(.icon:first-child) { display: none; }\n    .stickerpp-menu.spp-compact :is(.spp-actions .spp-button, .stickerpp-user-g, .spp-compact-toggle) {\n        width: 36px; min-height: 36px; padding-inline: 2px;\n    }\n}\n@container sticker-toolbar (max-width: 445px) {\n    .stickerpp-menu.spp-compact .spp-arrow { display: none; }\n    .stickerpp-menu.spp-compact .spp-head { gap: 3px; padding-inline: 4px; }\n    .stickerpp-menu.spp-compact .spp-actions { gap: 1px; }\n    .stickerpp-menu.spp-compact .stickerpp-user-g { margin-left: 0; }\n    .stickerpp-menu.spp-compact .stickerpp-links { padding-inline: 2px; }\n}\n@container sticker-toolbar (max-width: 355px) {\n    .stickerpp-menu.spp-compact :is(.spp-actions .spp-button, .stickerpp-user-g, .spp-compact-toggle) {\n        width: min(32px, 13cqi);\n    }\n}\n@container sticker-toolbar (max-width: 380px) {\n    .stickerpp-menu.spp-compact .stickerpp-sub-menu[data-key=\"Userimg\"] { min-width: 100%; }\n}\n@container sticker-toolbar (max-width: 299px) {\n    .stickerpp-menu.spp-compact .stickerpp-sub-menu[data-key=\"Userimg\"] .spp-name {\n        position: absolute; width: 1px; height: 1px; clip-path: inset(50%);\n    }\n}\n.stickerpp-container .StickerPPHtmlEditerP {\n    color: var(--spp-ink); background: var(--spp-paper);\n    margin-top: 8px; overflow: hidden; border: 1px solid var(--spp-border); border-radius: 13px;\n}\n.stickerpp-container .StickerPPHtmlediterF {\n    display: flex; flex-wrap: wrap; align-items: center; padding: 6px 8px; gap: 3px;\n    border-bottom: 1px solid var(--spp-border); background: var(--spp-layer);\n}\n.stickerpp-container .StickerPPHtmlediterF button { width: 31px; min-height: 31px; padding: 4px; }\n.stickerpp-container .StickerPPHtmlediterF button:is([data-edit=\"link\"],[data-edit=\"bold\"],[data-edit=\"justifyLeft\"],[data-edit=\"Subscript\"]) { margin-left: 8px; }\n.stickerpp-container .StickerPPHtmlediterF button[data-edit=\"bold\"] { --spp-type: 15px; }\n.stickerpp-container .StickerPPHtmlediterF :is(sub,sup) { position: static; font-size: 10px; line-height: 1; margin-left: -6px; }\n.stickerpp-container .StickerPPHtmlediterF sub { align-self: flex-end; }\n.stickerpp-container .StickerPPHtmlediterF sup { align-self: flex-start; }\n.stickerpp-container .StickerPPHtmlediterF .spp-color-tool {\n    display: inline-flex; flex-direction: column; align-items: center; justify-content: center; flex: none;\n    width: 31px; height: 31px; margin: 0; gap: 2px; padding: 0; border-radius: 8px; cursor: pointer;\n    font: 15px/17px var(--spp-font); color: var(--spp-soft); user-select: none;\n}\n.stickerpp-container .StickerPPHtmlediterF .spp-color-tool:hover { color: var(--spp-accent); background: var(--spp-wash); }\n.stickerpp-container .spp-color-tool:focus-within { outline: 2px solid var(--spp-focus); }\n.stickerpp-container .spp-color-tool input[type=\"color\"] {\n    appearance: none; width: 19px; height: 4px; padding: 0; border: 0; border-radius: 2px; overflow: hidden;\n    margin: 0; outline: none; cursor: pointer; background: transparent; box-shadow: 0 0 0 1px var(--spp-border);\n}\n.stickerpp-container .spp-color-tool input::-webkit-color-swatch-wrapper { padding: 0; }\n.stickerpp-container .spp-color-tool input::-webkit-color-swatch { border: 0; }\n.stickerpp-container .spp-color-tool input::-moz-color-swatch { border: 0; }\n.stickerpp-container .StickerPPHtmlEditer { height: 300px; overflow: auto; outline: none; padding: 12px; }\n.stickerpp-container .StickerPPHtmlEditerP:focus-within { border-color: var(--spp-focus); }\n.stickerpp-output .stickerpp-md-help { padding: 8px 10px; background: var(--spp-wash); border-radius: 10px; }\n.stickerpp-output .stickerpp-md-help > span { flex: 1 1 240px; }\n.stickerpp-output .stickerpp-md-restore { --spp-fill: var(--spp-paper); --spp-fg: var(--spp-accent); }\n.stickerpp-output .stickerpp-md-source { border-radius: 9px; border: 1px solid var(--spp-border); padding: 10px; background: var(--spp-paper); color: var(--spp-ink); }\n.stickerpp-output .stickerpp-preview { border-radius: 12px; border-color: var(--spp-border); background: var(--spp-paper); }\n.stickerpp-output .stickerpp-warning { color: var(--spp-red); }\n.stickerpp-output .stickerpp-rendered [data-bb-tag=\"mask\"]:not(:hover):not(:focus-within) {\n    filter: blur(4px);\n    cursor: pointer;\n}\n.stickerpp-output .stickerpp-bb-source { background: var(--spp-layer); border-radius: 8px; }\n.stickerpp-output .spp-source-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }\n.stickerpp-output .spp-copy-source { --spp-fg: var(--spp-accent); min-height: 30px; padding: 5px 9px; }\n.stickerpp-output .stickerpp-copy-log, .stickerpp-container .stickerpp-copy-log { --spp-edge: var(--spp-border); }\n@media (prefers-reduced-motion: no-preference) {\n    .stickerpp-menu :is(.spp-button,.stickerpp-sub-menu,.spp-modes > button,.spp-preview > span) { transition: color .15s, background .15s; }\n}\n@media (forced-colors: active) {\n    .stickerpp-menu [aria-expanded=true], .stickerpp-menu .spp-modes [aria-pressed=true], .stickerpp-menu input:checked + span { outline: 2px solid Highlight; }\n}\n/* 设置正文由 dialog 的 slot 承载，单独隔离论坛表格、按钮和表单的排版规则。 */\n#spp-preferences.stickerpp-conf-panel {\n    display: grid; grid-template-columns: 178px minmax(0, 1fr); width: 100%; min-height: 0;\n    padding: 0; margin: 0; background: var(--spp-paper); border: 0; max-height: 100%;\n}\n#spp-preferences :is(div, span, section, small, h3, label, input, select, progress) { box-sizing: border-box; min-width: 0; }\n#spp-preferences :is(div,section,label,small,h3) { font-family: var(--spp-font); text-align: start; color: inherit; background-image: none; border: 0; margin: 0; padding: 0; letter-spacing: normal; }\n#spp-preferences .spp-pref-side {\n    padding: 18px 12px; border-right: 1px solid var(--spp-border); background: var(--spp-layer);\n    display: flex; justify-content: space-between; flex-direction: column; gap: 18px;\n}\n#spp-preferences .spp-pref-nav { display: grid; gap: 6px; }\n#spp-preferences .spp-pref-nav button {\n    gap: 11px; padding: 12px 14px; justify-content: start; --spp-type: 14px;\n}\n#spp-preferences .spp-pref-nav button[aria-selected=\"true\"] {\n    --spp-fill: var(--spp-wash); --spp-fg: var(--spp-accent); font-weight: 650 !important;\n}\n#spp-preferences .spp-pref-nav button[role=\"tab\"]:focus-visible { outline-offset: -3px; }\n#spp-preferences .spp-pref-about { padding-left: 14px; color: var(--spp-soft); font-size: 12px; }\n#spp-preferences .spp-pref-pages { padding: 23px 27px; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; }\n#spp-preferences .spp-pref-side { min-height: 0; overflow-y: auto; scrollbar-width: thin; }\n#spp-preferences #spp-pref-upload .spp-pref-row { margin: 4px 0; min-height: 32px; }\n#spp-preferences #spp-pref-upload .spp-scope { margin-top: 0; }\n#spp-preferences #spp-pref-upload > h3 { margin: 12px 0 6px; padding-top: 10px; }\n#spp-preferences #spp-pref-upload select { height: 35px; padding: 5px 8px; }\n#spp-preferences #spp-pref-upload .spp-upload-details {\n    display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); column-gap: 14px;\n}\n#spp-preferences #spp-pref-upload .spp-upload-details .spp-pref-row:not(.spp-upload-quality) {\n    display: grid; gap: 4px; grid-template-columns: minmax(0,1fr);\n}\n#spp-preferences #spp-pref-upload .spp-upload-details select { width: 100%; }\n#spp-preferences #spp-pref-upload .spp-upload-quality { grid-column: 1 / -1; }\n#spp-preferences .spp-upload-reset { margin-inline-start: auto; }\n#spp-preferences #spp-pref-upload .spp-upload-quality > span:last-child {\n    display: flex; align-items: center; gap: 10px; width: 205px; font-variant-numeric: tabular-nums;\n}\n#spp-preferences .spp-upload-quality input { width: 100%; margin: 0; accent-color: var(--spp-control); }\n#spp-preferences .spp-upload-quality output { min-width: 3em; text-align: end; }\n#spp-preferences .spp-upload-summary { color: var(--spp-accent); font-weight: 600; }\n@media (min-width: 740px) {\n    #spp-preferences .spp-pref-pages:has(#spp-pref-upload:not([hidden])) { padding-block: 12px; }\n    #spp-preferences #spp-pref-upload .spp-upload-details:has(.spp-upload-quality:not([hidden])) {\n        grid-template-columns: 1fr 1fr 1.35fr;\n    }\n    #spp-preferences #spp-pref-upload .spp-upload-quality {\n        display: grid; grid-column: auto; grid-template-columns: minmax(0,1fr); gap: 4px;\n    }\n    #spp-preferences #spp-pref-upload .spp-upload-quality > span:last-child { width: 100%; height: 35px; }\n    #spp-preferences #spp-pref-upload > h3 { margin-top: 9px; padding-top: 7px; }\n}\n#spp-preferences h3 {\n    margin: 0 0 10px; font-size: 16px; font-weight: 700; line-height: 1.5;\n}\n#spp-preferences * + h3 { margin-top: 19px; padding-top: 17px; border-top: 1px solid var(--spp-border); }\n#spp-preferences small {\n    display: block; color: var(--spp-soft); margin-top: 3px; font-size: 12px; line-height: 1.55;\n}\n#spp-preferences :is(.spp-pref-row,.spp-pref-toggle,.spp-line,.spp-bulk,.spp-reset-area) {\n    display: flex; align-items: center; justify-content: space-between; gap: 14px;\n}\n#spp-preferences .spp-pref-row { min-height: 38px; flex-wrap: wrap; margin: 4px 0; }\n#spp-preferences .spp-pref-row h3 { margin: 0; }\n#spp-preferences .spp-syntax { margin-top: 18px; gap: 10px; }\n#spp-preferences :is(.spp-syntax > div:first-child,.spp-online-summary) { flex: 1 1 175px; }\n#spp-preferences b { font-weight: 550; }\n#spp-preferences .spp-online-names { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#spp-preferences .spp-format { display: flex; padding: 3px; background: var(--spp-layer); border-radius: 11px; width: 205px; }\n#spp-preferences .spp-format label { position: relative; flex: 1; }\n#spp-preferences .spp-format input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; opacity: 0; }\n#spp-preferences .spp-format span {\n    display: block; text-align: center; padding: 7px 3px; font-size: 13px;\n    color: var(--spp-soft); border-radius: 8px;\n}\n#spp-preferences .spp-format :checked + span {\n    color: var(--spp-accent); background: var(--spp-paper); font-weight: 650; box-shadow: 0 1px 4px #24214922;\n}\n#spp-preferences .spp-format :focus-visible + span { outline: 2px solid var(--spp-focus); }\n#spp-preferences .spp-pref-toggle { cursor: pointer; padding: 9px 0; }\n#spp-preferences :is(.spp-pref-row,.spp-pref-toggle) > span:first-child,\n#spp-preferences .spp-pref-field > label { font-size: 14px; font-weight: 550; }\n#spp-preferences .spp-pref-toggle small { font-weight: 400; }\n#spp-preferences .spp-pref-toggle input {\n    appearance: none !important; -webkit-appearance: none !important; float: none;\n    position: relative; cursor: pointer; flex: none; margin: 0; padding: 0; width: 39px; height: 23px;\n    background: #8f92a7 !important; border: 0; border-radius: 20px; box-shadow: none;\n}\n#spp-preferences .spp-pref-toggle input::before {\n    content: \"\"; position: absolute; height: 17px; width: 17px; border-radius: 50%; left: 3px; top: 3px; background: white;\n    box-shadow: 0 1px 3px #100b3833;\n}\n#spp-preferences .spp-pref-toggle input:checked { background: var(--spp-control) !important; }\n#spp-preferences .spp-pref-toggle input:checked::before { transform: translateX(16px); background: var(--spp-on-control); }\n#spp-preferences .spp-pref-toggle input:disabled { opacity: .4; cursor: not-allowed; }\n#spp-preferences .spp-pref-toggle:has(input:disabled) { color: var(--spp-soft); cursor: not-allowed; }\n#spp-preferences .spp-storage { margin-top: 8px; border-radius: 12px; padding: 10px 14px 13px; background: var(--spp-layer); }\n#spp-preferences .spp-storage .spp-pref-row { margin: 0; gap: 6px; min-height: 32px; }\n#spp-preferences .spp-storage .stickerpp-cache-info { color: var(--spp-soft); font-size: 13px; }\n#spp-preferences .spp-cache-meter {\n    display: block; appearance: none; width: 100%; height: 6px; margin: 10px 0 0;\n    overflow: hidden; border: 0; border-radius: 6px; background: var(--spp-border); accent-color: var(--spp-control);\n}\n#spp-preferences .spp-cache-meter::-webkit-progress-bar { background: var(--spp-border); }\n#spp-preferences .spp-cache-meter::-webkit-progress-value { background: var(--spp-control); border-radius: 6px; }\n#spp-preferences .spp-cache-meter::-moz-progress-bar { background: var(--spp-control); border-radius: 6px; }\n#spp-preferences .spp-action { --spp-edge: var(--spp-border); --spp-fg: var(--spp-ink); --spp-fill: var(--spp-paper); flex: none; }\n#spp-preferences .spp-action:hover:enabled, #spp-preferences .spp-open-shop { --spp-fg: var(--spp-accent); --spp-fill: var(--spp-wash); }\n#spp-preferences :is(select,input[type=\"text\"],input[type=\"number\"]) {\n    height: 39px; padding: 8px 11px; border: 1px solid var(--spp-border); border-radius: 9px; background: var(--spp-layer);\n    color: var(--spp-ink); font: 14px/1.45 var(--spp-font); margin: 0; max-width: 100%; box-shadow: none;\n}\n#spp-preferences select { width: 205px; cursor: pointer; }\n#spp-preferences input[type=\"text\"] { flex: 1; }\n#spp-preferences input[type=\"text\"]:disabled { color: var(--spp-soft); cursor: default; }\n#spp-preferences .spp-pref-field { margin-top: 15px; }\n#spp-preferences .spp-line { gap: 8px; margin-top: 7px; }\n#spp-preferences .spp-reset { width: 36px; height: 36px; flex: none; padding: 7px; }\n#spp-preferences .stickerpp-res-olimglists { --spp-fg: var(--spp-red); }\n#spp-preferences .stickerpp-res-olimglists:hover { --spp-fill: var(--spp-red-bg); }\n#spp-preferences input[aria-invalid=\"true\"] { border-color: var(--spp-red); }\n#spp-preferences [role=\"alert\"] { color: var(--spp-red); }\n#spp-preferences .stickerpp-copy-log { --spp-fg: var(--spp-accent); margin: 3px 0; padding: 3px 6px; min-height: 28px; }\n#spp-preferences .spp-reset-area { margin: 15px 0 2px; padding-top: 18px; border-top: 1px solid var(--spp-border); }\n#spp-preferences .spp-reset-area span { font-size: 12px; color: var(--spp-soft); }\n#spp-preferences .stickerpp-res-all { --spp-fg: var(--spp-red); --spp-fill: var(--spp-red-bg); --spp-edge: transparent; }\n#spp-preferences .spp-mascot-row { display: grid; grid-template-columns: 138px minmax(0,1fr); gap: 18px; align-items: center; }\n#spp-preferences .spp-mascot-row .spp-action { margin-top: 9px; }\n#spp-preferences .spp-mascot-sample {\n    position: relative; padding-bottom: 17px;\n    display: grid; place-items: center; height: 134px; border-radius: 13px; border: 1px solid var(--spp-border);\n    background: repeating-conic-gradient(var(--spp-layer) 0 25%, var(--spp-paper) 0 50%) 0 0/18px 18px;\n}\n#spp-preferences .spp-mascot-sample img { display: block; margin: 0; border: 0; max-height: 130px; object-fit: contain; }\n#spp-preferences .spp-mascot-sample span { text-align: center; font-size: 12px; color: var(--spp-soft); }\n#spp-preferences .spp-preview-size {\n    position: absolute; bottom: 4px; padding: 0 7px; text-align: center; font-size: 11px;\n    background: var(--spp-paper); border-radius: 7px;\n}\n#spp-preferences .spp-unit { display: inline-flex; align-items: center; gap: 6px; color: var(--spp-soft); }\n#spp-preferences .spp-unit input { width: 75px; text-align: center; }\n#spp-preferences input[type=\"range\"] { flex: 1; height: 33px; min-width: 40px; accent-color: var(--spp-control); cursor: pointer; margin: 0 6px 0 0; }\n#spp-preferences .stickerpp-local-packs { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px 12px; }\n#spp-preferences .spp-pack {\n    display: flex; padding: 8px 10px; gap: 9px; align-items: center; font-size: 13px; cursor: pointer;\n    border: 1px solid var(--spp-border); border-radius: 9px;\n}\n#spp-preferences .spp-pack input { height: 16px; width: 16px; margin: 0; flex: none; accent-color: var(--spp-control); }\n#spp-preferences .spp-pack:has(:checked) { color: var(--spp-accent); background: var(--spp-wash); border-color: transparent; }\n#spp-preferences .spp-local-count { color: var(--spp-soft); font-size: 13px; }\n#spp-preferences .spp-bulk { margin-top: 12px; justify-content: flex-end; gap: 8px; }\n@media (min-width: 671px) {\n    #spp-preferences #spp-pref-packs > .spp-pref-row:first-child { margin: 0 0 10px; min-height: 24px; }\n    #spp-preferences .spp-pack { padding-block: 7px; }\n    #spp-preferences .spp-bulk { margin-top: 9px; }\n    #spp-preferences .spp-bulk + h3 { margin-top: 13px; padding-top: 12px; }\n}\n@media (prefers-reduced-motion: no-preference) {\n    #spp-preferences .spp-pref-toggle input::before { transition: transform .16s ease; }\n}\n@media (max-width: 670px) {\n    #spp-preferences.stickerpp-conf-panel { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }\n    #spp-preferences .spp-pref-side { padding: 8px 11px; border-right: none; border-bottom: 1px solid var(--spp-border); }\n    #spp-preferences .spp-pref-about { display: none; }\n    #spp-preferences .spp-pref-nav { grid-template-columns: repeat(6,minmax(0,1fr)); gap: 3px; }\n    #spp-preferences .spp-pref-nav button[role=tab] { padding: 8px 3px; min-width: 0; white-space: normal; }\n    #spp-preferences .spp-pref-nav button .icon { display: none; }\n    #spp-preferences .spp-pref-nav button { flex: 1 0 auto; justify-content: center; padding: 9px; gap: 5px; --spp-type: 13px; }\n    #spp-preferences .spp-pref-pages { padding: 14px 17px; }\n    #spp-preferences .spp-pref-toggle { gap: 10px; }\n    #spp-preferences .spp-mascot-row { grid-template-columns: 30% 1fr; gap: 12px; }\n    #spp-preferences .spp-mascot-sample { height: 110px; }\n    #spp-preferences .spp-mascot-sample img { max-height: 105px; }\n    #spp-preferences :is(select,input[type=\"text\"],input[type=\"number\"]) { font-size: 16px; }\n}\n@media (max-width: 495px) {\n    #spp-preferences .spp-pref-nav { grid-template-columns: repeat(3,minmax(0,1fr)); }\n    #spp-preferences .spp-pref-nav button[role=tab] { min-height: 32px; padding-block: 5px; }\n    #spp-preferences #spp-pref-upload > .spp-pref-row select { width: 56%; }\n    #spp-preferences #spp-pref-upload .spp-format { width: 68%; }\n    #spp-preferences #spp-pref-upload .spp-pref-row > span:first-child { flex: 1; }\n    #spp-preferences #spp-pref-upload .spp-upload-quality > span:last-child { width: 56%; }\n    #spp-preferences .spp-pref-nav button .icon { display: none; }\n    #spp-preferences .spp-pref-nav button { padding-inline: 7px; }\n    #spp-preferences .spp-pref-row { gap: 6px; }\n    #spp-preferences .spp-pref-row select, #spp-preferences .spp-format { width: 100%; }\n    #spp-preferences .spp-reset-area { flex-wrap: wrap; gap: 10px; }\n    #spp-preferences .stickerpp-local-packs { gap: 7px; }\n    #spp-preferences .spp-pack { gap: 6px; padding-inline: 7px; }\n    #spp-preferences .spp-line:has(#olimglists0) { flex-wrap: wrap; }\n    #spp-preferences .stickerpp-refresh-olimglists { width: 100%; }\n}\n@media (forced-colors: active) {\n    #spp-preferences .spp-pref-toggle input { appearance: auto !important; }\n    #spp-preferences .spp-pref-toggle input::before { display: none; }\n}\n/* 选择范围、明暗模式与主题色。预览缩略图只使用 CSS，不请求外部图片。 */\n#spp-preferences .spp-scope { margin: 0; }\n#spp-preferences .spp-scope .spp-format { width: min(260px,100%); }\n#spp-preferences .spp-scope-help {\n    overflow-wrap: anywhere; margin: 7px 0 0; color: var(--spp-soft); font-size: 13px;\n}\n#spp-preferences .spp-looks {\n    display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; margin-top: 12px;\n}\n#spp-preferences :is(.spp-look,.spp-swatch,.spp-picker) { position: relative; display: block; cursor: pointer; }\n#spp-preferences :is(.spp-look,.spp-swatch,.spp-picker) > input {\n    display: block !important; position: absolute !important; inset: 0 !important; opacity: 0 !important;\n    width: 100% !important; height: 100% !important; padding: 0 !important; margin: 0 !important;\n    cursor: pointer; min-height: 0 !important; z-index: 1;\n}\n#spp-preferences .spp-look-body {\n    display: flex; flex-direction: column; gap: 9px; height: 100%; padding: 8px 8px 10px;\n    background: var(--spp-paper); border: 1px solid var(--spp-border); border-radius: 13px;\n    color: var(--spp-soft); font-size: 13px; font-weight: 550;\n}\n#spp-preferences .spp-look:hover .spp-look-body { border-color: var(--spp-focus); }\n#spp-preferences .spp-look :checked + .spp-look-body {\n    color: var(--spp-accent); background: var(--spp-wash); border-color: var(--spp-accent);\n    box-shadow: inset 0 0 0 1px var(--spp-accent);\n}\n#spp-preferences .spp-look :focus-visible + span,\n#spp-preferences .spp-swatch :focus-visible + span,\n#spp-preferences .spp-custom-color:focus-within { outline: 2px solid var(--spp-focus); outline-offset: 3px; }\n#spp-preferences .spp-look-caption {\n    display: flex; align-items: center; justify-content: center; gap: 6px; text-align: center;\n}\n#spp-preferences .spp-look-caption .icon { width: 16px; height: 16px; }\n#spp-preferences .spp-sample-window {\n    display: block; height: 76px; border-radius: 7px; position: relative; overflow: hidden;\n    box-shadow: 0 0 0 1px var(--spp-border);\n}\n#spp-preferences .spp-sample {\n    --canvas: #f1f2f8; --sample-paper: white; --sample-line: #d6d9e6;\n    position: absolute; inset: 0; background: var(--canvas);\n}\n#spp-preferences .spp-sample-dark { --canvas: #202231; --sample-paper: #35384d; --sample-line: #676a80; }\n#spp-preferences .spp-sample + .spp-sample { clip-path: polygon(58% 0,100% 0,100% 100%,42% 100%); }\n#spp-preferences .spp-sample i { all: unset; display: block; position: absolute; border-radius: 4px; }\n#spp-preferences .spp-sample i:nth-child(1) { inset: 13% 8% 0; background: var(--sample-paper); border-radius: 5px 5px 0 0; }\n#spp-preferences .spp-sample i:nth-child(2) { inset: 13% auto 0 8%; width: 20%; background: var(--spp-sample); opacity: .14; }\n#spp-preferences .spp-sample i:nth-child(3) { inset: 28% auto auto 12%; width: 12%; height: 9%; background: var(--spp-sample); }\n#spp-preferences .spp-sample i:nth-child(4) {\n    inset: 30% auto auto 35%; height: 7%; width: 46%; background: var(--sample-line);\n    box-shadow: 0 11px var(--sample-line);\n}\n#spp-preferences .spp-sample i:nth-child(5) {\n    right: 16%; bottom: 14%; width: 22%; height: 15%; background: var(--spp-sample); box-shadow: 0 0 0 1px #7e839433;\n}\n#spp-preferences .spp-pref-field.spp-colors {\n    border-top: 1px solid var(--spp-border); margin-top: 19px; padding-top: 11px;\n}\n#spp-preferences .spp-colors .spp-pref-row { margin: 0 0 7px; min-height: 32px; }\n#spp-preferences .spp-accent-name { font-size: 13px; color: var(--spp-soft); }\n#spp-preferences .spp-ink-controls {\n    display: flex; align-items: center; flex-wrap: wrap; gap: 12px 18px; margin: 0 0 8px;\n}\n#spp-preferences .spp-swatches { display: grid; grid-template-columns: repeat(8, minmax(0,1fr)); flex: 1 1 300px; }\n#spp-preferences .spp-swatch { display: grid; place-items: center; min-height: 40px; }\n#spp-preferences .spp-swatch > span {\n    width: min(29px, 82%); aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%;\n    background: var(--swatch); color: var(--swatch-ink); box-shadow: inset 0 0 0 1px #81869b45;\n}\n#spp-preferences .spp-swatch input:not(:checked) + span .icon { visibility: hidden; }\n#spp-preferences .spp-swatch input:checked + span {\n    box-shadow: 0 0 0 2px var(--spp-paper), 0 0 0 4px var(--spp-accent);\n}\n#spp-preferences .spp-swatch .icon svg { stroke-width: 2.7; }\n#spp-preferences .spp-custom-color {\n    display: flex; align-items: center; gap: 9px; padding-inline: 8px; min-height: 39px;\n    border: 1px solid var(--spp-border); border-radius: 9px; background: var(--spp-layer);\n}\n#spp-preferences .spp-custom-color:has([aria-invalid=\"true\"]) { border-color: var(--spp-red); }\n#spp-preferences .spp-picker { flex: none; width: 26px; height: 26px; }\n#spp-preferences .spp-picker span {\n    display: block; height: 100%; background: var(--spp-sample); border-radius: 6px;\n    border: 1px solid #81869b55;\n}\n#spp-preferences #spp-accent-hex {\n    width: 9ch !important; height: 36px; min-height: 0; padding: 0; margin: 0;\n    border: 0; outline: 0; font: 14px/1.45 ui-monospace, monospace;\n    color: var(--spp-ink); background: transparent; letter-spacing: .03em; box-shadow: none;\n}\n#spp-preferences .spp-theme-footer { display: flex; justify-content: flex-end; margin-top: 15px; }\n@media (max-width:670px) {\n    #spp-preferences .spp-pref-nav { gap: 2px; }\n    #spp-preferences .spp-pref-nav button { gap: 4px; padding-inline: 5px; }\n    #spp-preferences .spp-looks { gap: 7px; }\n    #spp-preferences .spp-sample-window { height: 58px; }\n    #spp-preferences .spp-look-body { padding: 6px 5px 8px; }\n    #spp-preferences #spp-accent-hex { font-size: 16px; }\n}\n@media (max-width:540px) {\n    #spp-preferences .spp-pref-nav button .icon { display:none; }\n    #spp-preferences .spp-scope .spp-format { width: 100%; }\n    #spp-preferences .spp-look-caption { gap: 4px; }\n    #spp-preferences .spp-custom-color { flex: auto; }\n    #spp-preferences #spp-accent-hex { flex: 1; }\n}\n@media (max-width:380px) {\n    #spp-preferences .spp-pref-side { padding-inline: 6px; }\n    #spp-preferences .spp-pref-nav button { --spp-type: 12px; padding-inline: 2px; }\n    #spp-preferences .spp-look-caption .icon { display: none; }\n    #spp-preferences .spp-look-body { font-size: 12px; }\n    #spp-preferences .spp-pref-pages { padding-inline: 13px; }\n}\n@media (max-width:540px) and (max-height:780px) {\n    #spp-preferences .spp-pref-pages:has(#spp-pref-appearance:not([hidden])) { padding-block: 10px; }\n    #spp-preferences .spp-scope { gap: 4px; }\n    #spp-preferences .spp-scope-help { font-size: 12px; margin-top: 5px; }\n    #spp-preferences #spp-theme-mode-label, #spp-preferences .spp-pref-field.spp-colors { margin-top: 10px; padding-top: 9px; }\n    #spp-preferences .spp-looks { margin-top: 6px; }\n    #spp-preferences .spp-sample-window { height: 47px; }\n    #spp-preferences .spp-look-body { gap: 5px; padding: 4px 4px 6px; }\n    #spp-preferences .spp-ink-controls { row-gap: 8px; margin-bottom: 5px; }\n    #spp-preferences .spp-theme-footer { margin-top: 8px; }\n}\n@media (forced-colors: active) {\n    #spp-preferences .spp-swatch > span { forced-color-adjust: none; }\n    #spp-preferences .spp-swatch input:checked + span, #spp-preferences .spp-look :checked + span { outline: 2px solid Highlight; }\n}";

// src/site-controls.js
// 启用规则属于当前安装的脚本。先读规则，再决定是否初始化账号、看板和编辑器。
function createSiteControls() {
    const key = 'StickersPP:site-policy:v1';
    const managed = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const modes = ['full', 'compact', 'off'];
    const labels = { full: 'sites.full', compact: 'sites.compact', off: 'sites.off', inherit: 'sites.inherit' };
    const host = () => appearanceHost();
    function read() {
        let raw;
        if (managed) raw = GM_getValue(key, null);
        else {
            const saved = localStorage.getItem(key);
            try { raw = JSON.parse(saved); }
            catch { /* 忽略损坏的本站记录，用户重新保存时再覆盖。 */ }
        }
        const sites = Object.create(null);
        if (raw?.sites && typeof raw.sites === 'object') {
            for (const [name, mode] of Object.entries(raw.sites)) {
                if (modes.includes(mode) && (managed || name === host())) sites[name] = mode;
            }
        }
        return { base: managed && modes.includes(raw?.base) ? raw.base : 'full', sites };
    }
    function load() {
        try { return read(); }
        catch { return { base: 'full', sites: Object.create(null) }; }
    }
    let policy = load(), registered = false, menuId, menuTitle, current;
    const mode = () => policy.sites[host()] || policy.base;
    const running = mode() !== 'off';
    let compact = mode() === 'compact';

    function sync() {
        policy = load();
        if (running && mode() !== 'off' && compact !== (mode() === 'compact')) {
            compact = mode() === 'compact';
            for (const state of editors) state.toolbar.syncCompact();
        }
        current?.syncPolicy();
    }
    function store(changes, view) {
        try {
            const latest = read();
            // 在刷新前保留草稿和当前工具栏，不能让收起按钮意外撤销本站的停用选择。
            if (!view && (latest.sites[host()] || latest.base) === 'off') {
                sppUi.notice('sites.refreshHint');
                return false;
            }
            if (managed && changes.base) latest.base = changes.base;
            if (changes.site === 'inherit') delete latest.sites[host()];
            else if (modes.includes(changes.site)) latest.sites[host()] = changes.site;
            if (managed) GM_setValue(key, latest);
            else localStorage.setItem(key, JSON.stringify(latest));
            sync();
            return true;
        } catch (exception) {
            if (view) view.error('error.configWrite', null, exception);
            else sppUi.failure('error.configWrite', { source: 'settings', exception });
            return false;
        }
    }
    function setCompact(value) { return store({ site: value ? 'compact' : 'full' }); }

    function open() {
        if (current?.active) return;
        sync();
        const { panel, node, label } = sppUi;
        const view = current = panel({ title: 'sites.title', kind: 'sites', symbol: 'sliders' });
        function select(name, heading, options) {
            const field = node('label', 'field');
            const control = node('select', 'site-' + name);
            for (const item of options) {
                const opt = label('option', '', labels[item]);
                opt.value = item;
                control.append(opt);
            }
            field.append(label('span', 'field-label', heading), control);
            view.body.append(field);
            return control;
        }
        const name = node('p', 'destination muted');
        name.append(label('span', '', 'sites.domain'), node('bdi', '', host()));
        view.body.append(name);
        const site = select('mode', 'sites.current', managed ? ['inherit', ...modes] : modes);
        const base = managed ? select('base', 'sites.default', modes) : null;
        const hint = node('p', 'muted site-info');
        const help = label('p', 'muted site-help', registered ? 'sites.help' : 'sites.fallback');
        view.body.append(hint, help);
        const previous = {site: policy.sites[host()] || (managed ? 'inherit' : 'full'), base: policy.base};
        site.value = previous.site;
        if (base) base.value = previous.base;
        function describe() {
            const effective = site.value === 'inherit' ? base.value : site.value;
            const status = (effective !== 'off') === running ? 'sites.currentMode' : 'sites.reload';
            hint.textContent = tr(status, { mode: tr(labels[effective]) });
        }
        view.refresh = describe;
        view.syncPolicy = () => {
            // 另一页保存时，仅更新用户尚未修改的选项。
            const next = policy.sites[host()] || (managed ? 'inherit' : 'full');
            if (site.value === previous.site) site.value = next;
            if (base && base.value === previous.base) base.value = policy.base;
            previous.site = next;
            previous.base = policy.base;
            describe();
        };
        site.addEventListener('change', describe);
        base?.addEventListener('change', describe);
        describe();
        view.onClose = () => { current = null; };
        view.cancel();
        view.accept('sites.save', () => {
            const changes = {};
            if (site.value !== previous.site) changes.site = site.value;
            if (base && base.value !== previous.base) changes.base = base.value;
            if (Object.keys(changes).length && !store(changes, view)) return;
            view.close();
            if ((mode() !== 'off') !== running) sppUi.notice('sites.refreshHint');
        });
        view.open(site);
    }
    function menu() {
        if (typeof GM_registerMenuCommand !== 'function' || window.top !== window) return;
        const title = 'Stickers PlusPlus · ' + tr('sites.title');
        if (registered && title === menuTitle) return;
        try {
            if (registered && menuId != null && typeof GM_unregisterMenuCommand === 'function') {
                GM_unregisterMenuCommand(menuId);
                registered = false;
            }
            if (registered) return;
            menuId = GM_registerMenuCommand(title, open);
            registered = true;
            menuTitle = title;
        } catch { /* 不支持菜单的管理器也可用下方快捷方式。 */ }
    }
    function register() {
        menu();
        if (managed && typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(key, (_key, _before, _after, remote) => { if (remote) sync(); });
        } else if (!managed) {
            window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
        }
        if (!registered && window.top === window) {
            window.addEventListener('keydown', e => {
                if (!e.defaultPrevented && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS') {
                    e.preventDefault();
                    open();
                }
            });
            // 手机管理器没有菜单或物理键盘时仍能恢复本站。
            if (window.location.hash === '#stickerspp-settings') open();
        }
    }
    return { running, get compact() { return compact; }, register, menu, sync, setCompact, open };
}

function saveCompactToolbar(value) {
    return siteControls.setCompact(value);
}

// src/appearance.js
// 这里的校验函数也用于脚本启动时的旧配置迁移，只依赖已初始化的默认配置。
function parseThemeColor(value) {
    if (typeof value !== 'string') return '';
    const hex = value.trim().replace(/^#/, '');
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return '';
    return '#' + (hex.length === 3 ? hex.replace(/./g, c => c + c) : hex).toUpperCase();
}
function normalizeTheme(value, fallback = defaultSConf.appearance) {
    return {
        mode: ['auto', 'light', 'dark'].includes(value?.mode) ? value.mode : fallback.mode,
        accent: parseThemeColor(value?.accent) || fallback.accent
    };
}
function normalizeSiteThemes(input, fallback) {
    const sites = Object.create(null);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return sites;
    for (const [host, value] of Object.entries(input)) {
        if (!/^(?:[a-z0-9.-]{1,253}|\[[a-f0-9:]+\])$/i.test(host) || Object.hasOwn(Object.prototype, host)) continue;
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        if (!parseThemeColor(value.accent) && !['auto','light','dark'].includes(value.mode)) continue;
        sites[host.toLowerCase()] = normalizeTheme(value, fallback);
    }
    return sites;
}

// 同一域名的不同帖子共用外观，子域名之间可以分别设置。示例页面不存储本地文件路径。
function appearanceHost() {
    return window.location.hostname.toLowerCase().replace(/\.$/, '') || 'forum.example';
}

const sppAppearance = (() => {
    const site = appearanceHost();
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    const presets = [
        ['#6745D7', 'theme.violet'], ['#33489B', 'theme.forumBlue'],
        ['#1873D8', 'theme.sky'], ['#008174', 'theme.teal'],
        ['#428238', 'theme.green'], ['#CD621A', 'theme.amber'],
        ['#C13765', 'theme.rose'], ['#576479', 'theme.graphite']
    ];
    function rgb(hex) {
        return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    }
    function mix(hex, target, ratio) {
        const into = rgb(target);
        return '#' + rgb(hex).map((v,i) => Math.round(v + (into[i] - v) * ratio).toString(16).padStart(2,'0')).join('');
    }
    function luminance(hex) {
        const [r,g,b] = rgb(hex).map(v => {
            const n = v / 255;
            return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
        });
        return .2126 * r + .7152 * g + .0722 * b;
    }
    function ink(hex) { return luminance(hex) > .179 ? '#000000' : '#FFFFFF'; }
    // 保留用户挑选的按钮颜色，独立计算按钮上的文字、次级文字、焦点环和开关。
    // 给强调文字和控件选择与最接近的底色仍有足够对比度的同色系颜色。
    function palette(theme) {
        const dark = theme.mode === 'dark' || (theme.mode === 'auto' && system?.matches);
        const main = theme.accent;
        const paper = dark ? '#222332' : '#FFFFFF';
        const layer = dark ? '#2C2E41' : '#F6F6FB';
        let wash = mix(paper, main, dark ? .24 : .10);
        // 纯白、纯黑等极端色仍需让选中背景与底板有区别。
        if (Math.abs(luminance(wash) - luminance(paper)) < (dark ? .012 : .04)) {
            wash = dark ? '#3B3D52' : '#ECEEF5';
        }
        const bg = (dark ? Math.max : Math.min)(luminance(wash), luminance(layer), luminance(paper));
        function readable(ratio, from = main) {
            for (let i = 0; i <= 100; i += 2) {
                const color = mix(from, dark ? '#FFFFFF' : '#000000', i / 100);
                const relative = (luminance(color) + .05) / (bg + .05);
                if ((dark ? relative : 1 / relative) >= ratio) return color;
            }
            return dark ? '#FFFFFF' : '#000000';
        }
        const accent = readable(4.6, dark ? mix(main, '#FFFFFF', .56) : main);
        const onMain = ink(main);
        const control = readable(3.1);
        return { mode: dark ? 'dark' : 'light', colors: {
            main, 'on-main': onMain, accent, wash, focus: control, control, 'on-control': ink(control),
            hover: mix(main, onMain === '#FFFFFF' ? '#000000' : '#FFFFFF', .13),
            'main-edge': Math.abs(luminance(main)-luminance(paper)) < .12 ? accent : 'transparent'
        } };
    }
    function selected(config = customize) {
        if (config.siteThemes && Object.hasOwn(config.siteThemes, site)) return config.siteThemes[site];
        return config.appearance || defaultSConf.appearance;
    }
    const painted = new WeakMap();
    let current = palette(selected());
    function paint(element) {
        if (!element || painted.get(element) === current) return;
        element.dataset.sppTheme = current.mode;
        for (const [name, value] of Object.entries(current.colors)) {
            element.style.setProperty('--spp-' + name, value);
        }
        painted.set(element, current);
    }
    function refresh() {
        const appearance = selected();
        const mode = appearance.mode === 'auto' ? (system?.matches ? 'dark' : 'light') : appearance.mode;
        if (current.mode === mode && current.colors.main === appearance.accent) return;
        current = palette(appearance);
        for (const state of editors) {
            paint(state.container);
            paint(state.tools);
            paint(state.extra);
        }
        paint(document.getElementById('spp-preferences'));
        document.querySelectorAll('.stickerpp-zoom-in').forEach(paint);
        sppUi.retheme();
    }
    function watch() {
        if (system?.addEventListener) system.addEventListener('change', refresh);
        else system?.addListener?.(refresh);
    }
    function save(scope, change) {
        // 以刚读到的账号配置为准，避免其它标签页新增的站点外观被旧副本覆盖。
        const latest = readConfig();
        if (configNotice) { syncSettings(); return false; }
        if (scope === 'default') {
            return saveConfig({ appearance: change ? normalizeTheme(change, latest.appearance) : { ...defaultSConf.appearance } });
        }
        const sites = { ...latest.siteThemes };
        if (change) sites[site] = normalizeTheme(change, selected(latest));
        else delete sites[site];
        return saveConfig({ siteThemes: sites });
    }
    return { site, presets, selected, paint, refresh, watch, save, ink };
})();

// src/theme-controls.js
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

// src/upload-settings.js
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

// src/preferences.js
// 每页一份共享设置，控件单独挂载到弹窗，与任何论坛表单或编辑草稿无关。
const preferencesWindow = (() => {
    let root, view, activePage, statusLabel, previewUrl, appearance, upload;
    const tabs = [
        ['general', 'prefs.general', 'sliders'],
        ['appearance', 'theme.tab', 'palette'],
        ['mascot', 'prefs.mascot', 'sticker'],
        ['upload', 'photo.settings', 'upload'],
        ['packs', 'prefs.packs', 'grid'],
        ['advanced', 'prefs.advanced', 'server']
    ];
    const find = selector => root.querySelector(selector);
    const input = key => find('#' + key + '0');
    const heading = key => `<h3 data-spp-text="${key}"></h3>`;
    function toggle(cls, key, hint = '') {
        return `<label class="spp-pref-toggle">
            <span><span data-spp-text="${key}"></span>${hint ? `<small data-spp-text="${hint}"></small>` : ''}</span>
            <input type="checkbox" role="switch" ${cls}></label>`;
    }
    function reset(key) {
        const clear = key === 'olimglists';
        return `<button class="spp-reset stickerpp-res-${key}" type="button" data-spp-title="${clear ? 'prefs.clearOnline' : 'settings.reset'}">${toolbarIcon(clear ? 'trash' : 'reset')}</button>`;
    }
    function address(key, label) {
        return `<div class="spp-pref-field"><label for="${key}0" data-spp-text="${label}"></label>
            <div class="spp-line"><input type="text" spellcheck="false" autocomplete="off" class="conftext" id="${key}0">${reset(key)}</div>
            <small role="alert" hidden></small></div>`;
    }
    function slider(key, label, maximum) {
        return `<div class="spp-pref-field"><label for="${key}0" data-spp-text="${label}"></label>
            <div class="spp-line">
                <input type="range" data-control="${key}" min="0" max="${maximum}" data-spp-title="${label}">
                <span class="spp-unit"><input type="number" min="0" step="1" class="conftext" id="${key}0"${key === 'kbopacity' ? ' max="100"' : ''}><span>%</span></span>
                ${reset(key)}
            </div><small role="alert" hidden></small></div>`;
    }
    function markup() {
        const nav = tabs.map(([name, key, symbol]) => `<button type="button" role="tab" id="spp-tab-${name}" aria-controls="spp-pref-${name}" data-page="${name}">${toolbarIcon(symbol)}<span data-spp-text="${key}"></span></button>`).join('');
        const packs = LocalRaws.map((_, i) => `<label class="spp-pack">
            <input type="checkbox" class="locbt" id="ng0${i}" value="${i}"><span></span></label>`).join('');
        return `<div class="spp-pref-side">
            <div class="spp-pref-nav" role="tablist">${nav}</div>
            <div class="spp-pref-about" data-spp-title="toolbar.version">Stickers PlusPlus<br>v${stickerBuild.version}</div>
        </div>
        <div class="spp-pref-pages">
            <section id="spp-pref-general" role="tabpanel" aria-labelledby="spp-tab-general">
                ${heading('prefs.interface')}
                <div class="spp-pref-row spp-site-row">
                    <span data-spp-text="sites.title"></span>
                    <button type="button" class="spp-action spp-site-settings">${toolbarIcon('sliders')}<span data-spp-text="sites.manage"></span></button>
                </div>
                <label class="spp-pref-row"><span data-spp-text="settings.language"></span>
                    <select class="stickerpp-language" id="stickerpp-language0">
                        <option value="auto" data-spp-text="settings.auto"></option>
                        <option value="zh-CN" lang="zh-CN">简体中文</option>
                        <option value="zh-TW" lang="zh-TW">繁體中文</option>
                        <option value="ja" lang="ja">日本語</option>
                        <option value="en" lang="en">English</option>
                    </select>
                </label>
                <div class="spp-pref-row spp-syntax">
                    <div><b id="spp-syntax-label" data-spp-text="prefs.syntax"></b><small data-spp-text="prefs.markdownHelp"></small></div>
                    <div class="spp-format" role="radiogroup" aria-labelledby="spp-syntax-label">
                        <label><input type="radio" name="spp-syntax" value="bbcode" id="spp-default-bbcode"><span>BBCode</span></label>
                        <label><input type="radio" name="spp-syntax" value="markdown" id="markdown0"><span>Markdown</span></label>
                    </div>
                </div>
                ${heading('prefs.images')}
                ${toggle('class="stickerpp-cache-use"', 'settings.cache', 'prefs.cacheHelp')}
                ${toggle('class="stickerpp-cache-warm"', 'settings.preload', 'prefs.preloadHelp')}
                <div class="spp-storage">
                    <div class="spp-pref-row">
                        <span class="stickerpp-cache-info" role="status"></span>
                        <button type="button" class="spp-action stickerpp-cache-clear" data-spp-text="settings.clearCache"></button>
                    </div>
                    <progress max="12582912" value="0" class="spp-cache-meter" data-spp-title="prefs.images"></progress>
                </div>
            </section>
            <section id="spp-pref-appearance" role="tabpanel" aria-labelledby="spp-tab-appearance" hidden>
                ${themeSettingsMarkup()}
            </section>
            <section id="spp-pref-mascot" role="tabpanel" aria-labelledby="spp-tab-mascot" hidden>
                ${heading('prefs.appearance')}
                <div class="spp-mascot-row">
                    <div class="spp-mascot-sample">
                        <img alt="" referrerpolicy="no-referrer" hidden>
                        <span data-spp-text="prefs.hidden"></span>
                        <small class="spp-preview-size"></small>
                    </div>
                    <div>${toggle('class="stickerpp-res-hidekanban"', 'prefs.showMascot')}
                        <small data-spp-text="prefs.mascotHint"></small>
                        <button type="button" class="spp-action stickerpp-res-kanbanloc" data-spp-text="settings.resetPosition"></button>
                    </div>
                </div>
                ${address('kanbanimg','settings.kanbanimg')}
                ${slider('kanbansize','settings.kanbansize',200)}
                ${slider('kbopacity','settings.kbopacity',100)}
            </section>
            <section id="spp-pref-upload" role="tabpanel" aria-labelledby="spp-tab-upload" hidden>
                ${uploadSettingsMarkup()}
            </section>
            <section id="spp-pref-packs" class="stickerpp-loc-panel" role="tabpanel" aria-labelledby="spp-tab-packs" hidden>
                <div class="spp-pref-row">${heading('packs.local')}<span class="spp-local-count"></span></div>
                <div class="stickerpp-local-packs">${packs}</div>
                <div class="spp-bulk">
                    <button type="button" class="spp-action" data-all="yes" data-spp-text="prefs.selectAll"></button>
                    <button type="button" class="spp-action" data-all="no" data-spp-text="prefs.selectNone"></button>
                </div>
                ${heading('prefs.online')}
                <div class="spp-pref-row">
                    <div class="spp-online-summary"><b class="spp-online-count"></b><small class="spp-online-names"></small></div>
                    <button class="spp-action spp-open-shop" type="button">${toolbarIcon('shop')}<span data-spp-text="shop.title"></span></button>
                </div>
                ${toggle('id="notauthed0"', 'settings.unverified')}
            </section>
            <section id="spp-pref-advanced" role="tabpanel" aria-labelledby="spp-tab-advanced" hidden>
                ${heading('prefs.services')}
                ${address('onlineraw','settings.onlineraw')}
                ${address('imgapi','settings.imgapi')}
                <div class="spp-pref-field">
                    <label for="olimglists0" data-spp-text="settings.packIds"></label>
                    <div class="spp-line"><input type="text" class="conftext" id="olimglists0" disabled autocomplete="off">
                        ${reset('olimglists')}
                        <button type="button" class="stickerpp-refresh-olimglists spp-action" data-spp-title="settings.refreshHelp" data-spp-text="settings.refresh"></button>
                    </div>
                    ${toggle('id="writeable0"', 'settings.editIds', 'settings.idWarning')}
                </div>
                <div class="spp-reset-area">
                    <span data-spp-text="prefs.resetHint"></span>
                    <button type="button" class="spp-action stickerpp-res-all" data-spp-text="settings.resetAll"></button>
                </div>
            </section>
        </div>`;
    }

    function status(key = 'prefs.auto') {
        if (!statusLabel) return;
        if (find('[aria-invalid="true"]')) key = 'prefs.failed';
        else if (onlineLoad) key = 'prefs.saving';
        statusLabel.dataset.sppText = key;
        statusLabel.textContent = tr(key);
        statusLabel.parentElement.dataset.state = key;
    }
    function switchPage(name, focus = false) {
        activePage = name;
        for (const [id] of tabs) {
            const current = id === name;
            const tab = find('#spp-tab-' + id);
            tab.setAttribute('aria-selected', String(current));
            tab.tabIndex = current ? 0 : -1;
            find('#spp-pref-' + id).hidden = !current;
            if (current && focus) tab.focus();
        }
        find('.spp-pref-pages').scrollTop = 0;
        if (name === 'general' && view) stickerImages.settings();
        if (name === 'mascot') preview();
    }
    function preview() {
        if (!view || activePage !== 'mascot') return;
        const box = find('.spp-mascot-sample');
        const img = box.querySelector('img');
        const hint = box.querySelector('span');
        const size = Number(input('kanbansize').value);
        const alpha = Number(input('kbopacity').value);
        const url = customize.kanbanimg;
        const visible = customize.showMascot !== false && url && url !== nullimg && size > 0 && alpha > 0;
        img.style.opacity = Math.min(100, Math.max(0, alpha)) / 100;
        // 预览框保持固定尺寸，标注实际应用到当前设备的宽度。
        const applied = Math.floor(size / (isKfMobile || isMobile ? 2 : 1));
        img.style.width = Math.min(100, Math.sqrt(Math.max(0, size) / 200) * 100) + '%';
        const caption = find('.spp-preview-size');
        caption.textContent = Math.max(0, Math.round(128 * applied / 100)) + ' px';
        caption.hidden = !visible;
        if (visible && previewUrl !== url) {
            previewUrl = url;
            img.src = url;
        }
        img.hidden = !visible || !img.naturalWidth;
        hint.hidden = !img.hidden;
        const key = !visible ? 'prefs.hidden' : img.complete ? 'ui.imageUnavailable' : 'ui.loading';
        hint.dataset.sppText = key;
        hint.textContent = tr(key);
    }
    function sync() {
        if (!root) return;
        appearance?.sync();
        upload?.sync();
        const visible = customize.showMascot !== false && customize.kanbanimg && customize.kanbanimg !== nullimg &&
            Number(customize.kanbansize) > 0 && Number(customize.kbopacity) > 0;
        find('.stickerpp-res-hidekanban').checked = !!visible;
        input('markdown').checked = customize.markdown;
        find('#spp-default-bbcode').checked = !customize.markdown;
        for (const range of root.querySelectorAll('[data-control]')) {
            const value = Number(input(range.dataset.control).value);
            if (range.dataset.control === 'kanbansize') range.max = Math.max(200, value);
            range.value = value;
        }
        find('.spp-local-count').textContent = customize.lcimglists.length + ' / ' + LocalRaws.length;
        find('.spp-online-count').textContent = tr('prefs.enabledCount', { count: onlineGroups.length });
        const names = find('.spp-online-names');
        names.textContent = names.title = onlineGroups.map(group => group.title || group.name).join(' · ');
        const all = root.querySelectorAll('[data-all]');
        all[0].disabled = customize.lcimglists.length === LocalRaws.length;
        all[1].disabled = customize.lcimglists.length === 0;
        preview();
    }
    function translate() {
        if (!root) return;
        translateControls(root);
        for (const checkbox of root.querySelectorAll('.locbt')) {
            const data = LocalRaws[Number(checkbox.value)];
            checkbox.nextElementSibling.textContent = data.title;
            checkbox.parentElement.title = data.desc;
        }
        for (const field of root.querySelectorAll('.conftext')) {
            const reset = field.closest('.spp-pref-field').querySelector('.spp-reset');
            reset.title = field === input('olimglists') ? tr('prefs.clearOnline') :
                tr('settings.reset') + ' · ' + field.closest('.spp-pref-field').querySelector('label').textContent;
            reset.setAttribute('aria-label', reset.title);
        }
        sync();
    }
    function saved(ok) {
        if (!ok) sync();
        status(ok ? 'prefs.saved' : 'prefs.failed');
    }
    function validate(key, value) {
        if (key === 'kbopacity') return value !== '' && Number.isFinite(+value) && +value >= 0 && +value <= 100 ? '' : 'prefs.invalidOpacity';
        if (key === 'kanbansize') return value !== '' && Number.isFinite(+value) && +value >= 0 ? '' : 'prefs.invalidSize';
        if (key === 'kanbanimg' && /^(?:data:image\/|blob:)/i.test(value)) return '';
        try {
            if (value && /^(?:https?:\/\/|\.?\.?\/)/i.test(value) && /^https?:$/.test(new URL(value, document.baseURI).protocol)) return '';
        } catch { /* 由行内提示说明。 */ }
        return key === 'kanbanimg' ? 'prefs.invalidImage' : 'error.invalidEndpoint';
    }
    function issue(field, key) {
        const message = field.closest('.spp-pref-field').querySelector('[role="alert"]');
        const copy = message.nextElementSibling;
        if (key && key !== message.dataset.sppText) {
            // 只记录错误类型，不记录用户填写的图片或 API 地址。
            const report = sppDiagnostics.record(key, 'settings');
            if (copy) sppDiagnostics.bind(copy, report);
            else message.after(sppDiagnostics.copyButton(report, { inline: true }));
        } else if (!key && copy) sppDiagnostics.bind(copy, null);
        message.hidden = !key;
        if (key) {
            message.dataset.sppText = key;
            message.textContent = tr(key);
            field.setAttribute('aria-invalid', 'true');
            field.setAttribute('aria-errormessage', message.id);
            status('prefs.failed');
        } else {
            delete message.dataset.sppText;
            message.textContent = '';
            field.removeAttribute('aria-invalid');
            field.removeAttribute('aria-errormessage');
        }
    }
    function commit(key) {
        const field = input(key);
        const value = field.value.trim();
        const problem = validate(key, value);
        issue(field, problem);
        if (problem) return;
        if (value === field.defaultValue) {
            syncSettings();
            status();
        } else saved(saveConfig({ [key]: value }));
        displaySettings([key]);
        sync();
    }
    function clearOnline() {
        cancelOnlineLoad();
        syncSettings();
        const field = input('olimglists');
        const ids = customize.olimglists.join(',');
        field.value = field.defaultValue = ids;
        status();
        if (!ids) { sppUi.notice('dialog.noOnlinePacks'); return; }
        const session = localStorage.logindata, active = accountData.active;
        const before = accountData.getItem('onlineraws');
        sppUi.ask({ title: 'prefs.clearOnline', action: 'prefs.clearOnline', message: 'prefs.confirmClearOnline',
            params: { count: customize.olimglists.length }, done() {
                syncSettings();
                if (session !== localStorage.logindata || active !== accountData.active ||
                    before !== accountData.getItem('onlineraws') || ids !== customize.olimglists.join(',')) {
                    sppUi.failure('ui.changed');
                    return;
                }
                saved(saveOnlineGroups([]));
            }
        });
    }
    async function updateOnline(force) {
        const field = input('olimglists');
        if (!field.value.trim() && field.defaultValue) { clearOnline(); return; }
        // 即使 ID 没改动也要补齐本地缺失的组。
        const pending = loadOnlineGroups(field, force);
        if (onlineLoad) status('prefs.saving');
        const ok = await pending;
        if (!onlineLoad && view) status(ok === undefined ? 'prefs.auto' : ok ? 'prefs.saved' : 'prefs.failed');
    }

    function setup() {
        if (root) return;
        root = document.createElement('div');
        root.className = 'stickerpp-conf-panel';
        root.id = 'spp-preferences';
        root.hidden = true;
        root.innerHTML = markup();
        sppAppearance.paint(root);
        appearance = bindThemeSettings(find('#spp-pref-appearance'), { status, issue, saved });
        upload = bindUploadSettings(find('#spp-pref-upload'), saved);
        document.body.append(root);
        const $root = $(root);
        find('.spp-mascot-sample img').onload = find('.spp-mascot-sample img').onerror = preview;
        for (const key of settings) {
            const field = input(key);
            field.closest('.spp-pref-field').querySelector('[role="alert"]').id = 'spp-error-' + key;
            $(field).on('input', () => {
                issue(field, '');
                status('prefs.editing');
                if (key === 'kanbansize' || key === 'kbopacity') sync();
            }).on('blur', event => {
                if (event.relatedTarget?.closest('.stickerpp-res-' + key + ', .stickerpp-res-all')) return;
                commit(key);
            });
            find('.stickerpp-res-' + key).addEventListener('click', () => {
                issue(field, '');
                if (!saveConfig({ [key]: defaultSConf[key] })) { saved(false); return; }
                displaySettings([key]);
                sync();
                status('prefs.saved');
            });
        }
        $root.on('click', '[data-page]', function () {
            switchPage(this.dataset.page);
        }).on('keydown', '[data-page]', function (event) {
            const i = tabs.findIndex(([id]) => id === activePage);
            const prev = (i + tabs.length - 1) % tabs.length, next = (i + 1) % tabs.length;
            const positions = { Home: 0, End: tabs.length - 1, ArrowUp: prev, ArrowDown: next, ArrowLeft: prev, ArrowRight: next };
            if (!Object.hasOwn(positions, event.key)) return;
            event.preventDefault();
            switchPage(tabs[positions[event.key]][0], true);
        }).on('keydown', '.conftext', function (event) {
            if (event.originalEvent?.isComposing) return;
            if (event.key === 'Enter') {
                event.preventDefault();
                this.blur();
            } else if (event.key === 'Escape' && this.value !== this.defaultValue) {
                event.preventDefault();
                event.stopPropagation();
                this.value = this.defaultValue;
                if (this !== input('olimglists')) issue(this, '');
                sync();
                status();
            }
        }).on('input change', '[data-control]', function (event) {
            const key = this.dataset.control;
            input(key).value = this.value;
            issue(input(key), '');
            if (event.type === 'change') commit(key);
            else { preview(); status('prefs.editing'); }
        }).on('change', '.stickerpp-language', function () {
            saved(saveConfig({ language: this.value }));
        }).on('change', '#markdown0, #notauthed0', function () {
            saved(saveConfig({ [this.id.slice(0, -1)]: this.checked }));
        }).on('change', '#spp-default-bbcode', function () {
            saved(saveConfig({ markdown: false }));
        }).on('change', '.stickerpp-res-hidekanban', function () {
            const changes = { showMascot: this.checked };
            if (this.checked) {
                if (!customize.kanbanimg || customize.kanbanimg === nullimg) changes.kanbanimg = defaultSConf.kanbanimg;
                if (Number(customize.kanbansize) <= 0) changes.kanbansize = defaultSConf.kanbansize;
                if (Number(customize.kbopacity) <= 0) changes.kbopacity = defaultSConf.kbopacity;
            }
            saved(saveConfig(changes));
        }).on('change', '.stickerpp-cache-use', function () {
            saved(saveConfig({ cacheImages: this.checked }));
        }).on('change', '.stickerpp-cache-warm', function () {
            saved(saveConfig({ preloadImages: this.checked }));
        }).on('click', '.stickerpp-cache-clear', function () {
            stickerImages.schedule(true);
            if (stickerCache.clear()) {
                refreshMenus(true);
                stickerImages.settings();
                sppUi.success('settings.cacheCleared');
            } else sppUi.failure('settings.cacheError', { source: 'cache' });
        }).on('change', '.locbt', function () {
            const selected = new Set(readConfig().lcimglists.map(Number));
            const index = Number(this.value);
            if (this.checked) selected.add(index);
            else selected.delete(index);
            saved(saveConfig({ lcimglists: Array.from(selected) }));
        }).on('click', '[data-all]', function () {
            saved(saveConfig({ lcimglists: this.dataset.all === 'yes' ? LocalRaws.map((_, i) => i) : [] }));
        }).on('click', '.spp-site-settings', () => siteControls.open())
        .on('click', '.spp-open-shop', () => stickerShop.open())
        .on('change', '#writeable0', function () {
            input('olimglists').disabled = !this.checked;
            if (this.checked && activePage === 'advanced' && view?.active) input('olimglists').focus();
        }).on('click', '.stickerpp-refresh-olimglists', () => updateOnline(true))
        .on('click', '.stickerpp-res-olimglists', clearOnline)
        .on('click', '.stickerpp-res-kanbanloc', () => {
            try { accountData.write({ imgmovePc: null, imgmoveMb: null }); }
            catch (exception) { sppUi.failure('error.position', { source: 'mascot', exception }); return; }
            mascot.update();
            sppUi.success('common.resT');
        }).on('click', '.stickerpp-res-all', () => {
            const session = localStorage.logindata, active = accountData.active;
            const before = accountData.getItem('StickerConf');
            sppUi.ask({ title: 'settings.resetAll', action: 'ui.resetAction', message: 'ui.resetQuestion', done() {
                if (localStorage.logindata !== session || accountData.active !== active || before !== accountData.getItem('StickerConf')) {
                    sppUi.failure('ui.changed');
                    return;
                }
                if (!saveOnlineGroups([], [], true)) { saved(false); return; }
                mascot.update();
                for (const key of settings) issue(input(key), '');
                displaySettings();
                appearance.open();
                upload.open();
                status('prefs.saved');
                sppUi.success('common.resT');
            } });
        });
        $(input('olimglists')).on('blur', event => {
            if ($(event.relatedTarget).is('.stickerpp-refresh-olimglists, .stickerpp-res-olimglists, .stickerpp-res-all')) return;
            updateOnline(false);
        });
        displaySettings();
        displayLocalGroups();
        translate();
        switchPage('general');
    }

    function open(page = 'general') {
        if (view?.active) { switchPage(page); return; }
        syncSettings();
        displaySettings();
        displayLocalGroups();
        translate();
        appearance.open();
        upload.open();
        input('writeable').checked = false;
        input('olimglists').disabled = true;
        for (const key of settings) issue(input(key), '');
        view = sppUi.panel({ title: 'toolbar.settings', kind: 'settings', symbol: 'settings' });
        view.mount(root);
        const state = sppUi.node('span', 'spp-save-indicator');
        statusLabel = sppUi.node('span');
        state.append(sppUi.icon('check'), statusLabel);
        state.setAttribute('role', 'status');
        view.actions.append(state);
        view.accept('prefs.done', () => {
            const invalid = find('[aria-invalid="true"]');
            if (invalid) {
                switchPage(invalid.closest('section').id.slice('spp-pref-'.length));
                invalid.focus();
                return;
            }
            view.close();
        });
        view.onClose = () => {
            root.hidden = true;
            root.removeAttribute('slot');
            view = statusLabel = null;
        };
        view.refresh = translate;
        status(onlineLoad ? 'prefs.saving' : 'prefs.auto');
        switchPage(page);
        view.open(find('#spp-tab-' + page));
    }
    return { setup, open, sync, translate, resetAppearance() { appearance?.open(); upload?.open(); } };
})();

// src/toolbar.js
// 菜单与编辑器一一对应。偏好设置在页面内共用一个窗口。
const toolbarIcons = new Map();
function toolbarIcon(name) {
    if (!toolbarIcons.has(name)) toolbarIcons.set(name, sppUi.icon(name).outerHTML);
    return toolbarIcons.get(name);
}
function toolButton(name, key, icon, more = false) {
    const short = { t: 'toolbar.shortUpload', i: 'toolbar.shortManage', y: 'toolbar.shortCloud', g: 'toolbar.shortPacks' }[name];
    return `<button type="button" class="spp-button stickerpp-user-${name}" data-spp-title="${key}" data-spp-value="${key}">
        ${toolbarIcon(icon)}<span class="spp-caption" data-spp-text="${key}"></span>${short ? `<span class="spp-short" data-spp-text="${short}"></span>` : ''}${more ? toolbarIcon('down') : ''}</button>`;
}

function getSubMenuHtml() {
    const links = document.createElement('div');
    const order = ['Userimg', 'Bangumi', 'Shortcut', 'Markdown', 'KfSmile', 'Kaomoji', 'Random'];
    const glyphs = { Shortcut: 'code', Userimg: 'star', Random: 'shuffle' };
    for (const key of new Set([...order, ...Object.keys(menus)])) {
        const data = menus[key];
        if (!data) continue;
        const link = document.createElement('a');
        link.className = 'stickerpp-sub-menu';
        link.href = '#';
        link.setAttribute('role', 'button');
        link.setAttribute('aria-expanded', 'false');
        link.dataset.key = key;
        link.title = data.desc || data.title;
        if (Object.hasOwn(glyphs, key)) link.append(sppUi.icon(glyphs[key]));
        link.append(sppUi.node('span', 'spp-name', data.title || key));
        links.append(link);
    }
    return links.innerHTML;
}

function toolbarMarkup(qufen) {
    return `<div class="stickerpp-menu" id="smilepndw${qufen}">
        <input type="file" class="stickerpp-user-p" id="stickerpp-user-p${qufen}" accept="image/*" hidden>
        <div class="spp-head">
            <div class="spp-actions">
                ${toolButton('t', 'toolbar.upload', 'image')}
                ${toolButton('i', 'toolbar.custom', 'sticker', true)}
                ${toolButton('y', 'toolbar.cloud', 'cloud', true)}
                ${toolButton('cfg', 'toolbar.settings', 'settings')}
                <button type="button" class="spp-compact-toggle" aria-expanded="true" aria-controls="spp-convert-${qufen}" data-spp-title="toolbar.collapseToolbar">
                    ${toolbarIcon('up')}<span data-spp-text="toolbar.collapseToolbar"></span>
                </button>
            </div>
            <div class="stickerpp-convert-controls" id="spp-convert-${qufen}">
                <div class="spp-modes" role="group" data-spp-title="toolbar.mode">
                    <button type="button" class="spp-plain" data-spp-text="toolbar.textMode" aria-pressed="true"></button>
                    <label data-spp-title="menu.markdownDesc"><input type="checkbox" class="stickerpp-md-mode" aria-label="Markdown → BBCode" id="spp-md-mode${qufen}"><span>Markdown<span class="spp-target"> → BBCode</span></span></label>
                    <label class="stickerpp-visual-label"><input type="checkbox" class="realeditclick" id="realedit${qufen}" value="realedit"><span data-spp-text="toolbar.richMode"></span></label>
                </div>
                <label class="spp-preview" data-spp-title="convert.preview"><input type="checkbox" class="stickerpp-preview-toggle" aria-labelledby="spp-preview-label-${qufen}"><span>${toolbarIcon('eye')}<span id="spp-preview-label-${qufen}" data-spp-text="toolbar.previewMode"></span></span></label>
            </div>
        </div>
        <div class="spp-rail">
            <button class="spp-arrow spp-back" type="button" data-spp-title="toolbar.previousGroups" hidden>${toolbarIcon('previous')}</button>
            <div class="stickerpp-links">${getSubMenuHtml()}</div>
            <button class="spp-arrow spp-forward" type="button" data-spp-title="toolbar.nextGroups" hidden>${toolbarIcon('next')}</button>
            ${toolButton('g','toolbar.packs','grid')}
        </div>
        <div class="spp-drawer" id="spp-drawer-${qufen}" hidden>
            <div class="spp-drawer-head">
                <strong class="spp-drawer-title" aria-live="polite"></strong>
                <span class="spp-drawer-count"></span>
                <button type="button" class="stickerpp-close-panel" data-spp-title="toolbar.closePanel">${toolbarIcon('up')}<span data-spp-text="toolbar.fold"></span></button>
            </div>
            <div class="stickerpp-diy-panel spp-tools" hidden>
                ${toolButton('c','toolbar.add','add')}
                ${toolButton('u','toolbar.edit','edit')}
                ${toolButton('r','toolbar.export','download')}
                ${toolButton('d','toolbar.delete','trash')}
                ${toolButton('diagnostics','diagnostics.title','report')}
            </div>
            <div class="stickerpp-acc-panel" hidden>
                <div class="stickerpp-account-status" role="status"></div>
                <div class="spp-tools">
                    ${toolButton('log','account.login','user')}
                    ${toolButton('reg','account.register','add')}
                    ${toolButton('img','account.bind','link')}
                    ${toolButton('ltc','account.upload','upload')}
                    ${toolButton('ctl','account.restore','download')}
                    ${toolButton('undo-restore','account.undo','reset')}
                    ${toolButton('out','account.logout','logout')}
                </div>
            </div>
            <div class="stickerpp-bqz-panel" hidden>
                <div class="spp-tools">
                    <label class="spp-find">${toolbarIcon('search')}<input type="search" form="spp-search-${qufen}" autocomplete="off" data-spp-placeholder="toolbar.searchGroups"></label>
                    ${toolButton('oln','packs.shop','shop')}
                    ${toolButton('loc','packs.local','grid')}
                    ${toolButton('raw','packs.submit','upload')}
                </div>
                <div class="spp-directory"></div>
                <p class="spp-no-groups" data-spp-text="toolbar.noGroups" hidden></p>
            </div>
        </div>
    </div>`;
}

// 用一行滚动条容纳任意数量的分组，窄屏可以直接滑动，也能从完整目录跳转。
function bindToolbar(state) {
    const { container, textArea, picker } = state;
    const $container = $(container);
    const find = selector => container.querySelector(selector);
    const drawer = find('.spp-drawer');
    const menu = find('.stickerpp-menu'), head = find('.spp-head');
    const compactToggle = find('.spp-compact-toggle');
    const strip = find('.stickerpp-links');
    const rail = find('.spp-rail');
    const back = find('.spp-back'), forward = find('.spp-forward');
    const directory = find('.spp-directory'), search = find('.spp-find input');
    const sections = [
        ['i', '.stickerpp-diy-panel', 'toolbar.custom'],
        ['y', '.stickerpp-acc-panel', 'toolbar.cloud'],
        ['g', '.stickerpp-bqz-panel', 'toolbar.packs']
    ].map(([key, selector, title]) => ({
        button: find('.stickerpp-user-' + key), panel: find(selector), title
    }));
    let active, observer;
    function edges() {
        // 箭头占用的宽度也计入可用空间，避免临界宽度来回显示或隐藏。
        const full = strip.clientWidth + back.offsetWidth + forward.offsetWidth;
        const overflow = full > 0 && strip.scrollWidth > full + 1;
        back.hidden = forward.hidden = !overflow;
        back.disabled = strip.scrollLeft <= 1;
        forward.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
        strip.classList.toggle('spp-more-left', overflow && !back.disabled);
        strip.classList.toggle('spp-more-right', overflow && !forward.disabled);
    }
    function reveal(link) {
        if (!link || !strip.clientWidth) return;
        const r = link.getBoundingClientRect(), bounds = strip.getBoundingClientRect();
        if (r.left < bounds.left) strip.scrollLeft += r.left - bounds.left - 4;
        else if (r.right > bounds.right) strip.scrollLeft += r.right - bounds.right + 4;
        edges();
    }
    function move(direction) {
        // 分组名的宽度随语言变化。翻页时从未完整展示的分组开始，避免留下半个名称。
        const bounds = strip.getBoundingClientRect();
        let item = direction > 0 ? strip.firstElementChild : strip.lastElementChild;
        if (direction > 0) {
            while (item && item.getBoundingClientRect().right <= bounds.right - 2) item = item.nextElementSibling;
        } else {
            while (item && item.getBoundingClientRect().left >= bounds.left + 2) item = item.previousElementSibling;
            if (item) {
                const limit = item.getBoundingClientRect().right - strip.clientWidth + 6;
                while (item.previousElementSibling && item.previousElementSibling.getBoundingClientRect().left >= limit) {
                    item = item.previousElementSibling;
                }
            }
        }
        const shift = item ? item.getBoundingClientRect().left - bounds.left - 3 : 0;
        strip.scrollLeft += direction * shift > 1 ? shift : direction * strip.clientWidth;
        edges();
    }
    back.addEventListener('click', () => move(-1));
    forward.addEventListener('click', () => move(1));
    strip.addEventListener('scroll', edges, { passive: true });
    strip.addEventListener('keydown', event => {
        const link = event.target.closest('a');
        if (!link) return;
        const targets = { ArrowLeft: link.previousElementSibling, ArrowRight: link.nextElementSibling,
            Home: strip.firstElementChild, End: strip.lastElementChild };
        if (event.key === ' ') { event.preventDefault(); link.click(); }
        else if (Object.hasOwn(targets, event.key)) {
            event.preventDefault();
            const next = targets[event.key];
            next?.focus({ preventScroll: true });
            reveal(next);
        }
    });

    function showDirectory() {
        const frag = document.createDocumentFragment();
        for (const link of strip.children) {
            const item = sppUi.node('button', 'spp-jump', link.textContent);
            item.type = 'button';
            item.dataset.group = link.dataset.key;
            item.title = link.title;
            frag.append(item);
        }
        directory.replaceChildren(frag);
        filter();
    }
    function filter() {
        const term = search.value.trim().normalize('NFKC').toLowerCase();
        let found = 0;
        for (const item of directory.children) {
            const data = menus[item.dataset.group];
            const haystack = [data.title, data.desc, data.group?.id].join(' ').normalize('NFKC').toLowerCase();
            item.hidden = !haystack.includes(term);
            if (!item.hidden) found++;
        }
        find('.spp-no-groups').hidden = found !== 0;
    }
    function jump(item) {
        if (!item) return;
        const link = Array.from(strip.children).find(el => el.dataset.key === item.dataset.group);
        if (!link) return;
        link.focus({ preventScroll: true });
        link.click();
    }
    directory.addEventListener('click', event => jump(event.target.closest('.spp-jump')));
    search.addEventListener('input', filter);
    search.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            jump(directory.querySelector('button:not([hidden])'));
        }
    });

    function collapse(focus = false) {
        const previous = active;
        if (previous) {
            previous.button.setAttribute('aria-expanded', 'false');
            previous.button.classList.remove('stickerpp-sub-menu-active');
        }
        active = null;
        drawer.hidden = true;
        for (const section of sections) section.panel.hidden = true;
        stickerImages.hidePanels($container);
        if (focus) previous?.button.focus({ preventScroll: true });
    }
    function caption() {
        if (!active) return;
        const data = menus[active.key];
        find('.spp-drawer-title').textContent = active.title ? tr(active.title) : data.title;
        const number = active.panel.classList.contains('spp-empty') ? 0 : active.panel.children.length;
        find('.spp-drawer-count').textContent = active.key && data.datatype !== 'plain' ? tr('shop.count', { count: number }) : '';
    }
    function select(button) {
        button.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-controls', drawer.id);
        button.classList.add('stickerpp-sub-menu-active');
    }
    function show(entry) {
        const closing = active?.button === entry.button && active.panel.isConnected;
        collapse();
        if (closing) return;
        active = entry;
        drawer.hidden = false;
        select(entry.button);
        entry.panel.hidden = false;
        if (entry.key) {
            if (!entry.panel.isConnected) drawer.append(entry.panel);
            entry.panel.style.display = 'block';
            stickerImages.observe(entry.panel);
            reveal(entry.button);
            if (entry.key === 'KfSmile' || LocalRaws.includes(menus[entry.key]?.group)) {
                try { localStorage.setItem('StickerPP:lastGroup', entry.key); } catch { /* 预加载偏好不影响插入。 */ }
            }
        } else if (entry.panel.contains(search)) {
            search.value = '';
            showDirectory();
        }
        caption();
    }
    for (const section of sections) {
        section.button.setAttribute('aria-expanded', 'false');
        section.button.setAttribute('aria-controls', drawer.id);
        section.button.addEventListener('click', event => {
            show(section);
            // 键盘和鼠标可以立即输入。触屏用户先看目录，点搜索框再唤起软键盘。
            if (active === section && section.panel.contains(search) &&
                (!event.detail || window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)) {
                search.focus({ preventScroll: true });
            }
        });
    }
    find('.stickerpp-close-panel').addEventListener('click', () => collapse(true));
    strip.addEventListener('click', event => {
        const button = event.target.closest('.stickerpp-sub-menu');
        if (!button) return;
        event.preventDefault();
        const key = button.dataset.key;
        if (!menus[key]) return;
        const old = Array.from(drawer.querySelectorAll('.stickerpp-smile-panel')).find(el => el.dataset.key === key);
        show({ key, button, panel: old || createSmilePanel(key) });
    });
    function escape(event) {
        if (event.key !== 'Escape' || event.isComposing || !active || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.target === search && search.value) {
            search.value = '';
            filter();
        } else collapse(find('.stickerpp-menu').contains(event.target));
    }
    container.addEventListener('keydown', escape);
    textArea.addEventListener('keydown', escape);
    state.tools.addEventListener('keydown', escape);

    function refresh() {
        if (active?.key && (!active.panel.isConnected || !active.button.isConnected)) {
            const key = active.key;
            const button = Array.from(strip.children).find(el => el.dataset.key === key);
            if (button && active.panel.isConnected) {
                active.button = button;
                select(button);
            } else {
                collapse();
                if (button && key === 'Userimg') show({ key, button, panel: createSmilePanel(key) });
            }
        }
        if (active?.panel.contains(search)) showDirectory();
        caption();
        edges();
        if (active?.key) reveal(active.button);
    }
    // 复用分组栏，避免重复控件或中断编辑器。折叠只改变排版，不切换发帖模式。
    function syncCompact() {
        const compact = siteControls.compact;
        if (menu.classList.contains('spp-compact') === compact) return;
        const focus = document.activeElement;
        if (compact) {
            collapse();
            head.prepend(rail);
            strip.scrollLeft = 0;
        } else head.after(rail);
        menu.classList.toggle('spp-compact', compact);
        compactToggle.setAttribute('aria-expanded', String(!compact));
        const key = compact ? 'toolbar.expandToolbar' : 'toolbar.collapseToolbar';
        compactToggle.dataset.sppTitle = compactToggle.querySelector('[data-spp-text]').dataset.sppText = key;
        translateControls(compactToggle);
        compactToggle.removeAttribute('lang'); // 继承工具栏语言，便于打开设置后即时切换。
        edges();
        if (rail.contains(focus)) {
            focus.focus({ preventScroll: true });
            if (strip.contains(focus)) reveal(focus);
        } else if (compact && (drawer.contains(focus) || find('.stickerpp-convert-controls').contains(focus))) {
            compactToggle.focus({ preventScroll: true });
        }
        if (active?.key) reveal(active.button);
    }
    compactToggle.addEventListener('click', () => saveCompactToolbar(!menu.classList.contains('spp-compact')));
    function mount() {
        syncCompact();
        if (typeof ResizeObserver === 'function') {
            observer = new ResizeObserver(edges);
            observer.observe(rail);
        } else window.addEventListener('resize', edges);
        refresh();
    }
    function unmount() {
        observer?.disconnect();
        window.removeEventListener('resize', edges);
        collapse();
    }
    state.toolbar = { mount, unmount, refresh, syncCompact };

    // 开始写正文时收起管理面板，贴纸面板可留着连续插入。
    function closeTools() { if (active?.title) collapse(); }
    textArea.addEventListener('focus', closeTools);
    state.editor.addEventListener('focus', closeTools);
    state.tools.addEventListener('focusin', closeTools);
    find('.stickerpp-convert-controls').addEventListener('click', closeTools, true);
    find('.spp-plain').addEventListener('click', () => {
        if (state.markdown && !setMarkdown(state, false)) return;
        if (state.visual) {
            setVisual(state, false);
            saveConfig({ realedit: false });
        }
        textArea.focus({ preventScroll: true });
    });

    $container.on('click', '.stickerpp-tile, .stickerpp-smile-text', function (e) {
        e.preventDefault();
        if (this.dataset.state === 'error') { stickerImages.retry(this); return; }
        if (this.dataset.state && this.dataset.state !== 'ready') return;
        const item = this.querySelector('img') || this;
        const group = this.closest('.stickerpp-smile-panel')?.dataset.key;
        insertSticker(state, item.dataset.src, item.dataset.code, null, group);
        if (!state.frame && !state.visual) {
            const target = state.markdown ? state.source : textArea;
            if (/(Mobile|MIDP)/i.test(navigator.userAgent)) target.blur(); else target.focus();
        }
    }).on(window.PointerEvent ? 'pointerenter' : 'mouseenter', '.stickerpp-smile', function (event) {
        $('.stickerpp-zoom-in').remove();
        // 部分手机在点击后会合成鼠标悬停，但不会触发离开事件，放大图会一直挡住工具栏。
        const pointer = event.originalEvent;
        if (pointer?.pointerType === 'touch' || pointer?.sourceCapabilities?.firesTouchEvents ||
            window.matchMedia?.('(any-hover: none)').matches) return;
        showZoomInImage($(this));
    }).on(window.PointerEvent ? 'pointerleave' : 'mouseleave', '.stickerpp-smile', function () {
        $('.stickerpp-zoom-in').remove();
    }).on('change', '.stickerpp-user-p', function (e) {
        if (this.files[0]) receiveImage(this.files[0], state, 'pick');
        this.value = '';
    }).on('click', '.stickerpp-user-t', function (e) {
        e.preventDefault(); picker.click();
    }).on('click', '.stickerpp-user-c, .spp-add-empty', function (e) {
        e.preventDefault(); stickerLibrary.add();
    }).on('click', '.stickerpp-user-r', function (e) {
        e.preventDefault(); stickerLibrary.exportList();
    }).on('click', '.stickerpp-user-u', function (e) {
        e.preventDefault(); stickerLibrary.edit();
    }).on('click', '.stickerpp-user-d', function (e) {
        e.preventDefault(); stickerLibrary.remove();
    }).on('click', '.stickerpp-user-ctl', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { ctlfunc() }
        else { sppUi.notice('common.notokenT') };
    }).on('click', '.stickerpp-user-undo-restore', function (e) {
        e.preventDefault();
        undoStickerRestore();
    }).on('click', '.stickerpp-user-ltc', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { ltcfunc() }
        else { sppUi.notice('common.notokenT') };
    }).on('click', '.stickerpp-user-log', function (e) {
        e.preventDefault();
        if (localStorage.logindata == null) { accountDialogs.login() }
        else { sppUi.notice('account.alreadySignedIn') };
    }).on('click', '.stickerpp-user-img', function (e) {
        e.preventDefault();
        if (localStorage.logindata != null) { accountDialogs.checkLink() }
        else { sppUi.notice('account.linkSignIn') }
    }).on('click', '.stickerpp-user-reg', function (e) {
        e.preventDefault();
        if (localStorage.logindata == null) { accountDialogs.register() }
        else { sppUi.notice('account.switch'); }
    }).on('click', '.stickerpp-user-out', function (e) {
        e.preventDefault();
        accountDialogs.logout();
    }).on('click', '.stickerpp-user-loc', function (e) {
        e.preventDefault();
        preferencesWindow.open('packs');
    }).on('click', '.stickerpp-user-oln', function (e) {
        e.preventDefault();
        stickerShop.open();
    }).on('click', '.stickerpp-user-raw', function (e) {
        e.preventDefault(); stickerShop.submit();
    }).on('click', '.stickerpp-user-diagnostics', function (e) {
        e.preventDefault();
        sppDiagnostics.open();
    }).on('click', '.stickerpp-user-cfg', function (e) {
        e.preventDefault();
        preferencesWindow.open();
    }).on('click', '.realeditclick', function (e) {
        if (state.frame) {
            state.toggle.checked = false;
            sppUi.notice('editor.native');
            return;
        }
        if (setVisual(state, e.target.checked)) saveConfig({ realedit: state.visual });
    }).on('blur', '.StickerPPHtmlEditer', () => syncVisual(state));
}

function createContainer(textArea, qufen) {
    const $container = $(`<div class="stickerpp-container">
     ${toolbarMarkup(qufen)}
     <div class="StickerPPHtmlEditerP" id="Htmlediterpannel${qufen}" style="display:none" >
     <div class="StickerPPHtmlediterF" id="Htmlediter${qufen}">
         <button type="button" class="Heditm" data-edit="undo" data-spp-title="editor.undo">${toolbarIcon('undo')}</button>
         <button type="button" class="Heditm" data-edit="redo" data-spp-title="editor.redo">${toolbarIcon('redo')}</button>
         <button type="button" class="Heditms" data-edit="link" data-spp-title="editor.link">${toolbarIcon('link')}</button>
         <button type="button" class="Heditms" data-edit="image" data-spp-title="editor.image">${toolbarIcon('image')}</button>
         <button type="button" class="Heditms" data-edit="audio" data-spp-title="editor.audio">${toolbarIcon('music')}</button>
         <button type="button" class="Heditms" data-edit="video" data-spp-title="editor.video">${toolbarIcon('video')}</button>
         <button type="button" class="Heditm" data-edit="quote" data-spp-title="editor.quote">${toolbarIcon('quote')}</button>
         <button type="button" class="Heditm" data-edit="code" data-spp-title="editor.code" >${toolbarIcon('code')}</button>
         <button type="button" class="Heditm" data-edit="hide" data-spp-title="editor.hide">${toolbarIcon('lock')}</button>
         <button type="button" class="Heditm" data-edit="sell" data-spp-title="editor.sell">${toolbarIcon('coin')}</button>
         <button type="button" class="Heditm" data-edit="bold" data-spp-title="editor.bold"><b>B</b></button>
         <button type="button" class="Heditm" data-edit="italic" data-spp-title="editor.italic"><i><b>I</b></i></button>
         <button type="button" class="Heditm" data-edit="underline" data-spp-title="editor.underline"><u><b>U</b></u></button>
         <button type="button" class="Heditm" data-edit="strikeThrough" data-spp-title="editor.strike"><s><b>A</b></s></button>
         <button type="button" class="Heditm" data-edit="hr" data-spp-title="editor.hr" ><b>―</b></button>
         <label class="spp-color-tool" data-spp-title="editor.color"><b aria-hidden="true">A</b>
             <input class="Heditms" type="color" data-edit="foreColor" data-spp-title="editor.color"></label>
         <label class="spp-color-tool" data-spp-title="editor.highlight">${toolbarIcon('highlighter')}
             <input class="Heditms" type="color" value="#ffdf70" data-edit="backColor" data-spp-title="editor.highlight"></label>
         <button type="button" class="Heditm" data-edit="justifyLeft" data-spp-title="editor.left">${toolbarIcon('alignLeft')}</button>
         <button type="button" class="Heditm" data-edit="justifyCenter" data-spp-title="editor.center">${toolbarIcon('alignCenter')}</button>
         <button type="button" class="Heditm" data-edit="justifyRight" data-spp-title="editor.right">${toolbarIcon('alignRight')}</button>
         <button type="button" class="Heditm" data-edit="Subscript" data-spp-title="editor.sub">X<sub>2</sub></button>
         <button type="button" class="Heditm" data-edit="Superscript" data-spp-title="editor.sup">X<sup>2</sup></button>
         <span data-spp-title="editor.size">
         <button type="button" class="Heditm" data-edit="fontSize:1" data-spp-title="editor.sizeSmall">S</button>
         <button type="button" class="Heditm" data-edit="fontSize:3" data-spp-title="editor.sizeMedium">M</button>
         <button type="button" class="Heditm" data-edit="fontSize:5" data-spp-title="editor.sizeLarge">L</button>
         <button type="button" class="Heditm" data-edit="fontSize:7" data-spp-title="editor.sizeXL"><b>XL</b></button>
       </span>
         <button type="button" class="Heditm" data-edit="removeFormat" data-spp-title="editor.clear">${toolbarIcon('erase')}</button>
     </div>
     <div class="StickerPPHtmlEditer" id="Htmleditarea${qufen}" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="false" ></div>
     </div>
    </div>`).insertBefore(textArea);
    translateControls($container[0]);
    const state = {
        textArea, container: $container[0], picker: $container.find('.stickerpp-user-p')[0],
        singleLine: textArea.localName === 'input',
        frame: null, visual: false,
        editor: $container.find('.StickerPPHtmlEditer')[0],
        panel: $container.find('.StickerPPHtmlEditerP')[0],
        toggle: $container.find('.realeditclick')[0]
    };
    if (state.singleLine) {
        const modes = state.container.querySelector('.spp-modes');
        // 单行 input 会静默丢弃换行，避免给它启用多行编辑和自动转换。
        modes.hidden = true;
        modes.before(sppUi.label('span', 'spp-quick-label', 'toolbar.singleReply'));
    }
    bindComposer($container, state);
    bindToolbar(state);
    return state;
}

// END GENERATED TOOLBAR


// BEGIN GENERATED DIALOGS — npm run build:editor

const stickerBuild = {"version":"2.3.1"};

const stickerDialogCss = "/* 只在插件的 Shadow DOM 内生效。固定标题与操作区，中间内容单独滚动。 */\n.modal, .notices {\n    color-scheme: light;\n    --paper: #fff;\n    --surface: #f6f6fb;\n    --wash: var(--spp-wash);\n    --ink: #25233b;\n    --secondary: #66667c;\n    --line: #e3e2ed;\n    --primary: var(--spp-accent);\n    --action: var(--spp-main);\n    --hover: var(--spp-hover);\n    --focus: var(--spp-focus);\n    --success: #12684c;\n    --success-bg: #ddf7ed;\n    --red: #b03048;\n    --red-bg: #ffedf1;\n    --shade: #2019421c;\n    font: 400 14px/1.55 system-ui, -apple-system, \"Segoe UI\", \"Microsoft YaHei\", \"PingFang SC\", \"Yu Gothic UI\", sans-serif;\n    font-variant-numeric: tabular-nums;\n    letter-spacing: normal;\n    color: var(--ink);\n    text-align: start;\n    direction: ltr;\n    overflow-wrap: anywhere;\n    -webkit-text-size-adjust: 100%;\n}\n:host([data-spp-theme=\"dark\"]) :is(.modal,.notices) {\n    color-scheme: dark;\n    --paper: #222332;\n    --surface: #2c2e41;\n    --ink: #f5f4ff;\n    --secondary: #babcd1;\n    --line: #3e4155;\n    --success: #82f2ca;\n    --success-bg: #163e38;\n    --red: #ff9aae;\n    --red-bg: #502938;\n    --shade: #07061366;\n}\n*, *::before, *::after { box-sizing: border-box; }\n[hidden], .modal:not([open]), .actions:empty, .notices:empty { display: none !important; }\nh2, h3, h4, p, dl, dd, pre { margin: 0; }\nbutton, input, textarea { font: inherit; letter-spacing: inherit; color: inherit; margin: 0; }\nbutton { appearance: none; border: 0; background: transparent; padding: 0; }\nbutton, summary, a { -webkit-tap-highlight-color: transparent; cursor: pointer; touch-action: manipulation; }\nbutton:disabled { opacity: .5; cursor: default; }\na { color: var(--primary); text-decoration: none; }\na:hover { text-decoration: underline; }\n:focus-visible:not(.modal) { outline: 2px solid var(--focus); outline-offset: 2px; }\n.modal:focus { outline: none; }\n.modal {\n    position: fixed; inset: 0; padding: 0; margin: auto;\n    width: min(448px, calc(100vw - 28px)); max-width: none; min-width: 0;\n    height: fit-content; max-height: none; background: transparent;\n    overflow: visible; border: 0; border-radius: 22px;\n    box-shadow: 0 24px 90px #130c343d, 0 2px 10px #130c3412;\n    z-index: 2147483647;\n}\n.modal::backdrop, .shade {\n    background: rgb(20 18 45 / 42%);\n    backdrop-filter: blur(4px);\n}\n.modal[data-kind=\"detail\"]::backdrop, .modal[data-kind=\"confirm\"]::backdrop { backdrop-filter: blur(2px); }\n.shade { position: fixed; inset: 0; z-index: 2147483647; }\n.sheet {\n    display: flex; flex-direction: column; overflow: hidden; min-width: 0;\n    max-height: calc(100vh - 36px); max-height: calc(100dvh - 36px);\n    background: var(--paper); border: 1px solid var(--line); border-radius: inherit;\n}\n.heading, .actions {\n    display: flex; align-items: center; gap: 10px; padding: 20px 24px; flex: none;\n}\n.heading { padding-bottom: 15px; }\n.heading h2 { flex: 1; font-size: 19px; line-height: 1.35; font-weight: 700; letter-spacing: -.02em; text-wrap: balance; }\n.icon { display: inline-flex; width: 18px; height: 18px; flex: none; align-items: center; justify-content:center; }\n.icon svg { display: block; width: 100%; height: 100%; }\n.mark {\n    display: grid; place-items: center; width: 38px; height: 38px;\n    background: var(--wash); border-radius: 13px; color: var(--primary); flex: none;\n}\n.mark .icon { width: 22px; height: 22px; }\n.danger .mark { background: var(--red-bg); color: var(--red); }\n.body { padding: 5px 24px 6px; overflow: auto; min-height: 0; overscroll-behavior: contain; scrollbar-width: thin; }\n.message { font-size: 15px; line-height: 1.7; white-space: pre-line; }\n.muted { color: var(--secondary); font-size: 13px; }\n.actions { justify-content: flex-end; flex-wrap: wrap; }\n.actions .switch-login { margin-inline-end: auto; }\n.body .signup-success { background: var(--success-bg); color: var(--success); padding: 10px 12px; border-radius: 10px; margin-bottom: 12px; }\n.button {\n    display: inline-flex; justify-content: center; align-items: center; flex: none; gap: 6px;\n    padding: 9px 16px; min-height: 40px; max-width: 100%;\n    line-height: 1.35; background: var(--paper); color: var(--ink);\n    border: 1px solid var(--line); border-radius: 11px; font-size: 14px; font-weight: 600;\n    transition: background .15s ease, color .15s ease, border-color .15s ease;\n}\n.button:hover:enabled { background: var(--surface); }\n.quiet { border-color: transparent; background: transparent; color: var(--secondary); }\n.square { padding: 6px; width: 36px; min-height: 36px; }\n.square .icon { width: 20px; height: 20px; }\n.primary { color: var(--spp-on-main); background: var(--action); border-color: var(--spp-main-edge); }\n.primary:hover:enabled { background: var(--hover); }\n.destructive { color: white; background: #c2334c; border-color: transparent; }\n.destructive:hover:enabled { background: #ac243c; }\n.soft { border-color: transparent; color: var(--primary); background: var(--wash); }\n.soft:hover:enabled { background: color-mix(in srgb, var(--primary) 16%, var(--paper)); }\n.danger-link { color: var(--red); margin-inline-end: auto; padding-inline: 4px; }\n.danger-link:hover:enabled { background: var(--red-bg); }\n.modal[aria-busy=\"true\"] .actions [data-action=\"accept\"] { opacity: .8; }\n.modal[aria-busy=\"true\"] .actions [data-action=\"accept\"]::before,\n.archive-form[aria-busy=\"true\"] button[type=\"submit\"]::before {\n    content: \"\"; width: 15px; height: 15px; border: 2px solid; border-right-color: transparent;\n    border-radius: 50%; animation: spin .8s linear infinite;\n}\n@keyframes spin { to { transform: rotate(360deg); } }\n.field { display: grid; gap: 6px; margin-bottom: 14px; min-width: 0; }\n.field select {\n    display: block; width: 100%; min-width: 0; font: inherit; color: var(--ink);\n    background: var(--surface); border: 1px solid var(--line); border-radius: 9px; padding: 10px;\n}\n.site-info { color: var(--primary); font-weight: 600; margin-bottom: 8px; }\n@media (max-width: 540px) { .field select { font-size: 16px; } }\n.field:last-child { margin-bottom: 0; }\n.field-label { font-weight: 600; }\n.field input, .field textarea, .search {\n    width: 100%; min-width: 0; padding: 10px 12px; border-radius: 10px;\n    background: var(--surface); border: 1px solid var(--line); color: var(--ink);\n    caret-color: var(--primary);\n}\n.field textarea { resize: vertical; min-height: 84px; height: 140px; max-height: 42vh; }\n.field .muted { font-size: 12px; }\n.field :is(input, textarea, select):focus, .search:focus-within {\n    outline: 0; background: var(--paper); border-color: var(--focus);\n    box-shadow: 0 0 0 3px var(--wash);\n}\n.field [aria-invalid=\"true\"] { border-color: var(--red); }\n::placeholder { color: var(--secondary); opacity: .85; }\n.option { display: flex; gap: 9px; align-items: flex-start; cursor: pointer; }\n.message + .option { margin-top: 12px; color: var(--secondary); }\n.destination { display: flex; align-items: baseline; flex-wrap: wrap; gap: 3px 8px; margin: 0 0 16px; }\n.destination bdi { font-size: 13px; font-weight: 600; color: var(--ink); }\n.pending { display: none; }\n[aria-busy=\"true\"] .pending { display: block; }\n.option input { width: 16px; height: 16px; margin-top: 3px; flex: none; accent-color: var(--primary); }\n.error-feedback {\n    margin: 10px 24px 0; border-radius: 12px; padding: 9px 12px; background: var(--red-bg);\n    color: var(--red); font-size: 13px; max-height: 30vh; overflow: auto; flex: none;\n    display: flex; align-items: center; flex-wrap: wrap; gap: 2px 10px;\n}\n.error-box { flex: 1 1 190px; }\n.error-feedback .copy-log, .notice .copy-log {\n    min-height: 32px; padding: 5px 7px; font-size: 13px; margin-inline-start: auto;\n    background: transparent; color: var(--primary); border-color: transparent;\n}\n.error-feedback .copy-log { color: inherit; }\n.error-feedback .copy-log:hover:enabled { background: var(--paper); }\n.error-feedback .copy-log .icon, .notice .copy-log .icon { width: 15px; height: 15px; }\n.copy-log.copied, .copy-log.copied:hover:enabled { color: var(--success); background: var(--success-bg); }\n.error-actions { display: flex; gap: 9px; justify-content: center; flex-wrap: wrap; }\n.modal[data-kind=\"diagnostics\"] { width: min(564px, calc(100vw - 24px)); }\n.log-picker {\n    width: 100%; min-width: 0; text-overflow: ellipsis;\n    padding: 10px 8px; color: var(--ink); background: var(--surface);\n    border: 1px solid var(--line); border-radius: 10px; font: inherit;\n}\n.field .log-preview {\n    font: 13px/1.5 ui-monospace, \"Cascadia Mono\", Consolas, monospace;\n    height: clamp(132px, 38vh, 350px); white-space: pre-wrap; overflow-wrap: anywhere;\n    resize: vertical; user-select: text;\n}\n.log-help { margin: 4px 0 14px; }\n.log-manual { font-size: 13px; padding: 8px 12px; border-radius: 10px; background: var(--wash); color: var(--primary); }\n.log-preview[readonly] { margin: 0; }\n.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }\n.notices {\n    position: fixed; inset: auto 0 max(24px, env(safe-area-inset-bottom)) 0; z-index: 2147483647;\n    display: grid; gap: 8px; justify-items: center; pointer-events: none;\n    margin: auto; width: min(450px, calc(100% - 28px));\n}\n.modal > .notices { position: absolute; bottom: 70px; }\n.notice {\n    pointer-events: auto; display: flex; align-items: center; gap: 10px;\n    max-width: 100%; padding: 9px 10px 9px 16px; border-radius: 16px;\n    background: var(--paper); color: var(--ink); border: 1px solid var(--line);\n    box-shadow: 0 6px 32px var(--shade), 0 1px 3px var(--shade);\n}\n.notice-text { display: block; line-height: 1.6; white-space: pre-line; max-height: 25vh; overflow: auto; }\n.notice > .icon { color: var(--primary); }\n.notice.error > .icon { color: var(--red); }\n.notice.success > .icon { color: var(--success); border: 2px solid; border-radius: 50%; }\n.notice .square { width: 30px; min-height: 30px; }\n.notice .square .icon { width: 16px; height: 16px; }\n.notice.with-log { display:grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 2px 10px; }\n.notice .copy-log { grid-column: 2 / 4; }\n\n/* 个性设置始终保持导航、滚动区和保存状态可用。 */\n.modal[data-kind=\"settings\"] { width: min(804px,calc(100vw - 28px)); }\n.modal[data-kind=\"settings\"] .sheet { height: min(624px,calc(100vh - 38px)); height: min(624px,calc(100dvh - 38px)); }\n[data-kind=\"settings\"] .heading { border-bottom: 1px solid var(--line); padding-block: 15px; }\n[data-kind=\"settings\"] .body { display: flex; flex: 1; padding: 0; overflow: hidden; }\n[data-kind=\"settings\"] slot { display: contents; }\n[data-kind=\"settings\"] .actions { padding-block: 12px; border-top: 1px solid var(--line); }\n[data-kind=\"settings\"] .actions .primary { min-width: 92px; }\n.spp-save-indicator { display: flex; align-items: center; gap: 7px; margin-right: auto; color: var(--secondary); font-size: 13px; }\n.spp-save-indicator .icon { color: var(--success); width: 16px; height: 16px; }\n.spp-save-indicator[data-state=\"prefs.failed\"] { color: var(--red); }\n.spp-save-indicator:not([data-state=\"prefs.saved\"]):not([data-state=\"prefs.auto\"]) .icon { display: none; }\n@media (max-width: 540px) {\n    .modal[data-kind=\"settings\"] { width: calc(100vw - 16px); }\n    .modal[data-kind=\"settings\"] .sheet { height: min(760px,calc(100vh - 18px)); height: min(760px,calc(100dvh - 18px)); }\n}\n@media (max-height: 500px) {\n    .modal[data-kind=\"settings\"] .sheet { height: calc(100dvh - 14px); }\n    .modal[data-kind=\"settings\"] :is(.heading,.actions) { padding-block: 6px; }\n}\n\n/* 商店 */\n.modal[data-kind=\"shop\"] { width: min(930px, calc(100vw - 40px)); }\n[data-kind=\"shop\"] .sheet { height: min(838px, calc(100vh - 52px)); height: min(838px, calc(100dvh - 52px)); }\n[data-kind=\"shop\"] .heading { padding: 21px 24px 10px; gap: 13px; }\n[data-kind=\"shop\"] h2 { font-size: 22px; }\n[data-kind=\"shop\"] .mark {\n    width: 41px; height: 41px; background: var(--action); color: var(--spp-on-main); transform: rotate(-7deg);\n    border-radius: 15px; box-shadow: inset 0 -3px #0002;\n}\n[data-kind=\"shop\"] .mark .icon { width: 26px; height: 26px; }\n.contribute { min-height: 36px; padding: 8px 13px; font-size: 13px; }\n.contribute .icon { width: 16px; height: 16px; }\n.shop-tools {\n    display: flex; align-items: flex-end; justify-content: space-between;\n    gap: 16px; padding: 0 24px; border-bottom: 1px solid var(--line);\n}\n.filters { display: inline-flex; gap: 24px; }\n.filter {\n    padding: 12px 1px 13px; min-height: 52px; color: var(--secondary);\n    border: none; border-radius: 0; background: transparent; position: relative;\n}\n.filter[aria-pressed=\"true\"], .filter:hover:enabled { color: var(--primary); background: transparent; }\n.filter[aria-pressed=\"true\"]::after {\n    content: \"\"; position: absolute; inset: auto 0 -1px; height: 3px;\n    background: var(--primary); border-radius: 3px 3px 0 0;\n}\n.counter { font-size: 12px; padding: 2px 7px; background: var(--surface); border-radius: 10px; }\n.filter[aria-pressed=\"true\"] .counter { background: var(--wash); }\n.search { width: min(48%, 258px); display: flex; align-items: center; gap: 8px; margin: 4px 0 11px; padding: 8px 11px; }\n.search .icon { width: 16px; height: 16px; color: var(--secondary); }\n.search input { flex: 1; min-width: 0; font-size: 13px; line-height: 19px; border: none; background: transparent; outline: 0; padding: 0; }\n.shop-scroll { flex: 1; padding: 20px 24px; }\n.grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 20px 16px; }\n.sticker-item { position: relative; min-width: 0; border-radius: 14px; text-align: start; }\n.thumbnail { position: relative; display: grid; place-items: center; background-color: var(--surface); overflow: hidden; }\n.thumbnail.loading::after {\n    content: \"\"; position: absolute; width: 21px; height: 21px; border: 2px solid var(--primary);\n    border-right-color: transparent; border-radius: 50%; animation: spin .85s linear infinite;\n}\n.thumbnail.loading img { visibility: hidden; }\n.thumbnail img { width: 100%; height: 100%; object-fit: contain; min-width: 0; min-height: 0; display: block; }\n.thumbnail .icon { width: 28px; height: 28px; opacity: .5; }\n.sticker-item-img {\n    width: 100%; height: clamp(92px, 13.6vh, 115px); border-radius: 14px;\n    background: var(--swatch, #f2effc); border: 2px solid transparent; padding: 11px;\n    transition: border-color .16s;\n}\n@media (min-width: 831px) {\n    /* 保留四排卡片与底部留白，窗口过矮时才进入滚动。 */\n    .sticker-item-img { height: clamp(82px, calc(25vh - 116px), 107px); }\n}\n@media (min-width: 831px) and (max-height: 804px) {\n    [data-kind=\"shop\"] .heading { padding-block: 13px 5px; }\n    [data-kind=\"shop\"] .actions { padding-block: 8px; }\n    [data-kind=\"shop\"] .grid { row-gap: 11px; }\n    [data-kind=\"shop\"] .shop-scroll { padding-block: 12px; }\n    [data-kind=\"shop\"] .pack-line { margin-top: 4px; }\n    .sticker-item-img { height: clamp(84px, calc(25vh - 97px), 107px); padding-block: 8px; }\n}\n.sticker-item:nth-child(6n + 2) { --swatch: #ffeff1; }\n.sticker-item:nth-child(6n + 3) { --swatch: #e8f6ff; }\n.sticker-item:nth-child(6n + 4) { --swatch: #fff4df; }\n.sticker-item:nth-child(6n + 5) { --swatch: #e7f7ef; }\n.sticker-item:nth-child(6n) { --swatch: #f8edfa; }\n.sticker-item-img img { transition: transform .18s ease-out; filter: drop-shadow(0 3px 3px #2e254014); }\n:host([data-spp-theme=\"dark\"]) .sticker-item-img {\n    background: color-mix(in srgb, var(--swatch, var(--primary)) 14%, var(--paper));\n}\n.sticker-item:focus-visible .sticker-item-img, .sticker-item:hover .sticker-item-img { border-color: var(--focus); }\n.sticker-item:hover .sticker-item-img img { transform: translateY(-1px) scale(1.06); }\n.sticker-item:hover .sticker-item-name { color: var(--primary); }\n.selected {\n    display: inline-flex; gap: 3px; align-items: center; position: absolute; top: 7px; right: 7px;\n    color: var(--success); background: var(--success-bg); padding: 3px 7px;\n    line-height: 1.3; border-radius: 7px; font-weight: 650; font-size: 11px;\n}\n.selected .icon { width: 13px; height: 13px; }\n.selected .icon svg { stroke-width: 2.7px; }\n.pack-line { display: flex; align-items: baseline; gap: 6px; margin: 8px 3px 0; }\n.sticker-item-name { flex: 1; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.pack-count { color: var(--secondary); flex: none; font-size: 12px; }\n.skeleton { height: 132px; border-radius: 14px; background: var(--surface); animation: breathe 1s ease-in-out infinite alternate; }\n@keyframes breathe { to { opacity: .48; } }\n.empty { display: grid; justify-items: center; text-align: center; gap: 12px; grid-column: 1 / -1; padding: 12vh 16px 30px; color: var(--secondary); }\n.empty > .icon { width: 44px; height: 44px; color: var(--primary); }\n.empty p { max-width: 450px; }\n[data-kind=\"shop\"] .actions, [data-kind=\"submit\"] .actions {\n    border-top: 1px solid var(--line); padding: 12px 24px; justify-content: space-between; gap: 10px;\n}\n.pagination, .legal { display: flex; align-items: center; }\n.pagination { gap: 4px; }\n.pagination .square, .number {\n    display: grid; place-items: center; min-width: 32px; width: auto; min-height: 32px;\n    font-size: 13px; font-weight: 550; color: var(--secondary); border-radius: 9px; padding: 5px 7px;\n}\n.pagination .icon { width: 16px; height: 16px; }\n.number:hover { background: var(--surface); }\n.number[aria-current] { background: var(--action); color: var(--spp-on-main); cursor: default; font-weight: 700; }\n.legal { gap: 13px; flex-wrap: wrap; font-size: 12px; color: var(--secondary); margin-inline-start: auto; }\n.legal a { color: inherit; }\n.legal a:hover { color: var(--primary); }\n.credit { opacity: .88; }\n[data-kind=\"detail\"] { width: min(480px, calc(100vw - 28px)); }\n.pack-hero { display: flex; gap: 15px; align-items: center; }\n.detail-cover { width: 76px; height: 76px; border-radius: 17px; padding: 8px; flex: none; background: var(--wash); }\n.pack-meta h3 { font-size: 19px; margin-bottom: 4px; line-height: 1.35; }\n.pack-description { margin-top: 12px; white-space: pre-line; }\n.subheading { font-size: 14px; margin: 18px 0 8px; }\n.examples { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 8px; }\n.example { aspect-ratio: 1.25; padding: 7px; border-radius: 11px; }\n.question { margin-top: 15px; }\n[data-kind=\"submit\"] { width: min(600px, calc(100vw - 28px)); }\n.guide-list { display: grid; grid-template-columns: minmax(20%, auto) 1fr; gap: 8px 16px; margin: 18px 0; }\n.guide-list dt { font-weight: 600; }\n.guide-list dd { color: var(--secondary); }\n.sample { border-block: 1px solid var(--line); padding-block: 12px; color: var(--primary); }\n.sample h3 { font-size: 14px; display: inline; }\n.sample pre { font: 13px/1.55 ui-monospace, monospace; color: var(--ink); background: var(--surface); border-radius: 10px; white-space: pre-wrap; padding: 12px; margin-top: 10px; }\n.archives { margin-block: 16px 12px; }\n.archive-form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }\n.stickerpp-archive-name { flex: 1; min-width: 75px; color: var(--secondary); }\n.result { margin-top: 10px; width: 100%; border: 0; background: #fff; border-radius: 8px; }\n.result-label { margin-top: 14px; }\n\n/* 选择贴纸时保留原来的序号输入，缩略图按页加载。 */\n[data-kind=\"library\"] { width: min(532px, calc(100vw - 24px)); }\n.library-tools { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; }\n.library-tools .field { display: flex; align-items: center; gap: 9px; margin: 0 auto 0 0; }\n.library-tools .field input { width: 70px; padding: 7px; text-align: center; }\n.library-tools .square { flex-shrink: 1; }\n.gallery { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 9px; margin: 6px 0 13px; }\n.choice { display: grid; justify-items: stretch; border-radius: 12px; border: 2px solid transparent; background: var(--surface); color: var(--secondary); }\n.choice .thumbnail { aspect-ratio: 1.05; background: none; }\n.index { font-size: 12px; padding-bottom: 3px; }\n.choice:hover { border-color: var(--line); }\n.choice[aria-pressed=\"true\"] { background: var(--wash); border-color: var(--primary); color: var(--primary); font-weight: 650; }\n.danger .choice[aria-pressed=\"true\"] { background: var(--red-bg); border-color: var(--red); color: var(--red); }\n[data-kind=\"library\"] .actions { border-top: 1px solid var(--line); }\n[data-kind=\"library\"] .danger-link { font-size: 13px; }\n@media (max-width: 465px) {\n    .gallery { grid-template-columns: repeat(4,minmax(0,1fr)); }\n    .library-tools .field input { width: 54px; }\n    .library-tools .muted { font-size: 12px; }\n    .library-tools .square { min-width: 25px; padding-inline: 1px; }\n    [data-kind=\"library\"] .actions .button:not(.square) { padding-inline: 9px; }\n    [data-kind=\"library\"] .danger-link .icon { display: none; }\n}\n\n@media (max-width: 830px) {\n    .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }\n    [data-kind=\"shop\"] .actions { justify-content: center; padding-block: 9px; gap: 6px; }\n    .legal { margin-inline: auto; justify-content: center; }\n}\n@media (max-width: 700px) {\n    .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n    .modal[data-kind=\"shop\"] { width: calc(100vw - 22px); }\n    .shop-tools { gap: 8px; padding-inline: 16px; }\n    .filters { gap: 18px; }\n    .contribute { font-size: 12px; }\n    .shop-scroll { padding-inline: 16px; }\n    .pagination { width: 100%; justify-content: center; }\n    .search input, .field input, .field textarea { font-size: 16px; }\n}\n@media (max-width: 540px) {\n    .modal { border-radius: 18px; }\n    .modal .sheet { max-height: calc(100vh - 20px); max-height: calc(100dvh - 20px); }\n    [data-kind=\"shop\"] .sheet { height: calc(100vh - 24px); height: calc(100dvh - 24px); }\n    .heading, [data-kind=\"shop\"] .heading { padding: 15px 15px 12px; gap: 8px; }\n    .heading h2, [data-kind=\"shop\"] h2 { font-size: 18px; }\n    .heading .mark, [data-kind=\"shop\"] .mark { width: 34px; height: 34px; border-radius: 12px; }\n    .heading .mark .icon, [data-kind=\"shop\"] .mark .icon { width: 21px; height: 21px; }\n    .body { padding-inline: 16px; }\n    .actions { padding: 15px 16px; gap: 8px; }\n    .actions .button:not(.square) { padding-inline: 12px; min-height: 42px; }\n    .error-feedback { margin-inline: 16px; }\n    .log-picker { font-size: 16px; }\n    [data-kind=\"diagnostics\"] .actions .button { padding-inline: 9px; }\n    [data-kind=\"diagnostics\"] .danger-link .icon { display: none; }\n    .contribute { padding: 8px; gap: 4px; min-height: 34px; max-width: 42%; }\n    .shop-tools { flex-direction: column-reverse; align-items: stretch; gap: 0; }\n    .search { width: 100%; margin: 0; padding-block: 9px; }\n    .search input::placeholder { font-size: 14px; }\n    .filters { gap: 20px; }\n    .filter { min-height: 46px; padding-block: 10px; }\n    .grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px 12px; }\n    .sticker-item-img { height: 102px; }\n    .sticker-item[data-enabled=\"true\"] .sticker-item-img { padding-top: 21px; }\n    .shop-scroll { padding: 15px; }\n    .pack-line { margin: 5px 1px 0; gap: 4px; }\n    .sticker-item-name { font-size: 13px; }\n    .pack-count, .selected { font-size: 11px; }\n    [data-kind=\"shop\"] .actions, [data-kind=\"submit\"] .actions { padding: 10px 8px; }\n    .pagination { gap: 2px; }\n    .pagination .square, .number { min-width: 0; width: 34px; min-height: 34px; padding-inline: 2px; }\n    .legal { font-size: 11px; gap: 5px 12px; }\n    .guide-list { grid-template-columns: minmax(24%, auto) 1fr; gap: 8px; font-size: 13px; }\n}\n@media (max-width: 369px) {\n    .pagination .edge, .contribute .icon { display: none; }\n    .heading { gap: 6px; }\n    .modal .heading h2 { font-size: 16px; }\n    .pack-line, .sticker-item-name, .pack-count { display: block; }\n    .modal[data-kind=\"diagnostics\"] .actions { gap: 5px; padding-inline: 12px; }\n    .modal[data-kind=\"diagnostics\"] .actions .button { padding-inline: 7px; font-size: 13px; }\n    [data-kind=\"diagnostics\"] .actions .icon { display: none; }\n}\n@media (max-height: 530px) {\n    .modal .sheet { max-height: calc(100vh - 14px); max-height: calc(100dvh - 14px); }\n    .modal .heading, .modal .actions { padding-block: 7px; }\n    .modal .shop-tools { flex-direction: row; align-items: center; }\n    .modal .filter { min-height: 36px; padding: 4px 0; }\n    .modal .search { margin: 0 0 4px; padding-block: 5px; width: min(45%, 240px); }\n    .modal .field textarea { max-height: 36vh; }\n    .modal .sheet .shop-scroll { padding-block: 10px; }\n}\n@media (max-height: 450px) and (min-width: 480px) {\n    .log-body {\n        display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);\n        grid-template-rows: min-content auto; column-gap: 14px; align-items: start;\n    }\n    .log-body .field { margin-bottom: 6px; }\n    .log-content { grid-area: 1 / 2 / 3 / 3; }\n    .log-body .log-manual, .log-body .log-help { font-size: 12px; line-height: 1.45; margin: 0; }\n    .log-body.manual-copy .log-help { display: none; }\n    .modal .log-content .log-preview { min-height: 100px; height: 42vh; resize: none; }\n    [data-kind=\"shop\"] .sheet { height: calc(100dvh - 14px); }\n    .grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }\n    .sticker-item { display: grid; grid-template-columns: 64px minmax(0,1fr); gap: 10px; align-items: center; }\n    .sticker-item-img, .sticker-item[data-enabled=\"true\"] .sticker-item-img { height: 64px; padding: 5px; }\n    .sticker-item .pack-line { display: grid; margin: 0; gap: 3px; }\n    .selected { top: 0; left: 0; right: auto; padding: 2px; }\n    .selected span:not(.icon) { position: absolute; clip-path: inset(50%); }\n    .search input::placeholder { font-size: 13px; }\n}\n@media (prefers-reduced-motion: no-preference) {\n    .modal[open], .notice { animation: arrive .16s cubic-bezier(.2,.7,.2,1); }\n    @keyframes arrive { from { opacity: 0; transform: translateY(6px); } }\n}\n@media (prefers-reduced-motion: reduce) {\n    *, *::before, *::after { animation: none !important; transition: none !important; }\n    .sticker-item:hover .sticker-item-img img { transform: none; }\n}\n@media (forced-colors: active) {\n    .button, .sticker-item, .number { border: 1px solid ButtonText; }\n    .filter[aria-pressed=\"true\"], .number[aria-current] { outline: 2px solid Highlight; }\n}\n.modal.photo-editor { width: min(980px,calc(100vw - 28px)); }\n.photo-editor .sheet { height: min(814px,calc(100vh - 36px)); height: min(814px,calc(100dvh - 36px)); }\n.photo-editor .heading { padding: 14px 20px; border-bottom: 1px solid var(--line); }\n.photo-editor .body { display: flex; flex-direction: column; flex: 1; padding: 0 18px; }\n.photo-editor .photo-meta { font-variant-numeric: tabular-nums; }\n.photo-bar, .photo-tools, .photo-history, .photo-options, .photo-palette, .photo-weight, .photo-info, .photo-zoom {\n    display: flex; align-items: center; gap: 4px; flex: none;\n}\n.photo-bar { padding-top: 10px; justify-content: space-between; flex-wrap: wrap; }\n.photo-tools { flex-wrap: wrap; }\n.photo-bar .button { min-height: 36px; font-weight: 550; padding: 6px 10px; border-radius: 9px; color: var(--ink); }\n.photo-history { margin-inline-start: auto; border-inline-start: 1px solid var(--line); padding-inline-start: 6px; }\n.photo-bar .square { padding: 5px; }\n.photo-editor :is(.photo-tools,.photo-zoom) [aria-pressed=true] {\n    background: var(--wash); color: var(--primary); border-color: color-mix(in srgb,var(--action) 25%,transparent);\n}\n.photo-options { min-height: 48px; flex-wrap: wrap; gap: 5px 20px; padding: 7px 6px; }\n.photo-options .photo-weight { gap: 10px; color: var(--secondary); font-size: 13px; }\n.photo-weight input { width: 116px; accent-color: var(--action); cursor: pointer; }\n.photo-palette { gap: 6px; }\n.photo-palette .photo-swatch {\n    border-radius: 50%; background: var(--swatch); min-height: 24px; width: 24px; padding: 0;\n    border: 2px solid var(--paper); box-shadow: 0 0 0 1px var(--line);\n}\n.photo-palette .photo-swatch[aria-pressed=true], .photo-palette .photo-swatch:hover:enabled {\n    background: var(--swatch); box-shadow: 0 0 0 2px var(--primary);\n}\n.photo-caption {\n    min-width: 0; width: 230px; padding: 6px 10px; background: var(--surface); color: var(--ink);\n    border-radius: 9px; border: 1px solid var(--line);\n}\n.photo-viewport {\n    position: relative; overflow: auto; flex: 1 0 150px; border-radius: 14px; border: 1px solid var(--line);\n    display: flex; background: var(--surface); padding: 10px; overscroll-behavior: contain; user-select: none;\n}\n.photo-paper {\n    margin: auto; position: relative; flex: none; overflow: hidden; box-shadow: 0 1px 6px var(--shade),0 6px 26px var(--shade);\n    background: repeating-conic-gradient(#e7e8ee 0 25%, #fff 0 50%) 50% / 16px 16px;\n}\n.photo-paper canvas { position: absolute; inset: 0; width: 100%; height: 100%; }\n.photo-layer { cursor: crosshair; touch-action: none; }\n.photo-crop-frame {\n    pointer-events: none; position: absolute; outline: 2px solid #fff; outline-offset: -2px;\n    box-shadow: 0 0 0 5000px #0b10239c, inset 0 0 0 3px #0b102355;\n    background: linear-gradient(90deg,transparent 33.1%,#fff9 33.33%,transparent 33.6%,transparent 66.4%,#fff9 66.67%,transparent 66.9%),\n        linear-gradient(transparent 33%,#fff9 33.33%,transparent 33.7%,transparent 66.3%,#fff9 66.67%,transparent 67%);\n}\n.photo-crop-frame i {\n    position: absolute; width: 14px; height: 14px; border: solid white;\n    filter: drop-shadow(0 1px 1px #1119);\n}\n.photo-crop-frame .nw { top: 0; left: 0; border-width: 4px 0 0 4px; }\n.photo-crop-frame .ne { top: 0; right: 0; border-width: 4px 4px 0 0; }\n.photo-crop-frame .sw { bottom: 0; left: 0; border-width: 0 0 4px 4px; }\n.photo-crop-frame .se { bottom: 0; right: 0; border-width: 0 4px 4px 0; }\n.photo-crop-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; width: 100%; }\n.photo-crop-controls .button { min-height: 32px; padding: 5px 9px; font-size: 13px; }\n.photo-crop-size { margin-right: auto; font-size: 12px; color: var(--secondary); font-variant-numeric: tabular-nums; }\n.photo-ratio {\n    font: inherit; color: var(--ink); background: var(--surface); border: 1px solid var(--line);\n    border-radius: 8px; padding: 5px 8px; height: 34px;\n}\n.photo-status { position: absolute; inset: 0; display: grid; place-items: center; background: var(--surface); }\n.photo-info { padding: 6px 2px; font-size: 13px; color: var(--secondary); justify-content: space-between; }\n.photo-zoom .button { min-height: 32px; padding: 4px; font-size: 12px; }\n.photo-zoom .square { width: 32px; }\n.photo-tools .button, .photo-zoom .button { transition: none; }\n.photo-palette .button:disabled { opacity: 1; }\n.photo-editor .actions { padding: 14px 18px; border-top: 1px solid var(--line); }\n.photo-footer { margin-right: auto; flex: 1 1 200px; min-width: 0; color: var(--secondary); font-size: 12px; }\n.photo-footer bdi { font-weight: 600; }\n.photo-editor[aria-busy=true] .actions .primary .icon { display: none; }\n@media (max-width: 780px) {\n    .modal.photo-editor { width: calc(100vw - 12px); border-radius: 17px; }\n    .photo-editor .sheet { height: calc(100vh - 12px); height: calc(100dvh - 12px); max-height: calc(100dvh - 12px); }\n    .photo-editor .heading, .photo-editor .actions { padding: 9px 12px; gap: 6px; }\n    .photo-editor .heading h2 { font-size: 16px; }\n    .photo-editor .body { padding: 0 9px; }\n    .photo-editor .photo-meta { font-size: 11px; }\n    .photo-editor .heading .mark { width: 32px; height: 32px; }\n    .photo-bar { padding-top: 6px; }\n    .photo-tools { flex: 1; display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); }\n    .photo-tools .button { padding: 5px 2px; flex-direction: column; font-size: 11px; gap: 2px; }\n    .photo-history { border: none; padding: 0; gap: 0; }\n    .photo-options { padding: 5px 2px; min-height: 42px; gap: 5px 12px; }\n    .photo-options input.photo-caption { width: 100%; font-size: 16px; }\n    .photo-weight input { width: 80px; }\n    .photo-weight { gap: 4px; }\n    .photo-info { font-size: 12px; }\n    .photo-footer { flex-basis: 100%; }\n    .photo-footer .photo-note, .photo-footer bdi { display: inline; font-size: 11px; margin-right: 4px; }\n    .photo-editor .actions .button:not(.square) { padding: 7px 10px; font-size: 13px; }\n    .photo-editor .photo-copy { margin-right: auto; }\n}\n@media (max-width: 620px) {\n    .photo-tools { flex-basis: 100%; }\n    .photo-tools .button { max-width: 100%; min-width: 0; }\n    .photo-editor .heading { padding-right: 8px; }\n    .photo-history { position: absolute; top: 9px; right: 48px; }\n    .photo-editor .photo-meta { display: none; }\n    .photo-editor .heading h2 { padding-right: 106px; }\n    .photo-editor .heading .mark { display: none; }\n    .photo-editor .actions { padding-inline: 8px; }\n    .photo-editor .actions .button:not(.square) { padding-inline: 8px; gap: 4px; }\n    .photo-options .photo-weight { gap: 4px; }\n    .photo-palette { gap: 4px; }\n}\n@media (max-width: 470px) {\n    .photo-editor .actions { display: grid; grid-template-columns: 1fr 1fr; }\n    .photo-footer { grid-column: 1 / -1; }\n    .photo-editor .actions .button:not(.square) { margin: 0; min-height: 36px; padding: 6px; }\n    .photo-crop-controls { gap: 4px; }\n    .photo-crop-controls .button { padding-inline: 6px; }\n    .photo-crop-controls .button .icon { display: none; }\n    .photo-ratio { padding-inline: 4px; font-size: 13px; }\n}\n@media (max-width: 390px) {\n    .photo-tools .button { font-size: 10px; padding-inline: 0; }\n    .photo-options .photo-weight input { width: 62px; }\n    .photo-tools { gap: 2px; }\n}\n@media (max-height: 510px) {\n    .photo-editor .heading { padding-block: 4px; }\n    .photo-history { top: 4px; }\n    .photo-editor .actions { padding-block: 5px; }\n    .photo-editor .photo-viewport { flex-basis: 196px; }\n    .photo-editor .error-feedback { margin-top: 3px; padding: 4px 8px; max-height: 20vh; }\n}";

// src/messages.js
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

// src/diagnostics.js
// 只保留本页最近的排错信息。不采集控制台、URL、请求正文、文件内容和原始异常文本。
const sppDiagnostics = (() => {
    const limit = 10;
    const recent = [];
    const byProblem = new WeakMap();
    const bindings = new WeakMap();
    const operations = {
        'shop.loadError': 'GetList', 'error.packLoad': 'Get', 'error.verify': 'CheckSession',
        'dialog.loginError': 'Login', 'dialog.registerError': 'Register', 'dialog.checkLinkError': 'Tutoken',
        'error.imageLogin': 'tokens', 'dialog.linkError': 'tupdate', 'dialog.syncError': 'picsupdate',
        'error.restore': 'picsdata', 'error.imageUpload': 'upload'
    };
    const operationNames = new Set([...Object.values(operations), 'GetListR']);
    const sources = new Set(['shop', 'detail', 'submit', 'add', 'library', 'export', 'settings', 'sites', 'confirm',
        'login', 'register', 'quick-login', 'logout', 'link-account', 'upload', 'restore', 'account',
        'resource', 'editor', 'stickers', 'cache', 'mascot', 'notice']);
    const causes = new Set(['Error', 'TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'DOMException',
        'QuotaExceededError', 'SecurityError', 'NotAllowedError', 'NetworkError', 'AbortError', 'TimeoutError']);
    const statuses = new Set(['timeout', 'parsererror', 'error', 'abort', 'success', 'nocontent', 'notmodified']);
    const modes = new Set(['markdown', 'visual', 'iframe', 'text']);

    function environment() {
        const ua = navigator.userAgent || '';
        const browsers = [
            ['Edge', /Edg(?:A|iOS)?\/(\d{1,4})/], ['Firefox', /(?:Firefox|FxiOS)\/(\d{1,4})/],
            ['Opera', /OPR\/(\d{1,4})/], ['Chrome', /(?:Chrome|CriOS)\/(\d{1,4})/],
            ['Safari', /Version\/(\d{1,4}).*Safari/]
        ];
        const env = {
            browser: 'other',
            platform: /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
                : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other',
            layout: window.innerWidth <= 540 ? 'narrow' : window.innerWidth <= 830 ? 'medium' : 'wide',
            online: navigator.onLine !== false,
            adapter: stickerBuild.preview ? 'preview' : isBangumiSite() ? 'bangumi' : isKfMobile ? 'kf-mobile' : isKF ? 'kf' : isMobile ? 'mobile' : 'default'
        };
        for (const [browser, pattern] of browsers) {
            const result = pattern.exec(ua);
            if (result) { env.browser = browser + ' ' + result[1]; break; }
        }
        const manager = typeof GM_info !== 'undefined' && GM_info?.scriptHandler;
        if (['Tampermonkey', 'Greasemonkey', 'Violentmonkey', 'Userscripts'].includes(manager)) {
            env.manager = manager;
            const version = typeof GM_info.version === 'string' && /^(\d{1,4}\.\d{1,4})(?:\.|$)/.exec(GM_info.version);
            if (version) env.managerVersion = version[1];
        }
        return env;
    }

    // 计时器只接收固定的操作标识。从不持有请求选项或响应对象。
    function start(key, { page, unverified, mode } = {}) {
        const started = performance.now();
        return (xhr, status) => {
            const trace = { elapsedMs: Math.max(0, Math.round(performance.now() - started)) };
            if (Object.hasOwn(operations, key)) {
                trace.operation = key === 'shop.loadError' && unverified ? 'GetListR' : operations[key];
            }
            if (Number.isSafeInteger(page) && page > 0) trace.page = page;
            if (modes.has(mode)) trace.editor = mode;
            if (statuses.has(status)) trace.transportStatus = status;
            const http = xhr?.status;
            if (http === 0 || (Number.isInteger(http) && http >= 100 && http < 600)) trace.httpStatus = http;
            return trace;
        };
    }

    function record(message, source, { trace, exception, previous, image } = {}) {
        if (!message) return null;
        const problem = typeof message === 'object' ? message : { key: message };
        if (byProblem.has(problem)) return byProblem.get(problem);
        const key = typeof problem.key === 'string' && Object.hasOwn(messages, problem.key) ? problem.key : 'common.errT';
        const safe = { key };
        if (typeof problem.reason === 'string' && problem.reason.startsWith('error.') && Object.hasOwn(messages, problem.reason)) {
            safe.reason = problem.reason;
        }
        if (Number.isInteger(problem.http) && problem.http >= 400 && problem.http < 600) safe.http = problem.http;
        if (typeof problem.code === 'string' && /^-?\d{1,9}$/.test(problem.code)) safe.code = problem.code;
        // 翻译参数中可能含有用户输入。只允许具体错误中起定位作用的数字。
        const param = { 'error.packLoad': 'id', 'library.invalidAt': 'number', 'dialog.indexRange': 'count' }[key];
        if (param && Number.isSafeInteger(problem.params?.[param]) && problem.params[param] > 0) {
            safe.params = { [param]: problem.params[param] };
        }
        const data = {
            app: 'Stickers PlusPlus', version: stickerBuild.version, timeUTC: new Date().toISOString(),
            source: sources.has(source) ? source : 'notice',
            event: key, reason: safe.reason, locale: uiLanguage, summary: uiText(safe)
        };
        if (safe.params) data[safe.key === 'error.packLoad' ? 'packId' : param] = safe.params[param];
        const timing = trace || problem.trace;
        if (timing) {
            if (Number.isSafeInteger(timing.elapsedMs) && timing.elapsedMs >= 0) data.elapsedMs = timing.elapsedMs;
            if (statuses.has(timing.transportStatus)) data.transportStatus = timing.transportStatus;
            if (timing.httpStatus === 0 || (Number.isInteger(timing.httpStatus) && timing.httpStatus >= 100 && timing.httpStatus < 600)) {
                data.httpStatus = timing.httpStatus;
            }
            if (modes.has(timing.editor)) data.editor = timing.editor;
            if (key === 'shop.loadError' && Number.isSafeInteger(timing.page) && timing.page > 0) data.page = timing.page;
        }
        if (Object.hasOwn(operations, key)) data.operation = operations[key];
        if (operationNames.has(timing?.operation)) data.operation = timing.operation;
        if (source === 'editor' && key.startsWith('convert.')) data.editor = 'markdown';
        if (source === 'stickers' && image) {
            if (['builtin', 'online', 'personal', 'random'].includes(image.group)) data.group = image.group;
            if (Number.isSafeInteger(image.number) && image.number > 0) data.tile = image.number;
            if (Number.isSafeInteger(image.elapsedMs) && image.elapsedMs >= 0) data.elapsedMs = image.elapsedMs;
            data.cacheFallback = image.cacheFallback === true;
        }
        if (safe.http) data.httpStatus = safe.http;
        if (safe.code) data.apiCode = safe.code;
        const exceptionName = exception?.name;
        if (causes.has(exceptionName)) data.exception = exceptionName;
        // HTTP 请求成功和业务失败可以同时发生，避免将成功返回 JSON 误解成操作成功。
        if (data.operation) {
            data.method = 'POST';
            if (data.httpStatus >= 400) data.failure = 'http';
            else if (data.httpStatus === 0 || ['error.network', 'error.timeout', 'error.offline'].includes(data.reason)) data.failure = 'network';
            else if (data.reason === 'error.invalidReply' || data.transportStatus === 'parsererror' || key === 'shop.invalidList') data.failure = 'response';
            else if (data.exception) data.failure = 'exception';
            else data.failure = 'api';
        }
        data.environment = environment();

        // 同一面板里大量贴纸几乎同时失败时，只占用一条记录。之前复制的快照不会被改变。
        if (source === 'stickers' && previous && previous === recent[0] && previous.data.event === key &&
            previous.data.reason === data.reason && Date.now() - Date.parse(previous.data.timeUTC) < 30000) {
            data.firstTimeUTC = previous.data.firstTimeUTC || previous.data.timeUTC;
            data.repeats = (previous.data.repeats || 1) + 1;
            recent.shift();
        }
        const entry = { safe, data };
        recent.unshift(entry);
        if (recent.length > limit) recent.length = limit;
        if (typeof message === 'object') byProblem.set(problem, entry);
        return entry;
    }

    function serialize(entry) { return JSON.stringify(entry.data, null, 2); }

    function bind(control, entry) { bindings.get(control)(entry); }
    function copyButton(entry, { inline = false, manual, copied, primary = false } = {}) {
        const { button, icon } = sppUi;
        let busy = false, timer, current;
        const control = button('diagnostics.copy', async () => {
            if (busy || !current) return;
            busy = true;
            const report = current;
            try {
                await navigator.clipboard.writeText(serialize(report));
                if (control.isConnected && current === report) {
                    render(true);
                    copied?.();
                    timer = setTimeout(() => render(false), 2200);
                }
            } catch {
                if (control.isConnected && current === report) {
                    if (manual) manual();
                    else open(report, true);
                }
            } finally {
                busy = false;
            }
        }, primary ? 'primary copy-log' : 'copy-log', inline ? null : 'copy');
        if (inline) control.className = 'stickerpp-copy-log';
        control.setAttribute('aria-live', 'polite');
        const caption = control.querySelector('[data-spp-text]');
        function render(copied) {
            clearTimeout(timer);
            const key = copied ? 'diagnostics.copied' : 'diagnostics.copy';
            caption.dataset.sppText = key;
            caption.textContent = tr(key);
            if (!inline) control.querySelector('.icon').replaceWith(icon(copied ? 'check' : 'copy'));
            control.classList.toggle('copied', copied);
        }
        bindings.set(control, next => {
            if (current !== next) render(false);
            current = next;
            control.hidden = !next;
        });
        bind(control, entry);
        return control;
    }

    // 一次只复制所选记录。剪贴板不可用时直接展示同一份内容供手动复制。
    function open(selected, fallback = false) {
        const { panel, node, label, button } = sppUi;
        const view = panel({ kind: 'diagnostics', title: 'diagnostics.title', symbol: 'report' });
        const entries = recent.slice();
        if (selected && !entries.includes(selected)) entries.unshift(selected);
        const help = node('p', 'muted log-help');
        view.body.append(help);
        const updateHelp = () => { help.textContent = tr('diagnostics.privacy', { count: limit }); };
        updateHelp();
        if (!entries.length) {
            view.refresh = updateHelp;
            view.body.prepend(label('p', 'message', 'diagnostics.empty'));
            view.open(view.cancel('shop.close'));
            return;
        }
        const picker = node('select', 'log-picker');
        view.body.classList.add('log-body');
        const field = node('label', 'field log-selection');
        field.append(label('span', 'field-label', 'diagnostics.choose'), picker);
        view.body.insertBefore(field, help);
        const output = view.field('diagnostics.preview', { type: 'textarea', readOnly: true });
        output.parentElement.classList.add('log-content');
        output.className = 'log-preview';
        output.wrap = 'soft';
        const hint = label('p', 'log-manual', 'diagnostics.manual');
        hint.setAttribute('role', 'status');
        hint.hidden = true;
        view.body.append(hint);
        function showHint(visible) {
            hint.hidden = !visible;
            view.body.classList.toggle('manual-copy', visible);
        }
        function manual() {
            showHint(true);
            output.focus();
            output.select();
        }
        if (!fallback) {
            const clear = button('diagnostics.clear', () => { recent.length = 0; view.close(); }, 'quiet danger-link', 'trash');
            view.actions.append(clear);
        }
        view.cancel('shop.close');
        const copy = copyButton(null, { primary: true, manual, copied: () => showHint(false) });
        view.actions.append(copy);
        for (let i = 0; i < entries.length; i++) {
            const option = node('option');
            option.value = String(i);
            picker.append(option);
        }
        view.refresh = () => {
            updateHelp();
            entries.forEach((entry, i) => {
                const { timeUTC, httpStatus, apiCode, repeats } = entry.data;
                const time = new Date(timeUTC).toLocaleTimeString(uiLanguage, { hourCycle: 'h23' });
                const code = httpStatus >= 400 ? 'HTTP ' + httpStatus : apiCode ? '#' + apiCode : '';
                const parts = [time, code, repeats ? '×' + repeats : '', tr(entry.safe.key, entry.safe.params)];
                picker.options[i].textContent = parts.filter(Boolean).join(' · ');
            });
        };
        function choose() {
            const entry = entries[picker.selectedIndex];
            output.value = serialize(entry);
            output.scrollTop = output.scrollLeft = 0;
            showHint(false);
            bind(copy, entry);
        }
        picker.selectedIndex = Math.max(0, entries.indexOf(selected));
        picker.addEventListener('change', choose);
        view.refresh();
        choose();
        view.open(fallback ? output : copy);
        if (fallback) manual();
    }

    return { start, record, copyButton, bind, open: () => open() };
})();

// src/dialogs.js
// 独立的界面层不改写论坛的 alert、confirm、prompt 或样式。只在需要提示时创建。
const sppUi = (() => {
    const icons = {
        rotate: 'M20 4v6h-6M20 10a8.5 8.5 0 1 0 .2 5',
        crop: 'M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13',
        mosaic: 'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18M4 4l4 4m2 2 4 4m2 2 4 4M4 20l4-4M16 8l4-4',
        cover: 'M3 6h18v12H3ZM6 9h12M6 12h12M6 15h12',
        arrow: 'M4 20 20 4M7 4h13v13',
        rect: 'M3 5h18v14H3Z',
        pen: 'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4M4 16l4 4',
        text: 'M4 8V4h16v4M12 4v16M8 20h8',
        minus: 'M5 12h14',
        plus: 'M5 12h14M12 5v14',
        move: 'M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4',
        undo: 'M10 5 4 11l6 6M4 11h10q6 0 6 7',
        redo: 'M14 5l6 6-6 6m6-6H10q-6 0-6 7',
        music: 'M10 16V5l10-2v11M10 9l10-2M10 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0ZM20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
        video: 'M4 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm12 5 6-4v12l-6-4Z',
        quote: 'M10 5Q4 7 4 13v5h6v-6H6M20 5q-6 2-6 8v5h6v-6h-4',
        lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM12 14v3',
        coin: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 8h4a2 2 0 1 1 0 4H9v5m0-5V8',
        alignLeft: 'M4 5h16M4 10h10M4 15h16M4 20h10',
        alignCenter: 'M4 5h16M7 10h10M4 15h16M7 20h10',
        alignRight: 'M4 5h16M10 10h10M4 15h16M10 20h10',
        highlighter: 'm9 12 8-9 5 5-9 8-4-4ZM9 12l-4 4 4 4 4-4M6 17l-4 4h5l1-2',
        palette: 'M12 3a9 9 0 1 0 0 18c2 0 2.4-1.8 1.6-3.2-.9-1.6.1-3.3 2-3.3H17c3 0 4-1.6 4-4C21 6.6 17 3 12 3ZM7 12h.3M9 8h.3M13 7h.3M17 10h.3',
        monitor: 'M3 4h18v13H3zM12 17v3M8 20h8',
        sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
        moon: 'M20.9 13.2A9 9 0 1 1 10.8 3.1a7.4 7.4 0 0 0 10.1 10.1Z',
        erase: 'M3 13 13 3a1 1 0 0 1 2 0l6 6a1.5 1.5 0 0 1 0 2l-9 9H8l-5-5a1 1 0 0 1 0-2Zm4-4 9 8M12 20h9',
        settings: 'M10 3h4l.6 2.4 1.8 1 2.4-.6 2 3.4-1.8 1.8v2l1.8 1.8-2 3.4-2.4-.6-1.8 1L14 21h-4l-.6-2.4-1.8-1-2.4.6-2-3.4L5 13v-2L3.2 9.2l2-3.4 2.4.6 1.8-1L10 3ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
        star: 'M12 3l2.8 5.6 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 2.9 1.1-6.2L3 9.5l6.2-.9L12 3Z',
        code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
        shuffle: 'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3m4-6q2-3 5-3h2m-3-3 3 3-3 3',
        shop: 'M4 11v9h16v-9M5 4h14l3 6q-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0L5 4Zm5 16v-5h4v5',
        reset: 'M4 5v6h6M4 11a8 8 0 1 1 1 6',
        sliders: 'M4 7h6m4 0h6M4 17h10m4 0h2M14 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
        server: 'M5 3h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 13h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM7 7h1m-1 10h1',
        download: 'M12 3v12m-5-5 5 5 5-5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
        report: 'M8 3h8v4H8zM8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M8 12h8M8 16h5',
        close: 'M6 6l12 12M6 18L18 6',
        check: 'M4 12l5 5L20 6',
        add: 'M12 5v14M5 12h14',
        first: 'M6 5v14M18 5l-7 7 7 7',
        last: 'M18 5v14M6 5l7 7-7 7',
        previous: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
        search: 'M20 20l-4.5-4.5M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z',
        refresh: 'M20 10a8 8 0 1 0-.6 5M20 4v6h-6',
        grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
        image: 'M4 3.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM3 16l5-5 6 6m-2-2 4-4 5 5M16 7.5h.01',
        sticker: 'M13 21H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v4l-8 8Zm0 0v-4a4 4 0 0 1 4-4h4M8 9h.01M15 9h.01M8 13q1.7 1.7 3.2 1',
        upload: 'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
        cloud: 'M7 19h11a4.5 4.5 0 1 0-.5-9A6.5 6.5 0 0 0 5 8.7 5.3 5.3 0 0 0 7 19Z',
        link: 'M9.5 14.5l5-5M8 10l-3 3a4.2 4.2 0 0 0 6 6l3-3M16 14l3-3a4.2 4.2 0 0 0-6-6l-3 3',
        edit: 'M16 4l4 4M4 20l5-1L21 7a1 1 0 0 0 0-1l-3-3a1 1 0 0 0-1 0L5 15l-1 5Z',
        copy: 'M9 8h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM4 16V4a1 1 0 0 1 1-1h10',
        trash: 'M3 6h18M9 6V3h6v3M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
        warning: 'M10.2 4a2.1 2.1 0 0 1 3.6 0l8 14a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3l8-14ZM12 9v4m0 4h.01',
        info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9h.01',
        user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
        logout: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5'
    };
    function node(tag, name, text) {
        const el = document.createElement(tag);
        if (name) el.className = name;
        if (text != null) el.textContent = text;
        return el;
    }
    function icon(name) {
        const result = node('span', 'icon');
        result.setAttribute('aria-hidden', 'true');
        result.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>';
        return result;
    }
    function label(tag, name, key) {
        const el = node(tag, name, tr(key));
        el.dataset.sppText = key;
        return el;
    }
    function button(key, action, variant = '', symbol, iconOnly = false) {
        const el = node('button', 'button ' + variant);
        el.type = 'button';
        if (symbol) el.append(icon(symbol));
        if (iconOnly) {
            el.dataset.sppTitle = key;
            el.title = tr(key);
            el.setAttribute('aria-label', el.title);
        } else el.append(label('span', '', key));
        el.addEventListener('click', action);
        return el;
    }

    // 顶层窗口使用插件自己的样式。凭据表单另用封闭的影子树，避免论坛表单自动扫描。
    const stack = [];
    const notices = new WeakMap();
    let common, serial = 0, previousOverflow;
    function surface(privateForm = false) {
        if (!privateForm && common?.host.isConnected) return common;
        const host = node('div');
        if (!privateForm) host.id = 'stickerpp-ui';
        host.style.cssText = 'all:initial!important;display:contents!important';
        sppAppearance.paint(host);
        const root = host.attachShadow({ mode: privateForm ? 'closed' : 'open' });
        root.append(node('style', '', stickerDialogCss));
        document.body.append(host);
        if (!privateForm) common = root;
        return root;
    }
    const top = () => stack[stack.length - 1];
    function notice(message, level = 'info', duration = 4400, details) {
        const text = uiText(message);
        const parent = top()?.dialog || surface();
        let tray = Array.from(parent.children).find(el => el.classList.contains('notices'));
        if (!tray) {
            tray = node('div', 'notices');
            parent.append(tray);
        }
        if (tray.lastChild?.querySelector('.notice-text')?.textContent === text) {
            if (level !== 'error') return;
            // 相同报错只留下最新的提示条，复制按钮仍与这一次的实际请求对应。
            tray.lastChild.remove();
        }
        const report = level === 'error' || message?.reason
            ? sppDiagnostics.record(message, details?.source || 'notice', details) : null;
        const item = node('div', 'notice ' + level);
        notices.set(item, message);
        item.lang = uiLanguage;
        item.setAttribute('role', level === 'error' ? 'alert' : 'status');
        let timer;
        function dismiss() { clearTimeout(timer); item.remove(); }
        function resume() { clearTimeout(timer); timer = setTimeout(dismiss, duration); }
        item.append(icon(level === 'success' ? 'check' : level === 'error' ? 'warning' : 'info'),
            node('span', 'notice-text', text), button('shop.close', dismiss, 'quiet square', 'close', true));
        if (report) {
            item.classList.add('with-log');
            item.append(sppDiagnostics.copyButton(report));
        }
        item.addEventListener('mouseenter', () => clearTimeout(timer));
        item.addEventListener('focusin', () => clearTimeout(timer));
        item.addEventListener('mouseleave', resume);
        item.addEventListener('focusout', resume);
        if (tray.childElementCount >= 3) tray.firstChild.remove();
        tray.append(item);
        resume();
        return dismiss;
    }
    const success = message => notice(message || 'common.doneT', 'success');
    const failure = (message, details) => notice(message || 'common.errT', 'error', 10000, details);

    function panel({ title, kind, symbol = 'sticker', danger = false, privateForm = false }) {
        const root = surface(privateForm);
        const dialog = node('dialog', 'modal ' + (danger ? 'danger' : ''));
        dialog.dataset.kind = kind;
        dialog.lang = uiLanguage;
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('role', danger ? 'alertdialog' : 'dialog');
        const heading = label('h2', '', title);
        heading.id = 'spp-title-' + (++serial);
        dialog.setAttribute('aria-labelledby', heading.id);
        const header = node('header', 'heading');
        const mark = node('span', 'mark');
        mark.append(icon(symbol));
        const closeButton = button('shop.close', () => close(), 'quiet square stickerpp-close-shop', 'close', true);
        header.append(mark, heading, closeButton);
        const sheet = node('div', 'sheet');
        const body = node('div', 'body');
        const actions = node('footer', 'actions');
        const feedback = node('div', 'error-feedback');
        const errorBox = node('div', 'error-box');
        const copyError = sppDiagnostics.copyButton(null);
        errorBox.id = 'spp-error-' + serial;
        errorBox.setAttribute('role', 'alert');
        feedback.hidden = errorBox.hidden = true;
        feedback.append(errorBox, copyError);
        sheet.append(header, body, feedback, actions);
        dialog.append(sheet);
        let opener, shade, primary, busy = false, request, lastError, currentReply;
        const view = { dialog, sheet, header, body, actions, closeButton, open, close, field, accept, cancel, error, send, mount,
            refreshError() { errorBox.textContent = uiText(lastError); },
            get active() { return dialog.isConnected && stack.includes(view); } };
        function error(message, control, exception) {
            lastError = message;
            view.refreshError();
            feedback.hidden = errorBox.hidden = !message;
            sppDiagnostics.bind(copyError, sppDiagnostics.record(message, kind, { trace: currentReply, exception }));
            for (const old of body.querySelectorAll('[aria-invalid]')) {
                old.removeAttribute('aria-invalid');
                old.removeAttribute('aria-errormessage');
            }
            if (control) {
                control.setAttribute('aria-invalid', 'true');
                control.setAttribute('aria-errormessage', errorBox.id);
                control.focus();
            }
        }
        function field(key, options = {}) {
            const { type = 'text', value = '', placeholder = '', hint, readOnly = false } = options;
            const wrapper = node('label', 'field');
            const control = node(type === 'textarea' ? 'textarea' : 'input');
            if (type !== 'textarea') control.type = type;
            control.autocomplete = 'off';
            control.spellcheck = false;
            control.readOnly = readOnly;
            control.placeholder = placeholder;
            control.value = value;
            wrapper.append(label('span', 'field-label', key), control);
            if (hint) wrapper.append(label('span', 'muted', hint));
            body.append(wrapper);
            return control;
        }
        function accept(key, fn, variant = danger ? 'destructive' : 'primary', symbol) {
            primary = button(key, () => {
                if (top() !== view || busy) return;
                error('');
                try { fn(); } catch (exception) {
                    if (view.active) error('common.errT', null, exception);
                    else failure('common.errT', { exception });
                }
            }, variant, symbol);
            primary.dataset.action = 'accept';
            actions.append(primary);
            return primary;
        }
        function cancel(key = 'ui.cancel') {
            const b = button(key, () => close());
            b.dataset.action = 'cancel';
            actions.append(b);
            return b;
        }
        // 让已有的共享设置控件进入模态层，无需复制节点、重绑事件或加入论坛表单。
        function mount(content) {
            const slot = node('slot');
            slot.name = 'spp-content-' + serial;
            body.append(slot);
            content.slot = slot.name;
            root.host.append(content);
            content.hidden = false;
        }
        function open(initial) {
            if (view.active) return;
            opener = top()?.dialog.getRootNode().activeElement || document.activeElement;
            (top()?.dialog || common)?.querySelector('.notices')?.replaceChildren();
            if (!stack.length) {
                const style = document.documentElement.style;
                previousOverflow = [style.getPropertyValue('overflow'), style.getPropertyPriority('overflow')];
                style.setProperty('overflow', 'hidden', 'important');
            }
            stack.push(view);
            root.append(dialog);
            if (dialog.showModal) dialog.showModal();
            else {
                shade = node('div', 'shade');
                dialog.before(shade);
                dialog.setAttribute('open', '');
                shade.addEventListener('click', () => close());
                document.addEventListener('focusin', containFocus, true);
            }
            (initial || closeButton).focus({ preventScroll: true });
            return view;
        }
        function containFocus(event) {
            if (top() === view && event.target !== root.host && !event.composedPath().includes(dialog)) closeButton.focus();
        }
        function close() {
            if (top() !== view) return;
            stack.pop();
            request?.abort?.();
            view.onClose?.();
            if (shade) {
                document.removeEventListener('focusin', containFocus, true);
                shade.remove();
            }
            if (privateForm) for (const input of dialog.querySelectorAll('input')) input.value = '';
            if (dialog.open && dialog.close) dialog.close();
            dialog.remove();
            if (privateForm) root.host.remove();
            if (!stack.length) {
                const style = document.documentElement.style;
                if (style.overflow === 'hidden') style.setProperty('overflow', ...previousOverflow);
            }
            if (opener?.isConnected && view.restoreFocus !== false) opener.focus({ preventScroll: true });
            else top()?.closeButton.focus({ preventScroll: true });
            view.afterClose?.();
        }
        // 表单可在请求中关闭。关闭后的返回值不会再改动下一次打开的窗口或账号。
        function send(action, options, done) {
            if (busy || !view.active) return;
            const measure = sppDiagnostics.start(action);
            busy = true;
            dialog.setAttribute('aria-busy', 'true');
            if (primary) primary.disabled = true;
            function finish(fn, value, xhr, status) {
                if (!view.active) return;
                busy = false;
                request = null;
                dialog.removeAttribute('aria-busy');
                if (primary) primary.disabled = false;
                // 只为当前响应处理期间产生的错误附加耗时，避免下一次本地校验沿用它。
                const previous = currentReply;
                currentReply = measure(xhr, status);
                try { fn(value); }
                catch (exception) { error('common.errT', null, exception); }
                finally { currentReply = previous; }
            }
            try {
                request = $.ajax({ type: 'POST', dataType: 'json', timeout: 20000, ...options });
                request.done((value, status, xhr) => finish(done, value, xhr, status))
                    .fail((xhr, status) => finish(error, requestProblem(action, { xhr, status }), xhr, status));
            } catch { finish(error, requestProblem(action, { reason: 'error.network' })); }
        }
        let outside = false;
        dialog.addEventListener('pointerdown', e => { outside = e.target === dialog; });
        dialog.addEventListener('click', e => {
            if (outside && e.target === dialog) close();
            outside = false;
        });
        dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
        dialog.addEventListener('close', () => { if (view.active) close(); });
        dialog.addEventListener('keydown', event => {
            event.stopPropagation();
            if (event.isComposing || event.defaultPrevented || top() !== view) return;
            if (event.key === 'Escape') { event.preventDefault(); close(); return; }
            if (event.key === 'Enter' && primary && (event.target.matches('input:not([type="checkbox"]):not([type="file"])') ||
                (event.target.matches('textarea') && (event.ctrlKey || event.metaKey)))) {
                event.preventDefault();
                primary.click();
            }
            if (event.key !== 'Tab') return;
            const list = Array.from(dialog.querySelectorAll('button:enabled, input:enabled, textarea:enabled, select:enabled, a[href], summary, iframe, [tabindex="0"]'))
                .filter(el => !el.closest('[hidden]') && !el.parentElement.closest('details:not([open]) > :not(summary)'));
            const edge = event.shiftKey ? list[0] : list[list.length - 1];
            if (event.target === edge) {
                event.preventDefault();
                (event.shiftKey ? list[list.length - 1] : list[0]).focus();
            }
        });
        for (const type of ['keyup', 'keypress', 'input', 'paste', 'click', 'submit']) {
            dialog.addEventListener(type, e => e.stopPropagation());
        }
        return view;
    }

    function thumbnail(url, name, alt = '') {
        const wrap = node('span', 'thumbnail loading ' + name);
        const missing = () => {
            wrap.classList.remove('loading');
            wrap.classList.add('unavailable');
            wrap.dataset.sppTitle = 'ui.imageUnavailable';
            wrap.title = tr('ui.imageUnavailable');
            wrap.replaceChildren(icon('image'));
        };
        if (typeof url === 'string' && /^(?:https?:)?\/\//i.test(url)) {
            const image = node('img');
            image.alt = alt;
            image.loading = 'lazy';
            image.decoding = 'async';
            image.referrerPolicy = 'no-referrer';
            image.onerror = missing;
            image.onload = () => wrap.classList.remove('loading');
            image.src = url;
            wrap.append(image);
        } else missing();
        return wrap;
    }
    function ask({ title, message, params, action, danger = true, symbol, done }) {
        const view = panel({ title, kind: 'confirm', danger, symbol: symbol || (danger ? 'warning' : 'info') });
        const text = node('p', 'message');
        text.id = 'spp-confirm-' + serial;
        view.dialog.setAttribute('aria-describedby', text.id);
        view.body.append(text);
        view.refresh = () => { text.textContent = tr(message, params); };
        view.refresh();
        const cancel = view.cancel();
        view.accept(action, () => { view.close(); done(); });
        return view.open(cancel);
    }
    function retheme() {
        // 封闭的账号弹窗也要跟随外观，无需关闭窗口或替换正在输入的字段。
        for (const root of new Set([common, ...stack.map(view => view.dialog.getRootNode())])) {
            if (root?.host) sppAppearance.paint(root.host);
        }
    }
    function refresh() {
        for (const view of stack) {
            translateControls(view.dialog);
            view.refreshError();
            view.refresh?.();
        }
        for (const root of new Set([common, ...stack.map(view => view.dialog.getRootNode())])) {
            if (!root) continue;
            for (const item of root.querySelectorAll('.notice')) {
                translateControls(item);
                item.querySelector('.notice-text').textContent = uiText(notices.get(item));
            }
        }
    }
    return { node, button, label, icon, thumbnail, panel, ask, notice, failure, success, refresh, retheme };
})();

// src/shop.js
// 商店按页请求。已启用列表读取同一账号的分组，离线时也可以管理。
function parseOnlineGroup(id, content) {
    try {
        const group = typeof content === 'string' ? JSON.parse(content) : content;
        if (group && typeof group.name === 'string' && Number.isSafeInteger(Number(id)) && Number(id) > 0 && isStickerGroup(group)) {
            return { ...group, id: Number(id) };
        }
    } catch { /* 保留其他可用的贴纸组。 */ }
    return null;
}

const stickerShop = (() => {
    const { node, button, label, thumbnail, icon } = sppUi;
    const perPage = 20;
    let current;

    function packSize(group) {
        return group.numstart.reduce((sum, start, i) => sum + Number(group.numend[i]) - Number(start), 0);
    }
    function packName(group) { return String(group.title || group.name); }
    // 只规范化搜索索引。保留作者原名，同时允许半角片假名、全角英文和数字。
    function searchTerm(value) { return value.normalize('NFKC').toLowerCase(); }
    function isEnabled(group) { return onlineGroups.some(g => g.id === group.id); }
    function footer() {
        const row = node('div', 'legal');
        for (const [key, path] of [['shop.terms', 'terms'], ['shop.privacy', 'rules'], ['shop.faq', 'qa']]) {
            const link = label('a', '', key);
            link.href = 'https://stickers.inari.site/' + path;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            row.append(link);
        }
        row.append(node('span', 'credit', '© mistakey'));
        return row;
    }

    function detail(pack, card) {
        syncSettings();
        if (!card.isConnected || card.hidden) return;
        const { group, name } = pack;
        const enabled = isEnabled(group);
        const session = localStorage.logindata;
        const account = accountData.active;
        const source = customize.onlineraw;
        const view = sppUi.panel({ title: 'shop.details', kind: 'detail' });
        const info = node('div', 'pack-hero');
        const meta = node('div', 'pack-meta');
        const count = node('div', 'muted');
        meta.append(node('h3', '', name), count);
        info.append(thumbnail(group.cover, 'detail-cover'), meta);
        view.body.append(info);
        if (group.desc) view.body.append(node('p', 'pack-description', group.desc));
        const examples = node('div', 'examples');
        for (const url of groupImages(group, 8)) examples.append(thumbnail(url, 'example'));
        view.body.append(label('h4', 'subheading', 'shop.samples'), examples);
        const message = node('p', 'muted question');
        view.body.append(message);
        view.refresh = () => {
            count.textContent = 'ID ' + group.id + '   ·   ' + tr('shop.count', { count: packSize(group) });
            message.textContent = tr(enabled ? 'shop.disable' : 'shop.enable');
        };
        view.refresh();
        const cancel = view.cancel();
        view.accept(enabled ? 'shop.remove' : 'shop.add', () => {
            syncSettings();
            if (session !== localStorage.logindata || account !== accountData.active || source !== customize.onlineraw) {
                view.close();
                sppUi.failure('ui.changed');
                return;
            }
            // 用户确认的动作固定不变。其他标签页刚刚做过同一操作时不再反向切换。
            if (isEnabled(group) === enabled) {
                const others = onlineGroups.filter(item => item.id !== group.id);
                const ids = customize.olimglists.filter(id => id !== group.id);
                if (!enabled) { others.push(group); ids.push(group.id); }
                if (saveOnlineGroups(others, ids) === false) return;
            }
            view.close();
            sppUi.success({ key: enabled ? 'shop.removed' : 'shop.added', params: { name } });
        }, enabled ? 'destructive' : 'primary', enabled ? null : 'add');
        view.open(cancel);
    }

    function open() {
        if (current?.active) return;
        syncSettings();
        const view = current = sppUi.panel({ title: 'shop.title', kind: 'shop' });
        view.dialog.id = 'StickerPP-shop-dialog';
        view.header.insertBefore(button('packs.submit', submit, 'soft contribute', 'upload'), view.closeButton);
        const tools = node('div', 'shop-tools');
        const filter = node('div', 'filters');
        let enabledOnly = false, page = 1, pages = 1, entries = [], cards = [], request, serial = 0;
        let loading = false, loadError, loadReport, api = customize.onlineraw, unverified = customize.notauthed;
        const browse = button('shop.browse', () => changeFilter(false), 'filter');
        const enabled = button('shop.enabled', () => changeFilter(true), 'filter');
        const counter = node('span', 'counter');
        enabled.append(counter);
        filter.append(browse, enabled);
        const searchBox = node('label', 'search');
        const search = node('input');
        search.type = 'search';
        search.autocomplete = 'off';
        searchBox.append(icon('search'), search);
        tools.append(filter, searchBox);
        const list = node('div', 'StickerPP-list-content grid');
        const nav = node('nav', 'StickerPP-list-pagination pagination');
        const summary = node('div', 'sr-only');
        summary.setAttribute('aria-live', 'polite');
        view.sheet.insertBefore(tools, view.body);
        view.body.classList.add('shop-scroll');
        view.body.append(summary, list);
        view.actions.append(nav, footer());
        function updateLabels() {
            browse.setAttribute('aria-pressed', String(!enabledOnly));
            enabled.setAttribute('aria-pressed', String(enabledOnly));
            counter.textContent = onlineGroups.length;
            search.placeholder = tr(enabledOnly ? 'shop.searchEnabled' : 'shop.searchPage');
            search.setAttribute('aria-label', search.placeholder);
            nav.setAttribute('aria-label', tr('shop.pages'));
        }
        function changeFilter(value) {
            if (value === enabledOnly) return;
            enabledOnly = value;
            search.value = '';
            updateLabels();
            render();
        }
        function renderPages() {
            nav.replaceChildren();
            nav.hidden = enabledOnly || loading || !!loadError || pages < 2;
            if (nav.hidden) return;
            function jump(target) {
                search.value = '';
                // 页码刷新时旧按钮会被移除，把键盘焦点移回列表上方。
                browse.focus({ preventScroll: true });
                load(target);
            }
            function arrow(key, target, cls = '') {
                const el = button(key, () => jump(target), 'quiet square StickerPP-pagination-prev-next ' + cls, key.slice(5), true);
                el.disabled = page === target || target < 1 || target > pages;
                nav.append(el);
            }
            arrow('shop.first', 1, 'edge');
            arrow('shop.previous', page - 1);
            const first = Math.max(1, Math.min(page - 2, pages - 4));
            for (let n = first; n <= Math.min(first + 4, pages); n++) {
                const active = n === page;
                const b = node('button', 'number ' + (active ? 'StickerPP-pagination-nowpage-button' : 'StickerPP-pagination-item-button'), n);
                b.type = 'button';
                b.setAttribute('aria-label', tr('shop.page', { page: n, pages }));
                if (active) b.setAttribute('aria-current', 'page');
                else b.addEventListener('click', () => jump(n));
                nav.append(b);
            }
            arrow('shop.next', page + 1);
            arrow('shop.last', pages, 'edge');
        }
        function cardFor(pack) {
            const { group, name } = pack;
            const card = node('button', 'sticker-item');
            card.type = 'button';
            card.dataset.id = group.id;
            const art = thumbnail(group.cover, 'sticker-item-img');
            card.title = String(group.desc || name);
            const status = node('span', 'selected');
            status.append(icon('check'), label('span', '', 'shop.enabled'));
            const meta = node('span', 'pack-line');
            meta.append(node('span', 'sticker-item-name', name), node('span', 'pack-count', tr('shop.count', { count: packSize(group) })));
            card.append(art, status, meta);
            card.addEventListener('click', () => detail(pack, card));
            return card;
        }
        function markEnabled() {
            const selected = new Set(onlineGroups.map(g => g.id));
            for (const el of list.querySelectorAll('.sticker-item')) {
                const on = selected.has(Number(el.dataset.id));
                el.querySelector('.selected').hidden = !on;
                el.dataset.enabled = String(on);
            }
            counter.textContent = onlineGroups.length;
        }
        function blank(message, symbol, retry = false) {
            const text = uiText(message);
            const el = node('div', 'empty');
            el.append(icon(symbol), node('p', '', text));
            if (retry) {
                const actions = node('div', 'error-actions');
                actions.append(button('ui.retry', () => load(page), 'soft retry', 'refresh'), sppDiagnostics.copyButton(loadReport));
                el.append(actions);
            }
            list.append(el);
            summary.textContent = text;
        }
        // 保留已有封面、加载进度与失败占位。输入关键词时只改可见性。
        function filterCards() {
            if (!cards.length) return;
            const query = searchTerm(search.value.trim());
            list.querySelector('.empty')?.remove();
            let count = 0;
            for (const { card, keywords } of cards) {
                card.hidden = !keywords.includes(query);
                if (!card.hidden) count++;
            }
            if (!count) blank('shop.noMatch', 'search');
            else summary.textContent = tr('shop.results', { count });
            view.body.scrollTop = 0;
        }
        function render(reset = true) {
            const oldScroll = view.body.scrollTop;
            const focus = view.dialog.getRootNode().activeElement?.dataset?.id;
            cards = [];
            list.replaceChildren();
            renderPages();
            list.setAttribute('aria-busy', String(!enabledOnly && loading));
            if (!enabledOnly && loading) {
                summary.textContent = tr('ui.loading');
                for (let i = 0; i < 10; i++) list.append(node('div', 'skeleton'));
                return;
            }
            if (!enabledOnly && loadError) { blank(loadError, 'warning', true); return; }
            const packs = enabledOnly ? onlineGroups.map(group => ({ group, name: packName(group) })) : entries;
            if (!packs.length) {
                blank(enabledOnly ? 'shop.noneEnabled' : 'shop.empty', 'sticker');
                return;
            }
            const fragment = document.createDocumentFragment();
            for (const pack of packs) {
                const { group, name } = pack;
                const card = cardFor(pack);
                const keywords = searchTerm([name, packName(group), group.id, group.desc].join('\n'));
                cards.push({ card, keywords, count: packSize(group) });
                fragment.append(card);
            }
            list.append(fragment);
            markEnabled();
            filterCards();
            view.body.scrollTop = reset ? 0 : oldScroll;
            if (focus) list.querySelector('[data-id="' + focus + '"]')?.focus({ preventScroll: true });
        }
        function load(target) {
            const turn = ++serial;
            request?.abort?.();
            loading = true;
            loadError = loadReport = null;
            page = target;
            render();
            const url = api + (unverified ? 'GetListR' : 'GetList') + '&page=' + page + '&perpage=' + perPage;
            const measure = sppDiagnostics.start('shop.loadError', { page, unverified });
            function finish(error, xhr, status) {
                if (turn !== serial || !view.active) return;
                loading = false;
                loadError = error;
                if (error) loadReport = sppDiagnostics.record(error, 'shop', { trace: measure(xhr, status) });
                if (!enabledOnly) render();
            }
            request = $.ajax({ url, type: 'POST', dataType: 'json', timeout: 15000 });
            request.done((result, status, xhr) => {
                if (turn !== serial || !view.active) return;
                const data = result?.data;
                if (result?.ret != 200 || !Array.isArray(data?.items)) {
                    finish(requestProblem('shop.loadError', { data: result }), xhr, status);
                    return;
                }
                const total = Number(data.total);
                pages = Number.isSafeInteger(total) && total > 0 ? Math.ceil(total / perPage) : 1;
                page = Math.max(1, Math.min(parseInt(data.page, 10) || target, pages));
                entries = [];
                const ids = new Set();
                for (const item of data.items) {
                    const group = item && parseOnlineGroup(item.id, item.content);
                    if (!group || ids.has(group.id)) continue;
                    ids.add(group.id);
                    entries.push({ group, name: String(item.title || packName(group)) });
                }
                finish(data.items.length && !entries.length ? 'shop.invalidList' : null, xhr, status);
            }).fail((xhr, status) => finish(requestProblem('shop.loadError', { xhr, status }), xhr, status));
        }
        search.addEventListener('input', filterCards);
        view.refresh = () => {
            updateLabels();
            if (!cards.length) { render(false); return; }
            // 换语言不重新创建封面或翻页按钮，以保留加载状态、键盘焦点和滚动位置。
            for (const { card, count } of cards) card.querySelector('.pack-count').textContent = tr('shop.count', { count });
            for (const b of nav.querySelectorAll('.number')) {
                b.setAttribute('aria-label', tr('shop.page', { page: b.textContent, pages }));
            }
            const visible = cards.filter(({ card }) => !card.hidden).length;
            summary.textContent = visible ? tr('shop.results', { count: visible }) : tr('shop.noMatch');
            const empty = list.querySelector('.empty p');
            if (empty) empty.textContent = summary.textContent;
        };
        view.sync = () => {
            if (api !== customize.onlineraw || unverified !== customize.notauthed) {
                api = customize.onlineraw;
                unverified = customize.notauthed;
                search.value = '';
                load(1);
            } else if (enabledOnly) { updateLabels(); render(false); }
            else markEnabled();
        };
        view.onClose = () => {
            current = null;
            ++serial;
            request?.abort?.();
        };
        updateLabels();
        view.open(browse);
        load(1);
    }

    function submit() {
        const view = sppUi.panel({ title: 'shop.submitTitle', kind: 'submit', symbol: 'upload' });
        const guide = node('section', 'stickerpp-submission-guide');
        const instructions = node('p', 'message');
        const address = 'Hazukikaguya@office.inari.site';
        const email = node('a', '', address);
        email.href = 'mailto:' + address;
        const fields = node('dl', 'guide-list');
        for (const [key, hintKey] of [
            ['shop.name', 'shop.nameHint'], ['shop.author', 'shop.authorHint'],
            ['shop.description', 'shop.exampleDescription'], ['shop.shortName', 'shop.shortNameHint'],
            ['shop.cover', 'shop.coverHint'], ['shop.archive', 'shop.archiveHint']
        ]) {
            fields.append(label('dt', '', key), label('dd', '', hintKey));
        }
        const example = node('details', 'sample');
        const summary = node('summary');
        summary.append(label('h3', '', 'shop.format'));
        const code = node('pre');
        example.append(summary, code);
        guide.append(instructions, fields, example);
        const uploads = node('section', 'archives');
        const hint = node('p', 'stickerpp-archive-hint');
        view.refresh = () => {
            const parts = tr('shop.email', { email: '{email}' }).split('{email}');
            instructions.replaceChildren(parts[0], email, parts[1] || '');
            code.textContent = JSON.stringify({
                id: 1, desc: tr('shop.exampleDescription'), cover: 'https://example.org/cover.png',
                name: '_Sample', title: tr('shop.exampleName'), addr: '_SampleList',
                numstart: [1, 1], numend: [11, 21], url1: ['https://example.org/a/', 'https://example.org/b/'], url2: ['.png', '.gif']
            }, null, 2);
            hint.textContent = tr('shop.uploadHint', { limit: '50 MB' });
        };
        view.body.append(guide, uploads);
        view.actions.append(footer());
        view.refresh();
        view.open();

        const session = localStorage.logindata;
        const guest = () => uploads.replaceChildren(label('p', 'muted', 'shop.signInHint'));
        if (!session) { guest(); return; }
        if (!accountData.ready()) { view.error(accountData.unavailable('dialog.verifyAccount')); return; }
        const [user_id, token] = JSON.parse(session);
        uploads.append(label('p', 'pending muted', 'ui.loading'));
        view.send('error.verify', { url: cApi + 'CheckSession&' + new URLSearchParams({ user_id, token }) }, data => {
            if (localStorage.logindata !== session) { view.error('common.accountChanged'); return; }
            if (data?.ret != 200) { view.error(requestProblem('error.verify', { data })); return; }
            if (data.data?.is_login != true || (data.data.user_id != null && String(data.data.user_id) !== String(user_id))) {
                view.error('error.session');
                return;
            }
            // 结果显示在同一弹窗，不向论坛的发帖表单添加字段。
            const form = node('form', 'archive-form');
            const result = node('iframe', 'result');
            const caption = label('p', 'muted result-label', 'shop.originalResponse');
            result.name = form.target = 'spp-upload-' + Date.now();
            result.dataset.sppTitle = 'shop.result';
            result.title = tr('shop.result');
            caption.hidden = result.hidden = true;
            form.method = 'POST';
            form.action = 'https://api.inari.site/?s=App.Examples_Upload.Go';
            form.enctype = 'multipart/form-data';
            const file = node('input');
            file.type = 'file';
            file.name = 'file';
            file.hidden = true;
            const name = label('span', 'stickerpp-archive-name', 'shop.noFile');
            name.setAttribute('aria-live', 'polite');
            const choose = button('shop.chooseFile', () => file.click(), 'stickerpp-choose-archive');
            const send = label('button', 'button primary', 'shop.upload');
            send.type = 'submit';
            send.disabled = true;
            function validate() {
                const archive = file.files[0];
                const tooBig = archive?.size > 50 * 1024 * 1024;
                send.disabled = !archive || tooBig;
                view.error(tooBig ? 'shop.fileSize' : '');
                return !send.disabled;
            }
            file.addEventListener('change', () => {
                const filename = file.files[0]?.name;
                if (filename) delete name.dataset.sppText;
                else name.dataset.sppText = 'shop.noFile';
                name.textContent = filename || tr('shop.noFile');
                caption.hidden = result.hidden = true;
                validate();
            });
            form.addEventListener('submit', event => {
                if (form.getAttribute('aria-busy') === 'true') {
                    event.preventDefault();
                } else if (localStorage.logindata !== session || !accountData.ready()) {
                    event.preventDefault();
                    view.error('common.accountChanged');
                } else if (!validate()) event.preventDefault();
                else {
                    // 论坛原有上传接口通过 iframe 返回结果。等待期间只锁定此表单。
                    caption.hidden = result.hidden = false;
                    form.setAttribute('aria-busy', 'true');
                    choose.disabled = send.disabled = true;
                    result.addEventListener('load', () => {
                        form.removeAttribute('aria-busy');
                        choose.disabled = send.disabled = false;
                    }, { once: true });
                    caption.scrollIntoView?.({ block: 'nearest' });
                    result.scrollIntoView?.({ block: 'nearest' });
                }
            });
            form.append(file, choose, name, send);
            uploads.replaceChildren(hint, form, caption, result);
        });
    }
    return { open, submit, sync: () => current?.sync() };
})();

// src/sticker-library.js
// 贴纸操作不刷新论坛页面，避免丢失多个编辑器里尚未提交的草稿。
const stickerLibrary = (() => {
    const { node, panel, button, thumbnail } = sppUi;
    function save(view, before, next, message) {
        if (before.session !== localStorage.logindata || before.account !== accountData.active ||
            before.raw !== accountData.getItem('userimgst')) {
            view.error('ui.changed');
            return;
        }
        try {
            if (next === null) accountData.removeItem('userimgst');
            else accountData.setItem('userimgst', JSON.stringify(next));
        } catch (exception) {
            view.error('library.writeFailed', null, exception);
            return;
        }
        view.close();
        refreshUserStickers();
        sppUi.success(message);
    }
    function snapshot() {
        return { raw: accountData.getItem('userimgst'), session: localStorage.logindata, account: accountData.active };
    }
    function contents() {
        const urls = readUserStickers();
        if (!urls || urls.some(url => typeof url !== 'string')) {
            sppUi.failure('common.invalidStickersT');
            return null;
        }
        return urls;
    }
    function address(value) {
        let url = value.trim();
        if (/^[\w.-]+\.[a-z]+\/./i.test(url)) url = 'https://' + url;
        else if (/^[\w/]+\/[\d/]+\.(png|jpe?g|gif|webp)$/i.test(url)) url = 'https://sticker.inari.site/usr/' + url;
        return isSyncStickerUrl(url) && /\.(?:png|jpe?g|gif|webp|bmp|tif)(?:$|[^a-z0-9])/i.test(url) ? url : null;
    }
    function add() {
        const urls = contents();
        if (!urls) return;
        const before = snapshot();
        const view = panel({ title: 'toolbar.add', kind: 'add', symbol: 'add' });
        const input = view.field('library.urls', {
            type: 'textarea', hint: 'dialog.addStickers', placeholder: 'https://example.org/1.png\nhttps://example.org/2.gif'
        });
        view.cancel();
        view.accept('toolbar.add', () => {
            // 保留单个网址里的逗号，如尺寸参数 ?size=80,60。
            const parts = input.value.split(/\r?\n|[,，、](?=\s*(?:https?:\/\/|[\w.-]+\.[a-z]+\/|[\w/]+\/[\d/]+\.))/i)
                .map(url => url.trim()).filter(Boolean);
            const added = parts.map(address);
            if (!added.length) { view.error('library.enterUrls', input); return; }
            const invalid = added.indexOf(null);
            if (invalid >= 0) {
                view.error({ key: 'library.invalidAt', params: { number: invalid + 1 } }, input);
                let start = 0;
                for (let n = 0; n < invalid; n++) start = input.value.indexOf(parts[n], start) + parts[n].length;
                start = input.value.indexOf(parts[invalid], start);
                input.setSelectionRange(start, start + parts[invalid].length);
                return;
            }
            save(view, before, [...urls, ...added], { key: 'library.added', params: { count: added.length } });
        }, 'primary', 'add');
        view.open(input);
    }
    function exportList() {
        const urls = contents();
        if (!urls) return;
        if (!urls.length) { sppUi.notice('dialog.emptyStickers'); return; }
        const view = panel({ title: 'toolbar.export', kind: 'export', symbol: 'copy' });
        const text = view.field('library.urls', { type: 'textarea', readOnly: true, value: urls.join(',') });
        view.cancel('shop.close');
        view.accept('library.copy', async () => {
            text.select();
            try {
                await navigator.clipboard.writeText(text.value);
                if (view.active) { view.close(); sppUi.success('library.copied'); }
            } catch (exception) {
                if (view.active) {
                    view.error('library.manualCopy', null, exception);
                    text.select();
                }
            }
        }, 'primary', 'copy');
        view.open(text);
        text.select();
    }

    function manage(deleting) {
        const urls = contents();
        if (!urls) return;
        if (!urls.length) { sppUi.notice('dialog.emptyStickers'); return; }
        const before = snapshot();
        const title = deleting ? 'toolbar.delete' : 'toolbar.edit';
        const view = panel({ title, kind: 'library', symbol: deleting ? 'trash' : 'edit', danger: deleting });
        const tools = node('div', 'library-tools');
        const index = view.field('library.index', { value: '1' });
        index.inputMode = 'numeric';
        const stats = node('span', 'muted');
        const gallery = node('div', 'gallery');
        const size = 18;
        let offset = 0;
        const prev = button('shop.previous', () => select(offset - size), 'quiet square', 'previous', true);
        const next = button('shop.next', () => select(offset + size), 'quiet square', 'next', true);
        prev.hidden = next.hidden = urls.length <= size;
        tools.append(index.closest('label'), stats, prev, next);
        view.body.append(tools, gallery);
        const replacement = !deleting && view.field('dialog.replacementUrl', { value: urls[0] });

        function selected() {
            const raw = normalizeDigits(index.value.trim());
            const n = Number(raw);
            return /^\d+$/.test(raw) && Number.isSafeInteger(n) && n >= 1 && n <= urls.length ? n - 1 : -1;
        }
        function draw() {
            const end = Math.min(urls.length, offset + size);
            stats.textContent = (offset + 1) + '–' + end + ' / ' + urls.length;
            prev.disabled = offset === 0;
            next.disabled = end === urls.length;
            gallery.replaceChildren();
            for (let n = offset; n < end; n++) {
                const tile = node('button', 'choice');
                tile.type = 'button';
                tile.title = urls[n];
                tile.append(thumbnail(urls[n], 'example'), node('span', 'index', n + 1));
                tile.addEventListener('click', () => select(n));
                gallery.append(tile);
            }
        }
        function update() {
            const n = selected();
            if (n >= 0) {
                const start = Math.floor(n / size) * size;
                if (start !== offset) { offset = start; draw(); }
                if (replacement) replacement.value = urls[n];
            }
            Array.from(gallery.children).forEach((el, i) => el.setAttribute('aria-pressed', String(offset + i === n)));
            view.error('');
        }
        function select(n) { index.value = n + 1; update(); }
        index.addEventListener('input', update);
        draw();
        update();
        if (deleting) {
            const clear = button('library.clear', () => {
                sppUi.ask({ title: 'library.clear', action: 'library.clear', message: 'dialog.confirmClear',
                    params: { count: urls.length }, done: () => save(view, before, null, tr('dialog.cleared')) });
            }, 'quiet danger-link', 'trash');
            clear.dataset.action = 'clear';
            view.actions.append(clear);
        }
        view.cancel();
        view.accept(deleting ? 'library.remove' : 'library.replace', () => {
            const n = selected();
            if (n < 0) { view.error({ key: 'dialog.indexRange', params: { count: urls.length } }, index); return; }
            const updated = urls.slice();
            if (deleting) updated.splice(n, 1);
            else {
                const url = address(replacement.value);
                if (!url) { view.error('dialog.invalidUrl', replacement); return; }
                updated[n] = url;
            }
            sppUi.ask({ title, action: deleting ? 'library.remove' : 'library.replace',
                message: deleting ? 'dialog.confirmDelete' : 'dialog.confirmReplace', params: { number: n + 1 },
                danger: deleting, symbol: deleting ? 'trash' : 'edit', done: () => save(view, before, updated) });
        });
        view.open(window.matchMedia?.('(pointer: coarse)').matches ? gallery.firstElementChild : index);
    }
    return { add, exportList, edit: () => manage(false), remove: () => manage(true) };
})();

// src/account-dialogs.js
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

// END GENERATED DIALOGS

// Bangumi 的非发帖页面无需启动看板或下载图片。
let mascot = siteControls.running && !isBangumiSite() ? setupMascot() : null;


// 在KF论坛：直接显示表情贴纸增强插件所属域名的图片而不是显示【请手动点击打开本图片】，修复旧的失效的表情贴纸的显示。
if (siteControls.running && isKF) {
    const legacyImages = [
        ['http://mistake.tech/emote/', 'http://sticker.inari.site/'],
        ['https://mistake.tech/emote/', 'https://sticker.inari.site/'],
        ['http://o6smnd6uw.bkt.clouddn.com/xds3/akari', 'https://sticker.inari.site/akarin/akarin'],
        ['http://o6smnd6uw.bkt.clouddn.com/xds/2233', 'https://sticker.inari.site/bili/2233'],
        ['http://o6smnd6uw.bkt.clouddn.com/lovelive/Lovelive2nd', 'https://sticker.inari.site/lovelive/Lovelive2nd'],
        ['http://smilell2.eclosionstudio.com/Small/Lovelive2nd', 'https://sticker.inari.site/lovelive/Lovelive2nd']
    ];
    for (const image of document.querySelectorAll('img[src]')) {
        const src = image.src;
        for (const [prefix, replacement] of legacyImages) {
            if (!src.startsWith(prefix)) continue;
            image.src = replacement + src.slice(prefix.length);
            break;
        }
    }
    document.body.querySelectorAll('.readtext a').forEach(i => {
        if (i.innerHTML === '<span class=\"k_f18\">请手动点击打开本图片</span>') {
            t = document.createElement("img"); t.src = i.href;
            if (t.src.match(/https:\/\/sticker.inari.site/)) { i.parentElement.replaceChild(t, i); }
            else if (t.src.match(/http:\/\/tb2.bdstatic.com\/tb\/editor\/images\/face/)) { i.parentElement.replaceChild(t, i); }
        }
    });
  /*  document.body.querySelectorAll('a').forEach(i => {
        if (i.innerHTML === '&lt;	wind_code_1	&gt;') {
            t = document.createElement("img"); t.src = i.href;
             i.parentElement.replaceChild(t, i);
        }
    });*/
    //<a href="https://sm.ms/image/1QrdSctTsVvjoRM" target="_blank">&lt;	wind_code_1	&gt;</a>
}
// 论坛工具操作当前表单最后编辑的字段，不跨框插入附件或切换模式。
function forumEditor(control) {
    const form = control.closest('form');
    const candidates = editors.filter(state => (!form || state.textArea.form === form) && isVisibleEditor(state));
    return chooseEditor(candidates);
}

if (siteControls.running) $(document).on('click', "a[title='回复此楼']", function (event) {
    if (handledReplies.has(event.originalEvent || event)) return;
    const state = forumEditor(this);
    const onclick = this.getAttribute('onclick');
    if (!state?.visual || !onclick) return;
    const quote = /postreply\(\s*'([^']*)'\s*,/.exec(onclick)?.[1];
    if (!quote) return;
    const block = document.createElement('fieldset');
    block.dataset.bbTag = 'quote';
    block.appendChild(document.createElement('legend')).textContent = 'quote:';
    block.appendChild(document.createTextNode(quote));
    state.editor.append(block, document.createElement('br'));
    syncVisual(state);
}).on('click', '[id^="att_span"] .abtn', function () {
    const match = /^att_span([1-9]\d*)$/.exec(this.closest('[id^="att_span"]').id);
    const state = forumEditor(this);
    if (!match || !state?.visual) return;
    const preview = attpath(match[1], 'upload', state.textArea);
    if (!preview) return;
    state.editor.insertAdjacentHTML('beforeend', preview);
    syncVisual(state);
});

// 在论坛的点击处理函数添加引用前，先将可视化草稿写回文本框。
function prepareMultiQuote(event) {
    if (prepareNativeReply(event)) return;
    const control = event.target.closest('a[title="多重回复"], button[title="多重回复"]');
    const reply = control || event.target.closest('a[title="回复此楼"], [id^="att_span"] .abtn');
    if (!reply) return;
    const state = forumEditor(reply);
    if (state?.markdown && !setMarkdown(state, false)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
    }
    if (control && state?.visual) setVisual(state, false);
}

// 杂项
// 附件编号独立于编辑器编号，更换文件时释放旧的预览地址。
const uploadPreviews = new WeakMap();
// 多个表单可能各有编号相同的附件，先查本表单，再兼容未绑定表单的全局控件。
function attachmentElement(selector, textArea) {
    const form = textArea?.form;
    const matches = Array.from(document.querySelectorAll(selector));
    const owner = node => node.form || node.closest('form');
    return (form && matches.find(node => owner(node) === form)) || matches.find(node => !owner(node));
}
function uploadPreview(id, textArea) {
    const selector = `input#attachment_${id}, input[name="attachment_${id}"]`;
    const input = attachmentElement(selector, textArea);
    const file = input && input.files && input.files[0];
    if (!file) return '';
    if (!file.type.startsWith('image/') || !URL.createObjectURL) return uploadfile;
    if (!uploadPreviews.has(input)) {
        const url = URL.createObjectURL(file);
        uploadPreviews.set(input, url);
        input.addEventListener('change', () => {
            URL.revokeObjectURL(url);
            uploadPreviews.delete(input);
        }, { once: true });
    }
    return uploadPreviews.get(input);
}

function attpath(id, type, textArea) {
    let path;
    if (type === 'upload') {
        path = uploadPreview(id, textArea);
    } else {
        const key = 'atturl_' + id;
        const source = attachmentElement('#' + key, textArea) || (typeof getObj === 'function' && getObj(key));
        const owner = source && (source.form || source.closest?.('form'));
        if (owner && owner !== textArea?.form) return '';
        if (!source) return '';
        path = (source.textContent || source.innerHTML || '').trim();
        if (path && !/\.(jpg|gif|png|bmp|jpeg|webp)(?:[?#]|$)/i.test(path)) {
            path = kfImgPath && typeof stylepath !== 'undefined' ? kfImgPath + '/' + stylepath + '/file/zip.gif' : uploadfile;
        }
    }
    if (!path) return '';
    const image = document.createElement('img');
    image.src = path;
    image.setAttribute('type', type + '_' + id);
    image.width = 240;
    return image.outerHTML;
}

function smilepath(id) {
    if (!kfImgPath) return '';
    const number = id - 9;
    const img = document.createElement('img');
    img.src = isKF ? `/${kfImgPath}/post/smile/em/em${number < 10 ? '0' : ''}${number}.gif`
        : `${kfImgPath}/post/smile/smallface/face${id}.gif`;
    img.setAttribute('smile', id);
    return img.outerHTML;
}

// 缺少记录表示尚未添加贴纸，解析失败时保留原始数据。
function readUserStickers(key = 'userimgst') {
    const raw = accountData.getItem(key);
    if (raw === null) return [];
    try {
        const stickers = JSON.parse(raw);
        return Array.isArray(stickers) ? stickers : null;
    } catch (error) {
        return null;
    }
}
// 上载&同步方法
const stickerBackupKey = 'userimgstBeforeRestore';

// 旧协议只用逗号分隔完整地址。链接自身可以包含逗号，但不能与分隔符混淆。
function isSyncStickerUrl(value) {
    if (typeof value !== 'string' || !/^https?:\/\/[^/?#\s]/i.test(value) ||
        /[\r\n<>"\\]|,\s*(?:,|$|[a-z][a-z\d+.-]*:)/i.test(value)) return false;
    try {
        const { pathname } = new URL(value);
        // 避免把图片地址后拼接的无效列表项当成文件名的一部分。
        return !/\.(?:png|jpe?g|gif|webp|bmp|tif),/i.test(pathname);
    } catch {
        return false;
    }
}

// 仅补齐缺失的组，手动刷新时才重新下载全部。所有请求成功后按输入顺序写入。
async function loadOnlineGroups(field, force = false) {
    const edited = field.value !== field.defaultValue;
    const draft = field.value.trim();
    syncSettings();
    const value = edited ? normalizeDigits(draft) : customize.olimglists.join(',');
    const ids = [...new Set((value.match(/\d+/g) || []).map(Number))];
    const key = ids.join(',');
    if (onlineLoad && onlineLoad.key === key && !force) return;
    cancelOnlineLoad();
    if ((value && (!ids.length || /[^\d\s,，、;；]/.test(value))) || ids.some(id => !Number.isSafeInteger(id) || id < 1)) {
        displaySettings(['olimglists']);
        sppUi.failure('error.packIds', { source: 'settings' });
        return false;
    }
    const byId = new Map(force ? [] : onlineGroups.map(group => [group.id, group]));
    const missing = ids.filter(id => !byId.has(id));
    if (!missing.length) {
        if (key !== customize.olimglists.join(',')) return saveOnlineGroups(ids.map(id => byId.get(id)));
        else displaySettings(['olimglists']);
        if (force && !ids.length) sppUi.notice('dialog.noOnlinePacks');
        return;
    }

    const load = { key, pending: new Set() };
    onlineLoad = load;
    $('.stickerpp-refresh-olimglists').prop('disabled', true);
    let index = 0;
    async function worker() {
        while (onlineLoad === load && index < missing.length) {
            const id = missing[index++];
            const measure = sppDiagnostics.start('error.packLoad');
            const request = $.ajax({ url: customize.onlineraw + 'Get&id=' + id, type: 'POST', dataType: 'json', timeout: 20000 });
            load.pending.add(request);
            const { data, xhr, status } = await new Promise(resolve => {
                request.done((data, status, xhr) => resolve({ data, status, xhr })).fail((xhr, status) => resolve({ xhr, status }));
            });
            load.pending.delete(request);
            if (onlineLoad !== load) return;
            const group = data?.ret == 200 && parseOnlineGroup(id, data.data?.content);
            if (!group) throw requestProblem('error.packLoad', { data, xhr, status, params: { id }, trace: measure(xhr, status) });
            byId.set(id, group);
        }
    }
    try {
        await Promise.all(Array.from({ length: Math.min(4, missing.length) }, worker));
        // 另一页的重置可能刚写入存储，storage 事件还在排队。
        syncSettings();
        if (onlineLoad !== load) return;
        if (!saveOnlineGroups(ids.map(id => byId.get(id)))) return false;
        if (force) sppUi.success('dialog.packsUpdated');
        return true;
    } catch (error) {
        if (onlineLoad !== load) return;
        cancelOnlineLoad();
        displaySettings(['olimglists']);
        sppUi.failure(error?.key === 'error.packLoad' ? error : 'error.savePacks', { source: 'settings', exception: error });
        return false;
    }
}


/**
 * 添加CSS
 */
const appendCss = function () {
    $('head').append(`<style>
   ${stickerImageCss}
   ${stickerToolbarCss}
   .stickerpp-output { font:13px/1.6 system-ui,sans-serif; overflow-wrap:anywhere; text-align:start; }
   .stickerpp-output [hidden] { display:none !important; }
   .stickerpp-output .stickerpp-md-source { display:block; width:100%; box-sizing:border-box; resize:vertical; min-height:10em; font:14px/1.55 ui-monospace,monospace; }
   .stickerpp-md-help { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-block:6px; }
   .stickerpp-warning { color:#b43119; padding:6px 0; }
   .stickerpp-copy-log { display:inline-flex; align-items:center; background:transparent; color:inherit; font:inherit; font-size:13px; cursor:pointer; padding:4px 8px; border:1px solid #8887; border-radius:7px; margin:3px 0; }
   .stickerpp-copy-log[hidden], .stickerpp-warning[hidden] + .stickerpp-copy-log { display:none!important; }
   .stickerpp-copy-log:hover, .stickerpp-copy-log:focus-visible { background:#8460e71a; border-color:#9275ee; }
   .stickerpp-preview { padding:10px; border:1px solid #9998; margin-block:8px; }
   .stickerpp-rendered, .stickerpp-bb-source { margin:5px 0; padding:8px; min-height:1.5em; max-height:22em; overflow:auto; }
   .stickerpp-bb-source { background:#8881; user-select:text; font:13px/1.55 ui-monospace,monospace; white-space:pre-wrap; }
   .stickerpp-rendered, .StickerPPHtmlEditer { white-space:pre-wrap; overflow-wrap:anywhere; }
   .stickerpp-rendered table, .StickerPPHtmlEditer table { white-space:normal; border-collapse:collapse; }
   .stickerpp-rendered :is(th,td), .StickerPPHtmlEditer :is(th,td) { white-space:pre-wrap; padding:3px 6px; border:1px solid #9998; }
   .stickerpp-rendered :is(pre,fieldset), .StickerPPHtmlEditer :is(pre,fieldset) { white-space:pre-wrap; padding:6px; min-width:0; margin:3px 0; border:1px solid #9998; }
   .stickerpp-rendered :is(img,video), .StickerPPHtmlEditer :is(img,video) { max-width:min(100%,500px); }
   .StickerPPHtmlEditer video {max-width:500px}
   </style>`);
    if (isKfMobile || isMobile) {
        $('head').append('<style>#readPage .stickerpp-container, #writeMessagePage .stickerpp-container { margin-top: -10px; }</style>');
    }
};


/**
 * 初始化
 */
function showProfileNotice() {
    if (configNotice) {
        sppUi.failure(configNotice, { source: 'settings' });
        configNotice = null;
    } else if (firstUse && !localStorage.logindata) {
        sppUi.notice(['dialog.firstUse', 'dialog.firstPacks'], 'info', 9600);
    }
}
const startEditorServices = function () {
    if (!accountData) {
        initializeProfile();
        uiLanguage = resolveLanguage(customize.language);
        menus = buildMenus();
        siteControls.menu();
        sppAppearance.refresh();
        sppUi.refresh();
        mascot = setupMascot();
        showProfileNotice();
    }
    appendCss();
    preferencesWindow.setup();
    window.addEventListener('languagechange', () => {
        if (customize.language === 'auto' && uiLanguage !== resolveLanguage('auto')) refreshLanguage();
    });
    accountData.resume();
    window.addEventListener('focus', () => { if (accountData.active) refreshAccount(); });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && editors.length) stickerImages.schedule();
    });
    window.addEventListener('online', () => { if (editors.length) stickerImages.schedule(); });
    document.addEventListener('click', prepareMultiQuote, true);
    document.addEventListener('submit', syncSubmittedEditors, true);
    document.addEventListener('reset', resetEditors, true);
    window.addEventListener('storage', event => {
        if (event.key === 'logindata' || event.key === null) accountData.resume();
        else if (!accountData.active && (event.key === 'userimgst' || event.key?.startsWith('StickersPP:guest:'))) refreshAccount();
        else syncSettings(event);
    });
};
siteControls.register();
if (siteControls.running) sppAppearance.watch();
if (accountData) showProfileNotice();
if (siteControls.running) watchEditorFields(startEditorServices);
