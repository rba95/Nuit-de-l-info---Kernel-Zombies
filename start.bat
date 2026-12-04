@echo off
setlocal
cd /d "%~dp0"

echo ================================================================
echo   Les Archives de demain - Kernel Zombies (Nuit de l'Info 2026)
echo ================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js n'est pas installe ou absent du PATH.
  echo Installez Node.js 20+ depuis : https://nodejs.org/
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] npm est introuvable dans le PATH.
  echo Reinstallez Node.js 20+ depuis : https://nodejs.org/
  pause
  exit /b 1
)

if not defined PORT set PORT=3000

echo [1/3] Installation des dependances...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo [ERREUR] Echec de npm install.
  pause
  exit /b 1
)

if /I "%~1"=="dev" (
  echo [2/3] Demarrage en mode developpement sur http://localhost:%PORT% ...
  call npm run dev -- -p %PORT%
  goto :eof
)

if /I "%~1"=="rebuild" (
  echo [2/3] Recompilation du site de production...
  call npm run build
  if errorlevel 1 (
    echo [ERREUR] Echec du build Next.js.
    pause
    exit /b 1
  )
) else if not exist ".next" (
  echo [2/3] Compilation du site de production...
  call npm run build
  if errorlevel 1 (
    echo [ERREUR] Echec du build Next.js.
    pause
    exit /b 1
  )
) else (
  echo [2/3] Build existant detecte ^(utilisez "start.bat rebuild" pour forcer^).
)

echo [3/3] Demarrage du musee :
echo       - Site 2D     : http://localhost:%PORT%
echo       - Serveur MCP : http://localhost:%PORT%/mcp
echo.
call npm run start -- -p %PORT%
