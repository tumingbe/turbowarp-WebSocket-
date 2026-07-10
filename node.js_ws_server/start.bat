@echo off
chcp 65001 >nul
echo ======================================
echo TurboWarp局域网WebSocket服务一键启动脚本
echo ======================================
echo 请先安装Node.js！！！
echo.

:: 判断是否已存在node_modules，不存在才安装依赖
if not exist "node_modules\" (
    echo 未检测到依赖包，开始初始化安装
    echo [1/2] npm init -y
    call npm init -y
    if %errorlevel% neq 0 (
        echo 错误：未安装 Node.js！
        pause
        exit /b
    )
    echo [2/2] npm install ws
    call npm install ws
    echo 依赖安装完成
    echo.
) else (
    echo 已存在依赖，跳过安装步骤
    echo.
)

echo 正在启动服务器...
node server.js

echo 服务器已关闭，按任意键退出
pause >nul