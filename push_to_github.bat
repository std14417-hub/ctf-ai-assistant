@echo off
echo.
echo ========================================
echo   CTF AI Assistant - GitHub Push Script
echo ========================================
echo.

REM Navigate to project folder
cd /d "%~dp0"

REM Check if git is installed
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git is not installed. Download from https://git-scm.com/
    pause
    exit /b 1
)

echo [1/5] Initializing git repository...
git init

echo [2/5] Adding all files...
git add .

echo [3/5] Creating initial commit...
git commit -m "feat: initial release - CTF AI Assistant v2

- AI-powered chat interface for 8 CTF domains
- Conversational memory per domain session
- Vision AI support for image analysis (Stego/OSINT)
- Auto flag detection and collection panel
- One-click copy per code block
- LocalStorage session persistence
- Quick Tools sidebar with domain-specific attack prompts
- Exploit script generation (Python/pwntools/requests)"

echo [4/5] Setting main branch...
git branch -M main

echo.
echo [5/5] Ready to push!
echo.
echo Run this command to connect your GitHub repo:
echo.
echo   git remote add origin https://github.com/std14417-hub/ctf-ai-assistant.git
echo   git push -u origin main
echo.
echo Or if you already ran that, just run:
echo   git push -u origin main
echo.
pause
