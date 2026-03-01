"""
Analytics Dashboard Endpoint
- GET  /api/analytics/graphs  → graphs (timeline, top games, difficulty distribution)
"""

from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from ..conexion.conexion import get_connection
from ..utils.jwt.jwt_utils import decode_token

analytics_router = APIRouter()


def get_date_filter(range_type: str, start_date: Optional[str] = None, end_date: Optional[str] = None):
	if range_type == '7days':
		return ("created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)", [])
	elif range_type == '30days':
		return ("created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [])
	elif range_type == 'custom':
		if not start_date or not end_date:
			raise HTTPException(status_code=400, detail="Custom range requires start_date and end_date")
		# Validate that start_date is not after end_date
		if start_date > end_date:
			raise HTTPException(status_code=400, detail="Start date cannot be after end date")
		return ("created_at BETWEEN %s AND %s", [start_date, end_date])
	else:  # 'all'
		return ("1=1", [])


def parse_difficulty_filter(difficulty: str):
	if not difficulty:
		return ['Easy', 'Normal', 'Hard']
	diff_list = [d.strip() for d in difficulty.split(',')]
	valid_difficulties = ['Easy', 'Normal', 'Hard']
	for d in diff_list:
		if d not in valid_difficulties:
			raise HTTPException(status_code=400, detail=f"Invalid difficulty: {d}")
	return (diff_list)


@analytics_router.get("/graphs")
def get_analytics_stats(token: Annotated[dict, Depends(decode_token)], range: str = Query('all'),
	difficulty: str = Query('Easy,Normal,Hard'), start_date: Optional[str] = Query(None),
	end_date: Optional[str] = Query(None)):
	
	user_id = int(token.get("sub"))
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	
	# filters
	date_filter, date_params = get_date_filter(range, start_date, end_date)
	diff_list = parse_difficulty_filter(difficulty)
	diff_placeholders = ','.join(['%s'] * len(diff_list))


	# QUERY 1: timeline (line chart)
	cursor.execute(
		f"""SELECT DATE(created_at) as date, AVG(score) as avg_score, COUNT(*) as games_count
		FROM games WHERE user_id = %s AND {date_filter} AND difficulty IN ({diff_placeholders})
		GROUP BY DATE(created_at) ORDER BY date ASC""", 
		[user_id] + date_params + diff_list)
	timeline = cursor.fetchall()
	
	for entry in timeline:
		if entry.get('date'):
			entry['date'] = entry['date'].isoformat()


	# QUERY 2: top 10 games (bar chart)
	cursor.execute(
		f"""SELECT id, score, difficulty, created_at
		FROM games WHERE user_id = %s AND {date_filter} AND difficulty IN ({diff_placeholders})
		ORDER BY score DESC LIMIT 10""", 
		[user_id] + date_params + diff_list)
	top_games = cursor.fetchall()
	
	chart_data = {"labels": [], "scores": [], "colors": []}
	colors = {'Easy': 'rgba(75, 192, 192, 0.7)', 'Normal': 'rgba(54, 162, 235, 0.7)', 'Hard': 'rgba(255, 99, 132, 0.7)'}
	
	for i, game in enumerate(top_games):
		chart_data["labels"].append(f"Game #{i + 1} ({game['difficulty']})")
		chart_data["scores"].append(game['score'])
		chart_data["colors"].append(colors.get(game['difficulty']))
		game['created_at'] = game['created_at'].isoformat()


	# QUERY 3: difficulty distribution (pie chart)
	cursor.execute(
		f"""SELECT difficulty, COUNT(*) as count
		FROM games WHERE user_id = %s AND {date_filter} AND difficulty IN ({diff_placeholders})
		GROUP BY difficulty""", 
		[user_id] + date_params + diff_list)
	difficulty_stats = cursor.fetchall()
	for stat in difficulty_stats:
		stat['color'] = colors.get(stat['difficulty'])
	
	cursor.close()
	conn.close()
	return ({"timeline": timeline, "top_games_chart": chart_data, "difficulty_stats": difficulty_stats})
