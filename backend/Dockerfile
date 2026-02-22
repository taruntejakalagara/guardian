# ─── STAGE 1: Install & Build ────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency files first (layer caching)
COPY package.json tsconfig.json ./

# Install deps
RUN npm install --ignore-scripts

# Copy source
COPY src/ ./src/

# Compile TypeScript → dist/
RUN npx tsc

# ─── STAGE 2: Production Image ───────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Copy only what's needed at runtime
COPY package.json ./
COPY --from=builder /app/package-lock.json ./
RUN npm install --omit=dev --ignore-scripts

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/db/migrations ./src/db/migrations

# Expose the port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget --spider http://localhost:3000/health || exit 1

# Run
CMD ["node", "dist/index.js"]
