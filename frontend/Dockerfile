FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json .
RUN npm install

COPY . .
RUN npm run build

# nginxinc image listens on 8080 and is built to run without root.
# USER is set again below so this Dockerfile itself is not root.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine

USER root
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod 755 /docker-entrypoint.sh \
    && chown -R nginx:nginx /usr/share/nginx/html \
    && chown nginx:nginx /etc/nginx/conf.d/default.conf /docker-entrypoint.sh
USER nginx

EXPOSE 8080
ENTRYPOINT ["/docker-entrypoint.sh"]
