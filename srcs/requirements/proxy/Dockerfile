FROM ubuntu:24.04

EXPOSE 80

# Nginx
RUN apt-get -y update && apt-get -y install nginx
RUN rm -rf /etc/nginx/sites-available/default
COPY conf/nginx.conf /etc/nginx/sites-available/default

# Certs
COPY certs/proxy.crt /etc/ssl/proxy.crt
COPY certs/proxy.key /etc/ssl/proxy.key
COPY certs/caPapata.crt /etc/ssl/caPapata.crt

CMD ["/usr/sbin/nginx", "-g", "daemon off;"]