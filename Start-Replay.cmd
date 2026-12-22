@echo off
cd /d "%~dp0"
echo Saved checkout replay only. No guest request is needed.
echo Open http://127.0.0.1:5184/tests/replay.html and keep this window open.
echo Press Ctrl+C to stop. If port 5184 is occupied, close that preview first.
call npm.cmd run dev -- --open /tests/replay.html
if errorlevel 1 pause
