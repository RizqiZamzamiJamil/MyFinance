@REM Wrapper CMD untuk menjalankan proses pembuatan installer Windows.
@echo off
setlocal

set "PACKAGE_VERSION=%~1"
if not defined PACKAGE_VERSION set "PACKAGE_VERSION=1.1.0"

REM package.ps1 menangani publish .NET, build React, dan packaging Velopack.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0package.ps1" -Version "%PACKAGE_VERSION%"
set "PACKAGE_EXIT_CODE=%ERRORLEVEL%"

REM Kembalikan exit code agar CMD mengetahui apakah packaging berhasil atau gagal.
endlocal & exit /b %PACKAGE_EXIT_CODE%
