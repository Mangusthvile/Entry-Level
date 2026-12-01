@echo off
rem  Double-click this file to play Entry Level.
rem
rem  It does what you would otherwise type in a terminal:
rem    1. the first time only: npm install (downloads the tools the game needs)
rem    2. the first time only: npm run sfx, npm run portraits and npm run items (unpacks the
rem       sounds, portrait parts and item pictures from assets-src, if that folder is there)
rem    3. npm run dev, and opens the game in your browser
rem
rem  Keep the black window open while you play. Close it (or press Ctrl+C) to stop.

title Entry Level
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo First run: installing the tools the game needs. This takes a minute...
  call npm install
  if errorlevel 1 goto failed
)

if exist "assets-src\" (
  if not exist "public\assets\sfx\click.mp3" (
    echo Unpacking the sounds...
    call npm run sfx
  )
  if not exist "public\assets\portrait\parts.json" (
    echo Unpacking the portrait parts...
    call npm run portraits
  )
  if not exist "public\assets\items\coffee.png" (
    echo Copying the item pictures...
    call npm run items
  )
)

echo.
echo Starting Entry Level. Your browser will open in a moment.
echo Keep this window open while you play. Close it to stop the game.
echo.
call npm run dev -- --open
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo Something went wrong. The message above says what.
pause
exit /b 1
