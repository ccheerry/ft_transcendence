import json
from typing import Annotated, Final
from fastapi import APIRouter, Depends, Request

from api.conexion.conexion import get_connection
from api.utils.jwt.jwt_utils import decode_token
from api.utils.response import Response, ResponseError
from api.users.profile.user_profile import JWTDecoded
from api.utils.query import query_executor
from api.gamification.experience import xp_to_level, MAX_LEVEL


badges = APIRouter()

def get_archivements(conexion, jwt_data: JWTDecoded, query: str) -> dict:
	cursor = conexion.cursor(dictionary=True, buffered=True)
	archivements = query_executor(conexion, cursor, query, fetch_all=2, params=(jwt_data.sub,))
	return archivements

def compute_achievement_progress(achievements: list, user_gamification: dict) -> list:
	result = []
	for achievement in achievements:
		cat = achievement['category']
		thr = int(achievement['threshold'] or 0)
		if cat == 'score':
			current = int(user_gamification.get('best_score', 0))
		elif cat == 'games':
			current = int(user_gamification.get('total_games', 0))
		elif cat == 'total':
			current = int(user_gamification.get('total_score', 0))
		elif cat == 'level':
			if 'level' in user_gamification and user_gamification['level']:
				current = int(user_gamification['level'])
			else:
				current = xp_to_level(int(user_gamification.get('xp', 0)))
		else:
			current = 0

		if thr <= 0:
			if current > 0:
				percent = 100.0
			else:
				percent = 0.0
		else:
			percent = min(100.0, (current / thr) * 100.0)

		result.append({
			'id': achievement['id'],
			'name': achievement['name'],
			'description': achievement['description'],
			'badge_icon': achievement['badge_icon'],
			'xp_reward': int(achievement['xp_reward']),
			'category': cat,
			'threshold': thr,
			'current_progress': current,
			'progress_percent': round(percent, 1),
			'unlocked': bool(achievement.get('unlocked', False)),
			'unlocked_at': achievement.get('unlocked_at')
		})
	return result

@badges.get("/badges")
def get_all_badges(access_token: Annotated[dict, Depends(decode_token)]) -> Response:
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
		query = (
		"SELECT A.id, A.name, A.description, A.badge_icon, A.xp_reward, A.category, A.threshold, US.unlocked_at "
		"FROM achievements AS A "
		"JOIN user_achievements AS US ON A.id = US.achievement_id "
		"WHERE US.user_id = %s"
		)
		archivements = get_archivements(conexion, jwt_data, query=query)
		return {"status" : True, "msg" : archivements}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()

@badges.get("/achievements")
def get_all_archivements(access_token: Annotated[dict, Depends(decode_token)]) -> Response:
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
		query = (
				"""SELECT a.id, a.name, a.description, a.badge_icon, 
				a.xp_reward, a.category, a.threshold,
				ua.unlocked_at IS NOT NULL AS unlocked,
				ua.unlocked_at
				FROM achievements a
				LEFT JOIN user_achievements ua
					ON ua.achievement_id = a.id AND ua.user_id = %s
				ORDER BY a.category, a.threshold;"""
		)
		query2 = ("""SELECT xp, level, total_games, best_score, total_score, current_streak, last_played
					FROM user_gamification WHERE user_id = %s"""
				)
		user_profile_list = get_archivements(conexion, jwt_data, query=query2)
		if not user_profile_list:
			user_profile = {'xp': 0, 'level': 1, 'total_games': 0, 'best_score': 0, 'total_score': 0, 'current_streak': 0, 'last_played': None}
		else:
			user_profile = user_profile_list[0]
		archivements = get_archivements(conexion, jwt_data, query=query)
		all_archivements = compute_achievement_progress(archivements, user_profile)
		return {"status" : True, "msg" : all_archivements}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()