#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

echo "================================================================"
echo "  Les Archives de demain - Kernel Zombies (Nuit de l'Info 2026)"
echo "================================================================"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "[ERREUR] Node.js (20+) et npm sont requis : https://nodejs.org/" >&2
  exit 1
fi

PORT="${PORT:-3000}"

echo "[1/3] Installation des dependances..."
npm install --no-audit --no-fund

if [[ "${1:-}" == "dev" ]]; then
  echo "[2/3] Demarrage en mode developpement sur http://localhost:${PORT} ..."
  exec npm run dev -- -p "${PORT}"
fi

echo "[2/3] Compilation du site de production..."
npm run build

echo "[3/3] Demarrage du musee :"
echo "      - Site 2D     : http://localhost:${PORT}"
echo "      - Serveur MCP : http://localhost:${PORT}/mcp"
exec npm run start -- -p "${PORT}"
