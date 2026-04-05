# HT-DLP UI

猫抓浏览器扩展 + yt-dlp 下载管理器（Linux 桌面应用）

通过自定义 `m3u8dl://` 协议对接猫抓浏览器扩展，调用 yt-dlp 实现 m3u8 / 视频下载管理。

## 功能

- **自定义协议**：注册 `m3u8dl://` 协议，猫抓扩展可一键发送下载任务
- **下载列表管理**：添加、开始、暂停、删除、重试任务
- **实时进度**：解析 yt-dlp 输出显示下载进度、速度、ETA
- **并发控制**：支持设置最大并发下载数
- **任务持久化**：任务列表自动保存，重启不丢失
- **任务筛选**：支持按状态筛选（全部、等待中、下载中、已完成、失败）
- **系统托盘**：最小化到托盘，关闭窗口不退出
- **桌面通知**：下载完成时推送系统通知
- **单实例**：防止多开，新协议请求转发到已有实例
- **日志记录**：应用日志写入文件，便于排查问题

## 前置要求

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) 已安装
- Node.js 18+

## 开发

```bash
npm install
npm run dev
```

## 打包

```bash
npm run build
```

## 猫抓配置

在猫抓扩展的「自定义协议」设置中：

- **协议名：** `m3u8dl`
- **参数模板：**
```bash
"${url}" --save-name "${title}" ${referer|exists:--headers "Referer:*"}
```

在应用的「设置」页面点击「注册 m3u8dl:// 协议」完成系统协议注册。

## 技术栈

- Electron + Vite + Vue 3 + TypeScript
- Vue Router
- Pinia
- Lucide Vue Next (图标)
- electron-store
- yt-dlp (CLI)
