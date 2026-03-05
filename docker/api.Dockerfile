FROM node:20-bookworm-slim AS build

WORKDIR /app/server

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY server/package.json ./
RUN npm install --omit=dev

FROM node:20-bookworm-slim

RUN groupadd -r appuser && useradd -r -g appuser appuser

WORKDIR /app/server

COPY --from=build /app/server/node_modules ./node_modules
COPY server ./
COPY shared /app/shared

ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=3000 \
  DB_PATH=/data/lablab.db \
  UPLOADS_DIR=/data/uploads

EXPOSE 3000

USER appuser

CMD ["node", "src/index.js"]
