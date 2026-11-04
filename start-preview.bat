@echo off
echo ========================================================
echo   TV Repair Coimbatore - Local Development Server
echo ========================================================
echo.
echo Starting local web server for public_html...
echo Website will open at: http://localhost:8080/
echo Book Service page at: http://localhost:8080/book-service.html
echo.
echo Press Ctrl+C in this window to stop the server.
echo.

cd /d "%~dp0landing-page"
start http://localhost:8080/book-service.html
python -m http.server 8080 || npx serve -p 8080 .
pause
