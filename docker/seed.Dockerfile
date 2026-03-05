FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY scripts ./scripts
COPY shared ./shared

RUN npm init -y \
  && npm install --omit=dev better-sqlite3@11.7.0

ENV DB_PATH=/data/lablab.db

CMD ["sh", "-c", "node scripts/generate-passphrases.js && node scripts/seed-activities.js --force"]
