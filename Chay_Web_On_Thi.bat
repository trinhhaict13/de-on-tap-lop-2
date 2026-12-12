@echo off
chcp 65001 >nul
title Phong On Thi Tieng Anh Lop 2
cd /d "%~dp0"
echo ========================================================
echo   DANG KHOI DONG WEBAPP ON THI TIENG ANH LOP 2...
echo ========================================================
start "Server On Thi Lop 2" cmd /k "node server.js"
timeout /t 2 >nul
start "" "http://localhost:3020"
echo.
echo Dang tao them duong link Online (Cloudflare) de gui Zalo cho cac ban...
echo (Hay copy duong link https://....trycloudflare.com hien ra ben duoi!)
echo.
npx --yes cloudflared tunnel --url http://localhost:3020
pause
