#!/usr/bin/env sh
# Menyalakan Neo4j demo dan memuat data saat pertama kali dijalankan (Linux / macOS, butuh Docker)
cd "$(dirname "$0")" || exit 1
docker compose up -d || exit 1
echo "Menunggu Neo4j siap..."
until docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 "RETURN 1" >/dev/null 2>&1; do sleep 3; done
N=$(docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 --format plain "MATCH (n) RETURN count(n)" | tail -1)
if [ "$N" = "0" ]; then
  echo "Database masih kosong, memuat data (sekitar 10 detik)..."
  docker compose exec -T neo4j cypher-shell -u neo4j -p wikigraph123 -f /import/import.cypher
fi
echo "Siap. Buka http://localhost:7474  (user: neo4j, password: wikigraph123)"
(xdg-open http://localhost:7474 >/dev/null 2>&1 || open http://localhost:7474 >/dev/null 2>&1) &
