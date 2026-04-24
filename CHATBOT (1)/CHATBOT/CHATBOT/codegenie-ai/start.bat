@echo off
setlocal
title CodeGenie AI — Platform Launcher
color 0B

echo.
echo  =====================================================
echo    CodeGenie AI  ^|  Starting Platform...
echo  =====================================================
echo.

:: Change to the folder where this bat file lives (handles any CWD)
cd /d "%~dp0"

:: Verify Node.js exists
where node >nul 2>&1
if %errorlevel% NEQ 0 (
    color 0C
    echo  [ERROR] Node.js is NOT installed or not in PATH.
    echo.
    echo  Download from:  https://nodejs.org
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%V in ('node --version 2^>^&1') do set NODE_VER=%%V
echo  [OK] Node.js %NODE_VER% detected
echo.

:: Run the launcher (uses cmd /c so it inherits this window's environment)
node "%~dp0start_bot.js"

echo.
if %errorlevel% NEQ 0 (
    color 0C
    echo  [ERROR] CodeGenie exited with an error (code %errorlevel%).
    echo  Check the output above for details.
)

pause
endlocal
