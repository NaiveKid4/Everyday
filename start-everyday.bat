@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================================
echo   Everyday - iPhone Safari 桌面版启动器 (免登录)
echo   1. 请确保电脑和 iPhone 连在同一个 Wi-Fi 下
echo   2. 在 iPhone Safari 打开: http://192.168.1.3:8088
echo   3. 点击 Safari 底部分享按钮 -^> 添加到主屏幕
echo ==========================================================
echo.
call npx.cmd expo start --web --port 8088
pause
