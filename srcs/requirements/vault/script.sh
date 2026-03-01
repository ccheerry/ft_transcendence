#!/bin/sh

/vault-init.sh &

vault server -config /config.json
