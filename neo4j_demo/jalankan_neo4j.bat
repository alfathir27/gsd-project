@echo off
rem Menyalakan Neo4j demo dan memuat data saat pertama kali dijalankan (Windows, butuh Docker Desktop)
cd /d "%~dp0"
docker compose up -d || (echo Docker belum jalan. Buka Docker Desktop dulu lalu ulangi. & pause & exit /b 1)
echo Menunggu Neo4j siap...
:tunggu
docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 "RETURN 1" >nul 2>nul || (timeout /t 3 >nul & goto tunggu)
docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 --format plain "MATCH (n) RETURN count(n)" > "%TEMP%\wg_count.txt"
for /f "usebackq delims=" %%n in ("%TEMP%\wg_count.txt") do set N=%%n
if "%N%"=="0" (
  echo Database masih kosong, memuat data sekitar 10 detik...
  docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 -f /import/import.cypher
)
echo Siap. Buka http://localhost:7474  user: neo4j  password: wikigraph123
start "" http://localhost:7474
pause
