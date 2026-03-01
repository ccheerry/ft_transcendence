# Vault utilities
import os
import json
import requests
import time


VAULT_IP = "https://10.5.0.7:8200"

def request_vault(key, VAULT_SECRET):
	response = requests.get(VAULT_IP+'/v1/secrets/'+key, headers={"X-Vault-Token": VAULT_SECRET})
	response_json = response.json()
	value = response_json['data'][key]
	return value

def get_creds(key):
	max_retries = 10
	retry_delay = 5

	for attempt in range(1, max_retries + 1):
		try:
			secret_path = "/secrets/vault.json"
			if os.path.exists(secret_path):
				with open(secret_path, 'r') as secret_file:
					secret_json = json.load(secret_file)
					VAULT_SECRET = secret_json.get("root_token", None)
					print("Succesfully obtained vault creds")
					response = requests.get(VAULT_IP+'/v1/', headers={"X-Vault-Token": VAULT_SECRET})
					if response.status_code == 403:
						raise Exception("Permission denied")
					elif response.status_code != 404:
						raise Exception("Unable to connect to vault")
					print("Succesfully connected to vault")
					return request_vault(key, VAULT_SECRET)
			else:
				raise Exception("Could not open vault creds file")
		except Exception as e:
			print(f"Attempt {attempt}/{max_retries} failed: {e}")
			if attempt == max_retries:
				print("ERROR: Could not connect to vault after 10 attempts")
				raise Exception("Could not connect to vault")
			print(f"Next attempt in {retry_delay} seconds...")
			time.sleep(retry_delay)