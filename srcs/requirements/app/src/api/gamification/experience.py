import json
from typing import Annotated, Final
from fastapi import APIRouter, Depends, Request

from api.conexion.conexion import get_connection
from api.users.profile.user_profile import JWTDecoded
from api.utils.jwt.jwt_utils import decode_token
from api.utils.response import ResponseError
from api.utils.query import query_executor
from api.blockchain.interact import addPlayerScore

experience = APIRouter()

BASE_XP: Final = 100
XP_MULTIPLIER: Final = 1.15
XP_PER_SCORE: Final = 10
NEW_BEST_BONUS: Final = 50
STREAK_BONUS_PERCENT: Final = 5
MAX_STREAK_BONUS: Final = 50
MAX_LEVEL: Final = 100

def xp_for_level(level: int) -> int:
	if level <= 1:
		return 0
	return int(BASE_XP * (XP_MULTIPLIER ** (level - 2)))

def xp_to_level(total_xp: int) -> int:
	if total_xp <= 0:
		return 1
	cumulative = 0
	level = 1
	for lvl in range(2, MAX_LEVEL + 1):
		need = xp_for_level(lvl)
		if cumulative + need > total_xp:
			return level
		cumulative += need
		level = lvl
	return MAX_LEVEL

def xp_into_level(xp: int, level: int) -> dict:
	if level >= MAX_LEVEL:
		return {"xp_progress_percent": 100.0, "xp_to_next_level": 0, "xp_in_level": 0, "xp_needed": 0}
	cumulative_to_current = 0
	for i in range(2, level + 1):
		cumulative_to_current += xp_for_level(i)
	xp_needed = xp_for_level(level + 1)
	xp_in_level = max(xp - cumulative_to_current, 0)
	xp_to_next_level = max(xp_needed - xp_in_level, 0)
	if xp_needed > 0:
		xp_progress_percent = (xp_in_level / xp_needed * 100)
	else:
		xp_progress_percent = 100.0
	return {"xp_progress_percent": xp_progress_percent, "xp_to_next_level": xp_to_next_level,
		"xp_in_level": xp_in_level, "xp_needed": xp_needed}


def levels_gained(actual_level: int, all_xp: int) -> int:
	lvl_up = 0
	lvls_up = 0
	if actual_level <= 1:
		lvl_up = 0
	else:
		for i in range(2, actual_level + 1):
			lvl_up += xp_for_level(i)
	while lvl_up + xp_for_level(actual_level + lvls_up + 1) <= all_xp and (actual_level + lvls_up) < MAX_LEVEL:
		lvl_up += xp_for_level(actual_level + lvls_up + 1)
		lvls_up += 1
	if lvls_up >= 1:
		new_level = actual_level + lvls_up
		return new_level
	return actual_level

def calc_all_experience(conexion, jwt_data: JWTDecoded, score: int) -> dict:
	record = False
	sum_xp: int = score * 10
	cursor = conexion.cursor(dictionary=True, buffered=True)
	query = "SELECT best_score, current_streak, xp, total_games, total_score, level, last_played FROM user_gamification WHERE user_id = %s"
	cursor.execute(query, (jwt_data.sub,))
	db_query = cursor.fetchone()
	if db_query is not None:
		best_score = int(db_query['best_score'])
		current_streak = int(db_query['current_streak'])
		all_xp = int(db_query['xp'])
		total_games = int(db_query['total_games']) + 1
		total_score = int(db_query['total_score']) + score
		actual_level = int(db_query['level'])
		if score > best_score:
			record = True
			if current_streak >= MAX_STREAK_BONUS:
				current_streak = int(db_query['current_streak'])
			else:
				current_streak = int(db_query['current_streak']) + 1
			sum_xp += NEW_BEST_BONUS + int((score * XP_PER_SCORE) * min(current_streak*STREAK_BONUS_PERCENT, MAX_STREAK_BONUS) / 100)
			best_score = score
		else:
			current_streak = 0
		all_xp += sum_xp
	else:
		actual_level = 1
		current_streak = 1
		best_score = score
		sum_xp += NEW_BEST_BONUS
		record = True
		all_xp = sum_xp
		total_games = 1
		total_score = score

	leveled_up = False
	if actual_level >= MAX_LEVEL:
		return {
			"level" : MAX_LEVEL,
			"best_score" : best_score,
			"xp_earned" : sum_xp,
			"xp" : all_xp,
		 	"total_games" : total_games,
			"total_score" : total_score,
			"current_streak" : current_streak,
		 	"record" : record,
			"leveled_up" : leveled_up,
			}
	level_up = levels_gained(actual_level, all_xp)
	if level_up > actual_level:
		leveled_up = True
	return {
			"level" : level_up,
			"best_score" : best_score,
			"xp_earned" : sum_xp,
			"xp" : all_xp,
		 	"total_games" : total_games,
			"total_score" : total_score,
			"current_streak" : current_streak,
		 	"record" : record,
			"leveled_up" : leveled_up,
			}

def archivements_complete_list(conexion, user_id: int, score: int, dict_user_gamification: dict) -> list:
	archivements_unlocked = []
	total_achievement_xp = 0
	cursor = conexion.cursor(dictionary=True)
	cursor.execute("SELECT achievement_id FROM user_achievements WHERE user_id = %s", (user_id,))
	unlocked_ids = {row['achievement_id'] for row in cursor.fetchall()}
	cursor.execute("SELECT id, name, description, badge_icon, xp_reward, category, threshold FROM achievements")
	all_achievements = cursor.fetchall()
	
	for achievement in all_achievements:
		if achievement['id'] in unlocked_ids:
			continue
		
		category = achievement['category']
		threshold = int(achievement['threshold'])
		met = False
		
		if category == 'score':
			met = score >= threshold
		elif category == 'games':
			met = dict_user_gamification['total_games'] >= threshold
		elif category == 'total':
			met = dict_user_gamification['total_score'] >= threshold
		elif category == 'level':
			met = dict_user_gamification['level'] >= threshold
		
		if met:
			cursor.execute(
				"INSERT IGNORE INTO user_achievements (user_id, achievement_id) VALUES (%s, %s)",
				(user_id, achievement['id'])
			)
			total_achievement_xp += int(achievement['xp_reward'])
			archivements_unlocked.append({
				"id": achievement['id'],
				"name": achievement['name'],
				"description": achievement['description'],
				"badge_icon": achievement['badge_icon'],
				"xp_reward": int(achievement['xp_reward']),
				"category": category,
				"threshold": threshold,
				"unlocked": True
			})
	
	if total_achievement_xp > 0:
		conexion.commit()
	
	return {
		"achievements_unlocked": archivements_unlocked,
		"total_achievement_xp": total_achievement_xp
	}


def insert_game_record(conexion, user_id: int, score: int, difficulty: str = 'Normal') -> None:
	cursor = conexion.cursor()
	query = "INSERT INTO games (user_id, score, difficulty) VALUES (%s, %s, %s)"
	query_executor(conexion, cursor, query, params=(user_id, score, difficulty), commit=True)


def upsert_user_gamification(conexion, user_id: int, data: dict) -> None:
	cursor = conexion.cursor()
	query = """
		INSERT INTO user_gamification (user_id, best_score, current_streak, xp, total_games, total_score, level)
		VALUES (%s, %s, %s, %s, %s, %s, %s)
		ON DUPLICATE KEY UPDATE
			best_score = VALUES(best_score),
			current_streak = VALUES(current_streak),
			xp = VALUES(xp),
			total_games = VALUES(total_games),
			total_score = VALUES(total_score),
			level = VALUES(level)
	"""
	params = (
		user_id,
		data['best_score'],
		data['current_streak'],
		data['xp'],
		data['total_games'],
		data['total_score'],
		data['level']
	)
	query_executor(conexion, cursor, query, params=params, commit=True)

@experience.post("/game-complete")
async def game_complete_calc(request: Request, access_token: Annotated[dict, Depends(decode_token)]) -> dict:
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
		json_input = await request.body()
		json_data = json.loads(json_input.decode('utf-8'))
		jwt_data = JWTDecoded(**access_token)
		try:
			addPlayerScore(int(jwt_data.sub), int(json_data['score']))
		except Exception as e:
			print(f"[Blockchain] Error guardando score: {e}")
		dict_user_gamification = calc_all_experience(conexion, jwt_data, json_data['score'])
		archivements_result = archivements_complete_list(conexion, int(jwt_data.sub), json_data['score'], dict_user_gamification)
		if archivements_result['total_achievement_xp'] > 0:
			dict_user_gamification['xp'] += archivements_result['total_achievement_xp']
			new_level = levels_gained(dict_user_gamification['level'], dict_user_gamification['xp'])
			if new_level > dict_user_gamification['level']:
				dict_user_gamification['leveled_up'] = True
				dict_user_gamification['level'] = new_level
		
		dict_user_gamification['achievements_unlocked'] = archivements_result['achievements_unlocked']

		valid_difficulties = {'Easy', 'Normal', 'Hard'}
		difficulty = json_data.get('difficulty', 'Normal')
		if difficulty not in valid_difficulties:
			difficulty = 'Normal'
		insert_game_record(conexion, int(jwt_data.sub), json_data['score'], difficulty)
		upsert_user_gamification(conexion, int(jwt_data.sub), dict_user_gamification)
		return {"status": True, "msg": dict_user_gamification}
	except ResponseError as e:
		raise e
	except Exception as e:
		raise e
	finally:
		if conexion:
			conexion.close()