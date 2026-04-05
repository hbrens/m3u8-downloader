#!/bin/bash
# 启动 HT-DLP UI 并显示控制台输出

APP_DIR="$(cd "$(dirname "$0")/release/0.0.0/linux-unpacked" && pwd)"
echo "=== HT-DLP UI 启动 ==="
echo "工作目录: $APP_DIR"
echo "启动参数: $@"
echo ""

cd "$APP_DIR"
"$APP_DIR/ht-dlp-ui" "$@" 2>&1

echo ""
echo "=== 应用已退出 (exit code: $?) ==="
read -p "按回车键关闭..."
