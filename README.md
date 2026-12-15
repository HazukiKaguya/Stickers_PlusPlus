# Stickers PlusPlus 2.2.1

给论坛回复框添加贴纸、图片上传、富文本编辑和 Markdown → BBCode 转换。

**[从 GitHub 安装](https://raw.githubusercontent.com/HazukiKaguya/Stickers_PlusPlus/master/Stickerspp.user.js)** · [Greasy Fork](https://greasyfork.org/zh-CN/scripts/448465) · [更新说明](#221-更新说明)

使用脚本管理器任选一个渠道安装，刷新帖子即可使用。已有用户直接更新原脚本。

## 功能演示

点工具栏右侧的箭头收成一行，左右滑动切换分组。展开后可以继续用 Markdown、富文本和预览。

![紧凑工具栏与 Bangumi 表情入口](img/toolbar-compact.png)

只想在几个论坛使用？打开 **脚本管理器菜单 → 站点与工具栏**，把「所有网站的默认设置」改为「停用」，再为常用网站单独选择「紧凑工具栏」或「完整工具栏」。启用或停用后手动刷新页面。

也可以从 **个性设置 → 常规 → 管理站点** 进入。站点规则保存在当前脚本管理器中，按域名分别生效。没有脚本菜单时，按 `Alt+Shift+S` 或在网址末尾加 `#stickerspp-settings` 后刷新即可恢复设置入口。

点开分组，贴纸会分批加载。遇到加载失败的图片，点橙色箭头重试。插入贴纸后，点「预览」查看发帖效果。

![贴纸分批加载、单张重试、插入回复和 BBCode 预览](img/sticker-loading.gif)

| 贴纸商店 | 分站配色 |
| --- | --- |
| ![预览并启用表情组](img/sticker-shop.png) | ![为当前网站选择主题色和明暗模式](img/appearance-light.png) |
| **全部分组 → 贴纸商店**，预览后启用喜欢的表情组。 | **个性设置 → 外观**，为每个论坛单独选择颜色，也可跟随系统。 |

| 富文本编辑 | 管理贴纸 |
| --- | --- |
| ![在富文本编辑器中排版标题、引用、彩色文字和贴纸](img/toolbar-rich.png) | ![按序号或缩略图选择贴纸并替换图片地址](img/sticker-manager.png) |

| 手机快捷回复 | 深色模式 | 复制排错日志 |
| --- | --- | --- |
| ![手机快捷回复框中展开我的贴纸](img/forum-mobile-reply.png) | ![为本站选择深色模式和主题色](img/appearance-mobile-dark.png) | ![选择一条报错记录，预览并复制脱敏日志](img/sticker-diagnostics.png) |

### 在只支持 BBCode 的论坛写 Markdown

选择 **Markdown → BBCode**，输入 Markdown，在「预览」里核对排版和提交源码。用论坛原来的按钮发帖，也可以点「复制源码」。

| 输入 | 提交 |
| --- | --- |
| `**粗体**` | `[b]粗体[/b]` |
| `![图](https://a.test/p)` | `[img]https://a.test/p[/img]` |

## 2.2.1 更新说明

- **云同步**　注册成功但未返回令牌时，提示直接登录。区分账号已注册、用户名或密码格式错误、注册关闭和请求过频。登录和注册改用 POST 表单提交凭据。
- **Bangumi**　支持 bgm.tv、bangumi.tv 和 chii.in 的讨论、楼中楼与单集吐槽。新增 102 个电视表情，适配删除线、剧透遮罩和像素字号。
- **工具栏**　新增单行紧凑模式、全局默认设置和单站开关。收起或展开不会丢失草稿和选区。

[历史更新](CHANGELOG.md) · [Vultr 赞助链接一](https://www.vultr.com/?ref=7365869) · [赞助链接二](https://www.vultr.com/?ref=9023177-8H)
