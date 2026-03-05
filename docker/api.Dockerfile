FROM node:20-bookworm-slim

WORKDIR /app/server

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY server/package*.json ./
RUN npm ci --omit=dev

COPY server ./

ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=3000 \
  DB_PATH=/data/lablab.db \
  UPLOADS_DIR=/data/uploads

EXPOSE 3000

CMD ["node", "src/index.js"]
