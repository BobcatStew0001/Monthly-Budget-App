@echo off
rem Builds the desktop app and a zip to share. Run this from the folder with BudgetApp.csproj.
setlocal
cd /d "%~dp0"

echo [1/3] Building the React pages...
cd Budget_App_Frontend
call npm install || goto :failed
call npx vite build --outDir ../wwwroot --emptyOutDir || goto :failed
cd ..

echo [2/3] Building BudgetTracker.exe...
if exist publish rmdir /s /q publish
dotnet publish BudgetApp.csproj -c Release -r win-x64 --self-contained -o publish\BudgetTracker || goto :failed

echo [3/3] Creating the zip...
powershell -NoProfile -Command "Compress-Archive -Path 'publish\BudgetTracker' -DestinationPath 'publish\BudgetTracker.zip' -Force" || goto :failed

echo.
echo Done.
echo   Open the app:  publish\BudgetTracker\BudgetTracker.exe
echo   Share a copy:  publish\BudgetTracker.zip
pause
exit /b 0

:failed
echo.
echo Build failed. The error is above.
pause
exit /b 1
