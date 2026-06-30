# ── Stage 1: dependency install ──────────────────────────────────
FROM node:20-alpine AS deps

RUN apk add --no-cache dumb-init

WORKDIR /app

COPY package.json package-lock.json* ./
# Install production dependencies only
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# ── Stage 2: final image ─────────────────────────────────────────
FROM node:20-alpine AS runner

# dumb-init for proper signal handling (PID 1 reaps zombies)
COPY --from=deps /usr/bin/dumb-init /usr/bin/dumb-init

# Non-root user for security
RUN addgroup -S betpro && adduser -S betpro -G betpro

WORKDIR /app

# Copy production deps from stage 1
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY package.json ./
COPY server.js    ./
COPY config/      ./config/
COPY src/         ./src/
COPY sql/         ./sql/

# Create writable directories owned by the app user
RUN mkdir -p uploads backups logs \
    && chown -R betpro:betpro /app

USER betpro

EXPOSE 3000

# Built-in Docker health check (uses the /health endpoint from Phase 6)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

# dumb-init → node (no shell wrapper, clean signal propagation)
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
