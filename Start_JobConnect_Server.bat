@echo off
title JobConnect Portal Server
pushd "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js was not found in PATH.
    echo Please install Node.js 22+ from https://nodejs.org/ or run via XAMPP Apache + MySQL.
    pause
    exit /b 1
)

echo Starting JobConnect server...
echo Opening http://127.0.0.1:8795/index.html and Database Viewer http://127.0.0.1:8795/admin.html
echo.

start "" "http://127.0.0.1:8795/index.html"
node "%~dp0server.js"

echo.
echo Server stopped.
pause
popd
