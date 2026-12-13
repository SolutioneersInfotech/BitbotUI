FROM node:24.22.3-bookworm-slim AS build
WORKDIR /ui
COPY . .
RUN npm ci --ignore-scripts --no-audit && VITE_B04_SESSION_API=1 VITE_B14_STAGING=1 npm run build
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /ui/dist /usr/share/nginx/html
USER 101
