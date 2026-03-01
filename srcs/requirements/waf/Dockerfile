FROM ubuntu:24.04

EXPOSE 443

# Apache and ModSecurity
RUN apt-get -y update && apt-get -y install apache2 libapache2-mod-security2 

# Certs
COPY certs/waf.crt /etc/ssl/waf.crt
COPY certs/waf.key /etc/ssl/waf.key
COPY certs/caPapata.crt /etc/ssl/caPapata.crt
COPY conf/ssl.conf /etc/apache2/sites-enabled/ssl.conf
COPY conf/ports.conf /etc/apache2/ports.conf
COPY conf/modsecurity.conf /etc/modsecurity/modsecurity.conf

RUN rm /etc/apache2/sites-enabled/000-default.conf
RUN rm -rf /etc/apache2/sites-available

# Enable modules (SSL and Proxy)
RUN a2enmod ssl
RUN a2enmod proxy
RUN a2enmod proxy_http

ENV APACHE_RUN_USER www-data
ENV APACHE_RUN_GROUP www-data
ENV APACHE_LOG_DIR /var/log/apache2
ENV APACHE_RUN_DIR /var/www/html

CMD ["/usr/sbin/apache2", "-D", "FOREGROUND"]