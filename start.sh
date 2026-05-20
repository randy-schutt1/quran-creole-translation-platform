#!/usr/bin/env bash
# Forge Portal launcher entry for the Haitian Creole Qur'an Meanings
# Translation Review Platform.

set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-3017}"

if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

echo "🟢 Starting dev server on http://localhost:${PORT}"
exec npx next dev -p "${PORT}"
