@echo off
setlocal
set ROOT=%cd%

echo.
echo ╔══════════════════════════════════════════════╗
echo ║     CodeGenie AI — Build ^& Install           ║
echo ╚══════════════════════════════════════════════╝
echo.

:: Step 1: Build React app as single bundled HTML
echo [1/3] Building Webview...
cd /d "%ROOT%\client"
call npm run build
if %ERRORLEVEL% neq 0 ( echo ERROR: React build failed & pause & exit /b 1 )

:: Step 2: Sync into extension
echo [2/3] Syncing to extension...
set DEST=%ROOT%\vscode-extension\webview-ui\dist
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%ROOT%\client\dist\index.html" "%DEST%\index.html" >nul
echo Done.

:: Step 3: Package + install into VS Code
echo [3/3] Installing extension into VS Code...
cd /d "%ROOT%\vscode-extension"
:: Use npx to ensure vsce is available without global installation
call npx @vscode/vsce package --no-dependencies --allow-missing-repository --out codegenie-ai.vsix --no-rewrite-relative-links
if %ERRORLEVEL% neq 0 ( echo ERROR: Extension packaging failed & pause & exit /b 1 )
code --install-extension codegenie-ai.vsix --force

echo.
echo ══════════════════════════════════════════════
echo  Extension installed! 
echo  Reload VS Code: Ctrl+Shift+P → Reload Window
echo ══════════════════════════════════════════════
pause
