FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json

RUN npm ci

COPY tools ./tools
COPY scripts ./scripts
COPY server ./server
COPY shared ./shared
COPY client ./client

ENV DB_PATH=/data/lablab.db

CMD ["sh", "-lc", "ln -sf /data/lablab.db /app/server/lablab.db && npm run sim:scenario -- --name=${SIM_SCENARIO_NAME:-acampamento-now-hardcore} --action=${SIM_ACTION:-replay-now} --host=${SIM_HOST:-http://api:3000} --day-now=${SIM_DAY_NOW:-3} ${SIM_EXTRA_ARGS:-}"]
