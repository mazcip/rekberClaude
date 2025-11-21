@echo off
echo ================================================
echo 🚀 Rekber SaaS Platform - Quick Start (Windows)
echo ================================================
echo.

REM Check Node.js
echo 📦 Checking Node.js...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js not found!
    echo Please install Node.js v16+ from https://nodejs.org
    pause
    exit /b 1
)
node -v
echo ✅ Node.js found
echo.

REM Check npm
echo 📦 Checking npm...
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ npm not found!
    pause
    exit /b 1
)
npm -v
echo ✅ npm found
echo.

REM Check MySQL
echo 🗄️  Checking MySQL...
where mysql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  MySQL command not found
    echo Make sure MySQL is installed and running (XAMPP/WAMP)
) else (
    echo ✅ MySQL found
)
echo.

echo ⚠️  Important: Make sure MySQL is running!
echo    - XAMPP users: Start MySQL from XAMPP Control Panel
echo    - WAMP users: Start MySQL from WAMP Control Panel
echo.
pause

REM Install Backend
echo 📦 Installing backend dependencies...
cd rekber-backend
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Backend installation failed
    pause
    exit /b 1
)
echo ✅ Backend dependencies installed
cd ..
echo.

REM Install Frontend
echo 📦 Installing frontend dependencies...
cd Frontend
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Frontend installation failed
    pause
    exit /b 1
)
echo ✅ Frontend dependencies installed
cd ..
echo.

echo ================================================
echo ✅ Installation Complete!
echo ================================================
echo.
echo Next steps:
echo.
echo 1. Import database:
echo    - Open phpMyAdmin (http://localhost/phpmyadmin)
echo    - Create database 'rekber_app_db'
echo    - Import 'init.sql' file
echo.
echo 2. Start servers:
echo    - Open 2 command prompts
echo    - In first: cd rekber-backend && npm run dev
echo    - In second: cd Frontend && npm run dev
echo.
echo 3. Access admin panel:
echo    - URL: http://localhost:3001
echo    - Username: bhara
echo    - Password: password123
echo.
echo Or run 'start-servers.bat' to start both servers automatically
echo.
pause

REM Create server start script
echo @echo off > start-servers.bat
echo echo Starting Backend... >> start-servers.bat
echo start "Rekber Backend" cmd /k "cd rekber-backend && npm run dev" >> start-servers.bat
echo timeout /t 3 >> start-servers.bat
echo echo Starting Frontend... >> start-servers.bat
echo start "Rekber Frontend" cmd /k "cd Frontend && npm run dev" >> start-servers.bat
echo echo. >> start-servers.bat
echo echo ✅ Both servers started! >> start-servers.bat
echo echo. >> start-servers.bat
echo echo Backend: http://localhost:3000 >> start-servers.bat
echo echo Frontend: http://localhost:3001 >> start-servers.bat
echo echo. >> start-servers.bat
echo echo Close these windows to stop servers >> start-servers.bat
echo pause >> start-servers.bat

echo.
echo Created 'start-servers.bat' script
echo You can run it to start both servers automatically
echo.
