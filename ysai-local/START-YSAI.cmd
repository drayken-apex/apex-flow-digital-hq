@echo off
setlocal
cd /d "%~dp0.."
echo =========================================
echo   YSAI LOCAL INTELLIGENCE SETUP
echo =========================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\ysai-local\Start-YSAI.ps1"
if errorlevel 1 (
  echo.
  echo Setup could not finish. Read the error above.
  echo This process does not edit your production Apex environment.
  pause
  exit /b 1
)
echo.
echo YSAI local Core setup completed.
echo Install and open YSAI Desktop, then set Core URL to:
echo http://127.0.0.1:8787
echo.
echo To view your owner recovery token on THIS COMPUTER ONLY,
echo run ysai-local\Show-Owner-Token.ps1 from PowerShell.
pause
