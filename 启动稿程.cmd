@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动稿程同步服务（端口 8787）...
start "gaocheng-server" cmd /c "npm.cmd run server"
timeout /t 2 >nul
start "" http://127.0.0.1:8787
echo.
echo 网页端：http://127.0.0.1:8787
echo 手机端：保持 USB 连接，另开窗口执行 adb reverse tcp:8787 tcp:8787
echo 关闭这个窗口不会停服务；要停服务请关掉标题为 gaocheng-server 的窗口。
timeout /t 5 >nul
