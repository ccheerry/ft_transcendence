from .conf import *

##### Contract Funcs #####

def getPlayerScore(player):
	score = contract.functions.getPlayerScore(player).call()
	return score

def getPlayers():
	players = contract.functions.getPlayers().call()
	return players

def playerExists(player):
	exists = contract.functions.playerExists(player).call()
	return exists

def getPlayerIndex(player):
	index = contract.functions.getPlayerIndex(player).call()
	return index

def addPlayerScore(player, score):
	if getPlayerScore(player) < score:
		nonce = web3.eth.get_transaction_count(account.address)
		tx = contract.functions.addPlayerScore(player, score).build_transaction({
			'gas': 2000000,
			'gasPrice': web3.to_wei('5', 'gwei'),
			'nonce': nonce
		})
		signed_tx = web3.eth.account.sign_transaction(tx, private_key)
		tx_hash = web3.eth.send_raw_transaction(signed_tx.raw_transaction)
		tx_receipt = web3.eth.wait_for_transaction_receipt(tx_hash)

def deletePlayer(player):
	nonce = web3.eth.get_transaction_count(account.address)
	tx = contract.functions.deletePlayer(player).build_transaction({
		'gas': 2000000,
		'gasPrice': web3.to_wei('5', 'gwei'),
		'nonce': nonce
	})
	signed_tx = web3.eth.account.sign_transaction(tx, private_key)
	tx_hash = web3.eth.send_raw_transaction(signed_tx.raw_transaction)
	tx_receipt = web3.eth.wait_for_transaction_receipt(tx_hash)

##### Local Funcs #####

def getTournamentScores():
	players = getPlayers()
	if len(players) == 0:
		return []
	else:
		result = []
		for player in players:
			score = getPlayerScore(player)
			p = [player, score]
			result.append(p)
		return result
	
def printTournamentScores(playerlist):
	if len(playerlist) == 0:
		print("Empty list: nothing to do")
	else:
		for p in playerlist:
			print(f'Player {p[0]} got {p[1]}')

