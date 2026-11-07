@echo off
setlocal
cd /d "%~dp0.."
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\ysai-local\Run-YSAI-Exam.ps1"
if errorlevel 1 echo Some tests were blocked or failed. Review the report before enabling autonomy.
pause
