#!/bin/bash

# 注册 ytdlp:// 协议处理脚本
# 将应用注册为 ytdlp 协议的处理器

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_NAME="ht-dlp-ui"
DESKTOP_FILE_NAME="ht-dlp-ui-m3u8dl.desktop"

# 动态查找 release 目录中的可执行文件
find_app_path() {
    local app_path
    app_path=$(find "$SCRIPT_DIR/release" -name "$APP_NAME" -type f -executable 2>/dev/null | head -n 1)
    if [ -z "$app_path" ]; then
        echo "错误：未找到 $APP_NAME 可执行文件"
        echo "请确保已运行 'npm run build' 生成 release 目录"
        exit 1
    fi
    echo "$app_path"
}

# 创建 .desktop 文件
create_desktop_file() {
    local app_path
    app_path=$(find_app_path)
    
    local desktop_dir="$HOME/.local/share/applications"
    local desktop_path="$desktop_dir/$DESKTOP_FILE_NAME"
    
    mkdir -p "$desktop_dir"
    
    cat > "$desktop_path" << EOF
[Desktop Entry]
Name=HT-DLP-UI m3u8dl Handler
Exec=$app_path %u
Type=Application
Terminal=false
MimeType=x-scheme-handler/m3u8dl;
Icon=applications-internet
Comment=Handle m3u8dl:// protocol for ht-dlp-ui
Categories=Network;
NoDisplay=true
EOF
    
    chmod +x "$desktop_path"
    echo "创建: $desktop_path"
}

# 注册 MIME 关联
register_mime() {
    local desktop_path="$HOME/.local/share/applications/$DESKTOP_FILE_NAME"
    
    # 使用 xdg-mime 注册协议
    xdg-mime default "$DESKTOP_FILE_NAME" x-scheme-handler/m3u8dl 2>/dev/null || {
        # 如果 xdg-mime 失败，手动更新 mimeapps.list
        local mimeapps_dir="$HOME/.config"
        local mimeapps_file="$mimeapps_dir/mimeapps.list"
        
        mkdir -p "$mimeapps_dir"
        
        # 移除旧关联
        if [ -f "$mimeapps_file" ]; then
            grep -v "^x-scheme-handler/ytdlp=" "$mimeapps_file" > "$mimeapps_file.tmp" 2>/dev/null || true
            mv "$mimeapps_file.tmp" "$mimeapps_file" 2>/dev/null || true
        fi
        
        # 添加新关联
        echo "x-scheme-handler/m3u8dl=$DESKTOP_FILE_NAME" >> "$mimeapps_file"
    }
    
    # 更新桌面数据库
    update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
}

# 主流程
main() {
    echo "=== 注册 m3u8dl:// 协议 ==="
    echo ""
    
    create_desktop_file
    register_mime
    
    echo ""
    echo "✓ 协议注册完成"
    echo ""
    echo "测试命令:"
    echo '  xdg-open '"'"'m3u8dl://"https://example.com/video.mp4" --save-name "test"'"'"''
    echo ""
    echo "注销命令:"
    echo "  rm ~/.local/share/applications/$DESKTOP_FILE_NAME"
    echo "  sed -i '/x-scheme-handler\/m3u8dl=/d' ~/.config/mimeapps.list"
}

main "$@"
