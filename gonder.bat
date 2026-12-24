@echo off
cd /d "%~dp0"
title Bio-Decay gonder
git add -A
git status --short
echo.
set /p mesaj=Ne degisti? 
if "%mesaj%"=="" goto son
git commit -m "%mesaj%"
git push
:son
pause
