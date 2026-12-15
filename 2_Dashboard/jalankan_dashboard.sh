#!/usr/bin/env sh
# Menjalankan dashboard WikiGraph di http://localhost:3210 (Linux / macOS)
cd "$(dirname "$0")" || exit 1
URL=http://localhost:3210/
echo "Dashboard WikiGraph: $URL  (Ctrl+C untuk berhenti)"
(sleep 2; xdg-open "$URL" >/dev/null 2>&1 || open "$URL" >/dev/null 2>&1) &
if command -v python3 >/dev/null 2>&1; then exec python3 -m http.server 3210 -d site
elif command -v python >/dev/null 2>&1; then exec python -m http.server 3210 -d site
elif command -v npx >/dev/null 2>&1; then exec npx --yes serve@14 site -l 3210
else echo "Python atau Node.js tidak ditemukan. Pasang Python 3 lalu jalankan lagi."; fi
