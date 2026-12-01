@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22 or newer, then reopen Start-Town.cmd.
  pause
  exit /b 1
)
echo Open the localhost address printed below in your browser.
echo Keep this window open while the town is running.
node server.mjs
if errorlevel 1 pause
