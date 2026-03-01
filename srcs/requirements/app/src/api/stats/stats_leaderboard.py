from fastapi import APIRouter, Request
from pydantic import BaseModel

from ..conexion.conexion import get_connection
from ..utils.response import Response, ResponseError
from ..utils.query import query_executor
from ..blockchain.interact import getTournamentScores

stats_user = APIRouter()

class GameStats(BaseModel):
	user_id: int = -1
	username: str = "-"
	total_score: int = 0


def fill_table_leaderboard(list_leaderboard: list[GameStats], many: int) -> list[GameStats]:
	for i in range(many):
		list_leaderboard.append(GameStats())
	return list_leaderboard

def list_all_liderboard(leaderboard, len_table = 10) -> list:
	list_leaderboard = []
	if leaderboard:
		for row in leaderboard:
			list_leaderboard.append(GameStats(**row))
		if len(list_leaderboard) < len_table:
			list_leaderboard = fill_table_leaderboard(list_leaderboard, len_table - len(list_leaderboard))
	else:
		list_leaderboard = fill_table_leaderboard(list_leaderboard, len_table)
	return list_leaderboard

def get_ready_query(ids: list = None):
	if ids:
		# Build placeholders for IN (...) and FIELD(...) to preserve order
		placeholders = ','.join(['%s'] * len(ids))
		query = f"""SELECT S.user_id, S.best_score AS total_score, U.username
				   FROM stats AS S
				   JOIN users AS U ON S.user_id = U.id
				   WHERE S.user_id IN ({placeholders})
				   ORDER BY FIELD(S.user_id, {placeholders})"""
		params = tuple(ids) + tuple(ids)
		return query, params
	else:
		query = """SELECT S.user_id, S.best_score AS total_score, U.username
				   FROM stats AS S
				   JOIN users AS U ON S.user_id = U.id
				   ORDER BY S.best_score DESC LIMIT 10"""
		return query, tuple()

@stats_user.get("/stats")
def get_leaderboard() -> list:
	conexion = get_connection()
	if not conexion:
		raise ResponseError(
			status=False,
			error=500,
			msg="No se pudo conectar a la base de datos"
		)
	try:
		cursor = conexion.cursor(dictionary=True)
		try:
			allPlayers = getTournamentScores()
			allPlayers.sort(key=lambda x: x[1], reverse=True)
			top_players = allPlayers[:10]
			top_ids = [p[0] for p in top_players]
			query, params = get_ready_query(top_ids)
			leaderboard = query_executor(conexion, cursor, query, params=params, fetch_all=2)
		except Exception as e:
			print(f"[Blockchain] Error obteniendo scores, usando DB: {e}")
			query = """SELECT S.user_id, S.best_score AS total_score, U.username
					   FROM stats AS S
					   JOIN users AS U ON S.user_id = U.id
					   ORDER BY S.best_score DESC LIMIT 10"""
			leaderboard = query_executor(conexion, cursor, query, fetch_all=2)
		list_leaderboard = list_all_liderboard(leaderboard)
		return [stat.model_dump() for stat in list_leaderboard]
	except ResponseError as e:
		raise e
	finally:
		if conexion:
			conexion.close()

@stats_user.post("/stats/update")
async def update_stats(request: Request) -> Response:
	conexion = None
	try:
		body = await request.json()
		newStats = GameStats(**body)
		conexion = get_connection()
		if not conexion:
			raise ResponseError(
				status=False,
				error=500,
				msg="No se pudo conectar a la base de datos"
			)
		cursor = conexion.cursor()
		query = "INSERT INTO stats (user_id, best_score) VALUES (%s, %s) ON DUPLICATE KEY UPDATE best_score = GREATEST(best_score, VALUES(best_score))"
		query_executor(conexion, cursor, query, params=(newStats.user_id, newStats.total_score), commit=True)
		return Response(
			status=True,
			msg="Stats actualizadas correctamente"
		)
	except ResponseError as e:
		raise e
	except Exception as e:
		print(f"[POST /api/stats/update] ERROR ejecutando query: {e}")
		raise ResponseError(
			status=False,
			error=500,
			msg=str(e)
		)
	finally:
		if conexion:
			conexion.close()
