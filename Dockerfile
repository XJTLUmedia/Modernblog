# ---- deps ----
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY scripts/set-prisma-provider.mjs ./scripts/
RUN npm ci

# ---- build ----
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=4096"

# DB provider: override with --build-arg PRISMA_PROVIDER=postgresql for Postgres builds
ARG PRISMA_PROVIDER=sqlite
ENV PRISMA_PROVIDER=${PRISMA_PROVIDER}
# Dummy URL for build-time prisma generate (runtime URL comes from .env / env vars)
ENV DATABASE_URL="file:./dev.db"

RUN npm run build

# ---- runtime ----
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup -S nextjs && adduser -S nextjs -G nextjs

# Copy app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Include the local CLI and the client built for this database provider.
COPY --from=builder /app/node_modules ./node_modules

# Copy prisma files + scripts + entrypoint
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src/lib/password.ts ./src/lib/password.ts
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN mkdir -p /data /app/.next/cache && chown -R nextjs:nextjs /data /app/.next/cache
USER nextjs

EXPOSE 3000
ENV PORT=3000

ENTRYPOINT ["/bin/sh", "/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]
