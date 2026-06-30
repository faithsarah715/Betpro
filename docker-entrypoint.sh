#!/bin/sh
# ── BETPRO Frontend Docker Entrypoint ────────────────────────────
# Replaces hardcoded development API base URLs in all HTML and JS
# files before nginx starts. Set API_BASE_URL and UPLOADS_BASE_URL
# as environment variables when running the container.
#
# Default: rewrites http://127.0.0.1:3000/api  → /api
#          rewrites http://127.0.0.1:3000/uploads → /uploads
# ─────────────────────────────────────────────────────────────────
set -e

API_BASE="${API_BASE_URL:-/api}"
UPLOADS_BASE="${UPLOADS_BASE_URL:-/uploads}"
HTML_DIR="/usr/share/nginx/html"

echo "🔧 BETPRO: rewriting API URLs → ${API_BASE}"
echo "🔧 BETPRO: rewriting Uploads URLs → ${UPLOADS_BASE}"

# Replace in all HTML and JS files (in-place)
find "${HTML_DIR}" -type f \( -name "*.html" -o -name "*.js" \) | while read -r file; do
  sed -i \
    -e "s|http://127\.0\.0\.1:3000/api|${API_BASE}|g" \
    -e "s|http://localhost:3000/api|${API_BASE}|g" \
    -e "s|http://127\.0\.0\.1:3000/uploads|${UPLOADS_BASE}|g" \
    -e "s|http://localhost:3000/uploads|${UPLOADS_BASE}|g" \
    "${file}"
done

echo "✅ BETPRO: URL rewrite complete. Starting nginx…"

exec "$@"
