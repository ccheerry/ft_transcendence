FROM ubuntu:24.04

RUN apt update
RUN apt install -y wget unzip jq dos2unix

WORKDIR /
COPY ./config.json /config.json
COPY ./script.sh /script.sh
RUN dos2unix /script.sh && chmod u+x /script.sh
COPY ./vault-init.sh /vault-init.sh
RUN dos2unix /vault-init.sh && chmod u+x /vault-init.sh

# Certs
COPY certs/vault.crt /etc/ssl/vault.crt
COPY certs/vault.key /etc/ssl/vault.key
COPY certs/caPapata.crt /etc/ssl/certs/caPapata.crt
RUN update-ca-certificates


RUN wget -q https://releases.hashicorp.com/vault/1.20.0/vault_1.20.0_linux_amd64.zip
RUN unzip vault_1.20.0_linux_amd64.zip
RUN mv vault /usr/local/bin/

EXPOSE 8200

ENTRYPOINT [ "/script.sh" ]