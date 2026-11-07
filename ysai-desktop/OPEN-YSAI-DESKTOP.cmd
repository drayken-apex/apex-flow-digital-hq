@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required.
  echo Install it from https://nodejs.org and run this launcher again.
  pause
  exit /b 1
)
if not exist "node_modules\electron\package.json" (
  echo Installing YSAI Desktop dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Installation failed.
    pause
    exit /b 1
  )
)
call npm start
if errorlevel 1 pause
