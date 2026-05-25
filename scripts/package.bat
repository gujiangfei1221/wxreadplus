@echo off
setlocal enabledelayedexpansion

:: 项目根目录
set "ROOT_DIR=%~dp0.."
set "APP_NAME=wxread-plus"
set "RELEASE_DIR=%ROOT_DIR%\release"
set "TARGET_DIR=%ROOT_DIR%\src-tauri\target\release"

cd /d "%ROOT_DIR%"

:: ===== 定位 pnpm =====
echo ==^> Locating pnpm
set "PNPM_CMD="

:: 1) PATH 中直接有
where pnpm >nul 2>&1
if %errorlevel% equ 0 (
    set "PNPM_CMD=pnpm"
    goto :pnpm_ready
)

:: 2) 从 npm 全局 prefix 找
for /f "delims=" %%i in ('npm config get prefix 2^>nul') do set "NPM_PREFIX=%%i"
if defined NPM_PREFIX (
    if exist "!NPM_PREFIX!\pnpm.cmd" (
        set "PNPM_CMD=!NPM_PREFIX!\pnpm.cmd"
        :: 把 npm prefix 加到本次会话 PATH，避免子进程再找不到
        set "PATH=!NPM_PREFIX!;!PATH!"
        goto :pnpm_ready
    )
)

:: 3) 兜底：常见安装位置
if exist "%APPDATA%\npm\pnpm.cmd" (
    set "PNPM_CMD=%APPDATA%\npm\pnpm.cmd"
    set "PATH=%APPDATA%\npm;!PATH!"
    goto :pnpm_ready
)

echo [ERROR] pnpm not found. Please install it: npm install -g pnpm
goto :fail

:pnpm_ready
echo Using pnpm: %PNPM_CMD%
call "%PNPM_CMD%" --version
echo.

:: ===== 打包流程 =====
echo ==^> Installing dependencies
call "%PNPM_CMD%" install --frozen-lockfile
if errorlevel 1 (
    echo [ERROR] pnpm install failed
    goto :fail
)

echo ==^> Running tests
call "%PNPM_CMD%" test
if errorlevel 1 (
    echo [ERROR] tests failed
    goto :fail
)

echo ==^> Building frontend
call "%PNPM_CMD%" build
if errorlevel 1 (
    echo [ERROR] frontend build failed
    goto :fail
)

echo ==^> Building Tauri app
call "%PNPM_CMD%" tauri build --bundles nsis --no-sign --ci
if errorlevel 1 (
    echo [ERROR] tauri build failed
    goto :fail
)

echo ==^> Preparing release directory
if exist "%RELEASE_DIR%" rmdir /s /q "%RELEASE_DIR%"
mkdir "%RELEASE_DIR%"

set "EXE_PATH=%TARGET_DIR%\%APP_NAME%.exe"
if not exist "%EXE_PATH%" (
    echo [ERROR] Expected binary not found: %EXE_PATH%
    goto :fail
)
copy /y "%EXE_PATH%" "%RELEASE_DIR%\%APP_NAME%.exe" >nul
echo Packaged binary: %RELEASE_DIR%\%APP_NAME%.exe

set "NSIS_DIR=%TARGET_DIR%\bundle\nsis"
if exist "%NSIS_DIR%" (
    for %%f in ("%NSIS_DIR%\*.exe") do (
        copy /y "%%f" "%RELEASE_DIR%\" >nul
        echo Packaged installer: %RELEASE_DIR%\%%~nxf
    )
)

echo.
echo ==^> Done! Release files are in: %RELEASE_DIR%
echo.
dir "%RELEASE_DIR%"
echo.
echo Packaging completed successfully!
echo.
pause
endlocal
exit /b 0

:fail
echo.
echo ==^> Packaging FAILED. See error above.
echo.
pause
endlocal
exit /b 1
