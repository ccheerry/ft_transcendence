from typing import Annotated
from fastapi import APIRouter, Depends, Query

from api.conexion.conexion import get_connection
from api.utils.response import Response, ResponseError
from api.users.profile.user_profile import JWTDecoded
from api.utils.query import query_executor

leaderboard = APIRouter()

def fill_blank_leaderboard(leaderboard: list, start_rank: int, limit: int) -> list:
	for rank in range(start_rank, limit + 1):
		dictionary = {
			"rank": rank,
			"user_id": -1,
			"username": "-",
			"level": -1,
			"xp": -1,
			"best_score": -1,
			"total_games": -1,
		}
		leaderboard.append(dictionary)
	return leaderboard


def fill_leaderboard(history: list, limit: int) -> list:
	leaderboard = []
	for i, entry in enumerate(history, start=1):
		entry["rank"] = i
		leaderboard.append(entry)
	if len(leaderboard) < limit:
		fill_blank_leaderboard(leaderboard, len(leaderboard) + 1, limit)
	return leaderboard


@leaderboard.get("/leaderboard")
def gamification_leaderbooard(limit: int = Query(default=10, ge=1, le=100)) -> Response:
	conexion = None
	try:
		conexion = get_connection()
		if not conexion:
			raise ResponseError(
				status=False,
				error=500,
				msg={
					"detail": "Could not connect to the database",
					"headers": {"WWW-Authenticate": "Bearer"},
				}
			)
		cursor = conexion.cursor(dictionary=True, buffered=True)
		query = """SELECT UG.user_id, U.username, UG.level, UG.xp, UG.best_score
					FROM user_gamification AS UG
					JOIN users AS U ON UG.user_id = U.id
					ORDER BY UG.best_score DESC
					LIMIT %s"""
		history = query_executor(conexion, cursor, query, fetch_all=2, params=(limit, ))
		leaderboard = fill_leaderboard(history, limit)
		return {"status": True, "msg": leaderboard}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()