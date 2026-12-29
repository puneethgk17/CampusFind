@echo off
setlocal
cd /d "%~dp0"
set "NODE_EXE=node"
where node >nul 2>nul
if not errorlevel 1 goto start
set "FRAMEWORK="
set "RUNTIME_FILE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\selected-framework"
if exist "%RUNTIME_FILE%" set /p FRAMEWORK=<"%RUNTIME_FILE%"
if defined FRAMEWORK if exist "%FRAMEWORK%\dependencies\node\bin\node.exe" (
  set "NODE_EXE=%FRAMEWORK%\dependencies\node\bin\node.exe"
  goto start
)
echo Install Node.js 24 LTS from https://nodejs.org/ then open this file again.
pause
exit /b 1
:start
"%NODE_EXE%" server.js
pause
