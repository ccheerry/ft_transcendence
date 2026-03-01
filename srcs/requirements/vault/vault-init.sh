#!/bin/sh

export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_SKIP_VERIFY=true


# Check if vault server is running...
for i in 1 2 3 4; do
    if [ $i -eq 4 ]; then
        echo "[CRITICAL] Server not started. Exiting...";
        exit 1;
    fi
    echo "[*] Try number $i";
    vault status;
    if [ $? -eq 1 ]
    then
        sleep 3;
    else
        break;
    fi
done 


# Check if vault server is initialized...
is_initialized=$(vault status -format=json | jq .initialized)
if [ "$is_initialized" = "false" ]; then
    echo "[*] Vault not initialized";
    echo "[*] Initializing...";
    vault operator init -format=json > /secrets/vault.json;
    for i in 0 1 2 3 4; do
        echo "Key $i: $(cat /secrets/vault.json | jq .unseal_keys_b64.[$i])";
    done
    echo "Root token $i: $(cat /secrets/vault.json | jq .root_token)";
    echo "[*] Vault initialized";
else
    echo "[+] Vault is already initialized!";
fi


# Check if vault server is sealed...
is_sealed=$(vault status -format=json | jq .sealed)
if [ "$is_sealed" = "true" ]; then
    echo "[*] Vault is sealed";
    for i in 0 1 2; do
        key=$(cat /secrets/vault.json | jq -r .unseal_keys_b64.[$i]);
        vault operator unseal $key;
    done
    echo "[*] Vault unsealed";
else
    echo "[+] Vault is already unsealed!";
fi

root_key=$(cat /secrets/vault.json | jq -r .root_token);
VAULT_TOKEN=$root_key vault secrets enable -path=secrets kv
VAULT_TOKEN=$root_key vault kv put -mount=secrets GOOGLE_CLIENT_ID GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID
VAULT_TOKEN=$root_key vault kv put -mount=secrets GOOGLE_CLIENT_SECRET GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET
VAULT_TOKEN=$root_key vault kv put -mount=secrets GOOGLE_REDIRECT_URI GOOGLE_REDIRECT_URI=$GOOGLE_REDIRECT_URI
VAULT_TOKEN=$root_key vault kv put -mount=secrets JWT_SECRET JWT_SECRET=$JWT_SECRET
VAULT_TOKEN=$root_key vault kv put -mount=secrets ACCESS_TOKEN_EXPIRE_MINUTES ACCESS_TOKEN_EXPIRE_MINUTES=$ACCESS_TOKEN_EXPIRE_MINUTES
VAULT_TOKEN=$root_key vault kv put -mount=secrets GROQ_API_KEY GROQ_API_KEY=$GROQ_API_KEY
VAULT_TOKEN=$root_key vault kv put -mount=secrets CONTRACT_ADDRESS CONTRACT_ADDRESS=$CONTRACT_ADDRESS
VAULT_TOKEN=$root_key vault kv put -mount=secrets WALLET_PRIVATE_KEY WALLET_PRIVATE_KEY=$WALLET_PRIVATE_KEY

echo "[+] Application startup complete."

return 0;