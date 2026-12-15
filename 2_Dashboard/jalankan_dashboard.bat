@echo off
rem Menjalankan dashboard WikiGraph di http://localhost:3210 (Windows)
cd /d "%~dp0"
echo Dashboard WikiGraph: http://localhost:3210/
echo Biarkan jendela ini terbuka selama presentasi. Tutup jendela untuk berhenti.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3210/"
where py >nul 2>nul && (py -m http.server 3210 -d site & goto :eof)
where python >nul 2>nul && (python -m http.server 3210 -d site & goto :eof)
where npx >nul 2>nul && (npx --yes serve@14 site -l 3210 & goto :eof)
echo Python atau Node.js tidak ditemukan. Pasang Python dari https://www.python.org/downloads/ lalu jalankan lagi.
pause
