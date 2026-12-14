# Stickers PlusPlus 2.2.0

给论坛回复框添加贴纸、图片上传、富文本编辑和 Markdown → BBCode 转换。

**[从 GitHub 安装](https://raw.githubusercontent.com/HazukiKaguya/Stickers_PlusPlus/master/Stickerspp.user.js)** · [Greasy Fork](https://greasyfork.org/zh-CN/scripts/448465) · [更新说明](#220-更新说明)

使用脚本管理器任选一个渠道安装，刷新帖子即可使用。已有用户直接更新原脚本。

## 功能演示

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

## 2.2.0 更新说明

- **界面**　重做工具栏、商店和设置弹窗，新增分站配色、深浅模式、繁体中文、日语和英语。
- **编辑**　新增 Markdown 转 BBCode、源码预览和复制。多个回复框各自保留草稿，修复引用覆盖正文和手机快捷回复焦点丢失。
- **图片**　支持按需加载、跨站缓存和空闲预加载。看板娘的透明区域可点击穿透，手机端自动避让编辑区。
- **同步**　同一浏览器内使用同一份脚本、登录同一插件账号，可跨论坛共享贴纸、分组和设置。跨设备云端备份仍只包含自定义贴纸列表。
- **升级与排错**　旧配置自动补齐外观设置，保留已有贴纸、分组和偏好。报错时可一键复制脱敏日志。

[历史更新](CHANGELOG.md) · [Vultr 赞助链接一](https://www.vultr.com/?ref=7365869) · [赞助链接二](https://www.vultr.com/?ref=9023177-8H)
