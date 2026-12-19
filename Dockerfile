# ---- Stage 1: Build Frontend & Server ----
FROM node:24-slim AS builder
WORKDIR /app

# 国内云服务器构建加速（如遇海外镜像慢可保留 npmmirror）
RUN npm config set registry https://registry.npmmirror.com

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# ---- Stage 2: Minimal Production Runtime ----
FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/data/handbook.db

COPY --from=builder /app/package.json /app/package-lock.json* ./
RUN npm config set registry https://registry.npmmirror.com \
  && npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server

RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3001
CMD ["node", "dist-server/index.js"]
