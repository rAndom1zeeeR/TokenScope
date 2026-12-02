# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@10.33.4 --activate
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build

FROM node:22-alpine AS runtime
RUN corepack enable && corepack prepare pnpm@10.33.4 --activate
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_DATABASE_URL=file:/app/data/tokenscope.db
WORKDIR /app
# Миграции читаются с диска по пути от cwd, поэтому папка нужна рядом с .output
COPY --from=build /app/.output ./.output
COPY --from=build /app/server/db/migrations/sqlite ./server/db/migrations/sqlite
# Файл SQLite живёт в именованном volume; web и worker монтируют его вдвоём
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
