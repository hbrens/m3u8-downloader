# Jable 一键下载 - 油猴脚本

## 安装（只需做一次，30秒）

### 1. 装脚本管理器
- **Chrome / Edge / Brave**: 打开 Chrome 应用商店搜 `Tampermonkey` → 添加扩展
- **Firefox**: 附加组件搜 `Tampermonkey`
- 替代品 `Violentmonkey` 也行，更轻量

### 2. 装本脚本
- 点击浏览器右上角 Tampermonkey 图标 → `添加新脚本`
- 把 `jable-one-click.user.js` 的内容全选复制粘贴进去 → `Ctrl+S` 保存
- 或者直接把 `jable-one-click.user.js` 拖到 `chrome://extensions` 已开启开发者模式的页面（部分浏览器支持）

### 3. 使用
- **详情页** `jable.tv/videos/xxx`：标题旁边会出现紫色 `⬇ 一键下载` 按钮，点一下直接唤起 HT-DLP UI 下载
- **列表页** `jable.tv/categories/...`：每个封面右下角悬浮 `⬇` 小按钮，鼠标放上去显示，点一下不用进详情页就能下

## 原理
脚本在已过 Cloudflare 盾的浏览器上下文里正则提取 `var hlsUrl = '...m3u8'`，然后触发 `m3u8dl://` 协议，和猫抓等价但省 4 步。

## 常见问题
- 按钮没出现：刷新页面，或检查 Tampermonkey 是否在 jable.tv 上已启用
- 提示“未找到 m3u8”：等 2 秒再点，Cloudflare 首次加载较慢
- 依然 403：m3u8 链接本身可能过期，刷新详情页重试
