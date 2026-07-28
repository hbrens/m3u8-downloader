# HT-DLP UI

Linux 桌面端的 yt-dlp 下载管理器，提供图形界面控制和任务管理。

## 为什么做这个

- **Linux 缺乏好用的 m3u8 下载工具**：N_m3u8DL-RE 没有 Linux 图形界面，命令行操作不便
- **配合猫抓浏览器扩展**：注册 `m3u8dl://` 自定义协议，让猫抓能直接调用，但**实际下载使用 yt-dlp**
- **可视化管理**：下载进度、任务队列、历史记录一目了然

> 注意：虽然协议名是 `m3u8dl`，但底层调用的是 yt-dlp。这个命名是为了兼容猫抓扩展的自定义协议配置。

## 功能

- **猫抓对接**：注册 `m3u8dl://` 协议，一键发送下载任务
- **下载管理**：添加、开始、取消、删除、重试任务
- **实时进度**：显示下载进度、速度、ETA、分片进度
- **顺序队列**：任务按添加顺序依次下载
- **并发分片**：m3u8 分片并发下载（工具栏可选 1~3，传给 yt-dlp `-N`）
- **统一 MP4 输出**：自动清理非法文件名、截断超长文件名，强制合并为 MP4
- **任务持久化**：任务列表自动保存，重启不丢失
- **任务筛选**：按状态筛选（等待中、下载中、已完成、失败）
- **系统托盘**：最小化到托盘，后台运行
- **桌面通知**：下载完成推送通知
- **单实例**：防止多开，协议请求自动转发到已有实例

## 前置要求

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) 已安装并在 PATH 中
- Node.js 18+

## 开发

```bash
npm install
npm run dev        # 仅启动 Vite 开发服务器（渲染进程），不会拉起 Electron
```

完整运行 Electron 应用需先打包，再用项目根目录的脚本启动（带控制台日志输出）：

```bash
npm run build
./run-with-log.sh
```

主进程日志同时写入 `~/.config/ht-dlp-ui/app.log`。

## 打包

```bash
npm run build      # vue-tsc 类型检查 → vite build → electron-builder
```

产物输出到 `release/<版本号>/`（Linux 目标为 AppImage + unpacked 目录）。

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
- Vue Router + Pinia
- Lucide Vue Next
- yt-dlp（CLI）
