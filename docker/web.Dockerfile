FROM node:20-bookworm-slim AS build

WORKDIR /app/client

COPY client/package.json ./
RUN npm install

COPY client ./
COPY shared /app/shared

ARG VITE_API_BASE_URL=https://acampamento.lablab.tec.br
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html

EXPOSE 80
