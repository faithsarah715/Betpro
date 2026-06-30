# ── BETPRO Frontend — Nginx static server ────────────────────────
# Replaces hardcoded dev API URLs at container start so the same
# image works across environments (set API_BASE_URL env var).
FROM nginx:1.27-alpine

# Remove the default site config
RUN rm /etc/nginx/conf.d/default.conf

# Copy our nginx site config (HTTP only — SSL is terminated upstream
# by a host nginx or load balancer in production)
COPY nginx/conf.d/betpro-frontend.conf /etc/nginx/conf.d/default.conf

# ── Copy static frontend assets ───────────────────────────────────
COPY *.html                 /usr/share/nginx/html/
COPY assets/                /usr/share/nginx/html/assets/

# Remove server-side-only directories from the image
RUN rm -rf /usr/share/nginx/html/backend \
           /usr/share/nginx/html/nginx    \
           /usr/share/nginx/html/docs     \
           /usr/share/nginx/html/scripts  2>/dev/null || true

# ── Entrypoint: replaces localhost URLs before nginx starts ───────
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/index.html || exit 1

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
