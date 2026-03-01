from typing import Annotated
from fastapi import APIRouter, Depends, Query

from api.conexion.conexion import get_connection
from api.utils.jwt.jwt_utils import decode_token
from api.utils.response import Response, ResponseError
from api.users.profile.user_profile import JWTDecoded
from api.utils.query import query_executor

history_gamification = APIRouter()

@history_gamification.get("/history")
def get_history_gamification( access_token: Annotated[dict, Depends(decode_token)],
	limit: int = Query(default=20, ge=1, le=100)) -> Response:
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
		jwt_data = JWTDecoded(**access_token)
		cursor = conexion.cursor(dictionary=True, buffered=True)
		query = """SELECT GH.user_id, U.username, GH.score, GH.xp_earned, GH.played_at
					FROM game_history AS GH
					JOIN users AS U ON GH.user_id = U.id
					WHERE GH.user_id = %s
					ORDER BY GH.played_at DESC
					LIMIT %s"""
		history = query_executor(conexion, cursor, query, fetch_all=2, params=(jwt_data.sub, limit))
		return {"status" : True, "msg" : history}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()