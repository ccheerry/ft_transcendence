from typing import Annotated
from fastapi import APIRouter, Depends

from api.conexion.conexion import get_connection
from api.utils.jwt.jwt_utils import decode_token
from api.utils.response import Response, ResponseError
from api.users.profile.user_profile import JWTDecoded
from api.utils.query import query_executor
from api.gamification.experience import xp_into_level

profile_gamification = APIRouter()

def fill_all_profile(conexion, jwt_data: JWTDecoded) -> dict:
	cursor = conexion.cursor(dictionary=True, buffered=True)
	query = """SELECT user_id, xp, level, total_games, best_score, total_score,
				current_streak, last_played
				FROM user_gamification WHERE user_id = %s"""
	dict_profile = query_executor(conexion, cursor, query, fetch_all=1, params=(jwt_data.sub,))
	if not dict_profile:
		dict_profile = {
			'user_id': int(jwt_data.sub),
			'xp': 0,
			'level': 1,
			'total_games': 0,
			'best_score': 0,
			'total_score': 0,
			'current_streak': 0,
			'last_played': None
		}
	dict_profile['username'] = jwt_data.username
	xp_dict_profile = xp_into_level(int(dict_profile['xp']), int(dict_profile['level']))
	return dict_profile | xp_dict_profile

@profile_gamification.get("/profile")
def profile_gamification_fill(access_token: Annotated[dict, Depends(decode_token)]) -> Response:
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
		full_profile = fill_all_profile(conexion, jwt_data)
		return {"status" : True, "msg" : full_profile}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()