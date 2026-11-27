@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   Everyday - 登录 Expo 账号
echo   请输入你在 iPhone 的 Expo Go 里注册的账号和密码
echo   (注意：输入密码时屏幕不会显示星号，输完直接按回车即可)
echo ==========================================
echo.
call npx.cmd expo login
echo.
echo 登录完成后，关闭此窗口，再重新双击 start-everyday.bat 即可！
pause
