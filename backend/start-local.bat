@echo off
chcp 65001 >nul
echo ==========================================
echo  不老基后端服务 - 本地开发模式
echo ==========================================
echo.
echo 正在启动后端服务（连接远程数据库）...
echo.

set NODE_ENV=local
node server-complete.js

pause
