@echo off
cd /d "%~dp0"
echo AI UX Studio - http://127.0.0.1:4183/
echo Keep this window open while using the app. Press Ctrl+C to stop.
if not exist node_modules\vite\bin\vite.js (
 echo Install the locked dependencies first. See README.md.
 pause
 exit /b 1
)
if not exist dist\index.html (
 call npm.cmd run build
 if errorlevel 1 exit /b 1
)
call npm.cmd run preview -- --open
if errorlevel 1 pause
