# Stage 1: Build with Node 22 LTS (Debian glibc) so Vite 8 / Rolldown & Tailwind Oxide native bindings install cleanly
FROM node:22-bookworm-slim AS builder
WORKDIR /app

# Ensure devDependencies and platform optional native bindings are always installed
ENV NODE_ENV=development

COPY package.json package-lock.json ./
RUN npm ci --include=dev --include=optional

COPY . .
RUN npm run build

# Stage 2: Lightweight production runtime serving dist/
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder /app/dist ./dist
COPY server.mjs ./server.mjs

EXPOSE 8080
CMD ["node", "server.mjs"]
