FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --silent || npm install --silent
COPY . .
RUN npm run build

FROM ubuntu:24.04

EXPOSE 80

RUN apt-get -y update && apt-get -y install nginx
RUN rm -rf /etc/nginx/sites-available/default

# Certs
COPY certs/react.crt /etc/ssl/react.crt
COPY certs/react.key /etc/ssl/react.key
COPY certs/caPapata.crt /etc/ssl/caPapata.crt

COPY conf/nginx.conf /etc/nginx/sites-available/default

COPY --from=build /app/dist /var/www/html
COPY favicon.ico /var/www/html

CMD ["/usr/sbin/nginx", "-g", "daemon off;"]