"""
GDPR Compliance Endpoints:
- GET    /api/gdpr/export/{format}                 → Request data export (sends confirmation email)
- GET    /api/gdpr/confirm-export/{token}/{format} → Confirm and download export
- POST   /api/gdpr/request-deletion                → Request account deletion (sends confirmation email)
- DELETE /api/gdpr/confirm-deletion/{token}        → Confirm deletion with token
"""

import json
import bcrypt
import secrets
import smtplib
import os
from datetime import datetime, timedelta
from io import StringIO
from typing import Annotated
from email.mime.text import MIMEText
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from ..conexion.conexion import get_connection
from ..utils.jwt.jwt_utils import decode_token

gdpr_router = APIRouter()

class DeletionRequest(BaseModel):
	password: str


def send_email(smtp_email: str, smtp_password: str, receiver: str, subject: str, body: str):
	smtp_server = os.getenv('SMTP_SERVER')
	smtp_port = int(os.getenv('SMTP_PORT'))
	msg = MIMEText(body)
	msg['Subject'] = subject
	msg['From'] = smtp_email
	msg['To'] = receiver
	
	try:
		with smtplib.SMTP(smtp_server, smtp_port) as server:
			server.starttls()
			server.login(smtp_email, smtp_password)
			server.send_message(msg)
		return (True)
	except smtplib.SMTPAuthenticationError:
		print("SMTP Authentication Error: Check SMTP_EMAIL and SMTP_PASSWORD")
		raise HTTPException(status_code=500, detail="Email configuration error")
	except smtplib.SMTPException as e:
		print(f"SMTP Error: {e}")
		raise HTTPException(status_code=500, detail="Failed to send email")
	except Exception as e:
		print(f"Error sending email: {e}")
		raise HTTPException(status_code=500, detail="Failed to send email")


def send_export_request_email(user_email: str, username: str, token: str, export_format: str):
	smtp_email = os.getenv('SMTP_EMAIL')
	smtp_password = os.getenv('SMTP_PASSWORD')
	subject = "Confirm Data Export - ft_transcendence"
	link = f"https://localhost:1443/api/gdpr/confirm-export/{token}/{export_format}"
	body = f"""Hello {username},

You requested to export your data in {export_format.upper()} format.

Click this link to download your data:
{link}

This link expires in 24 hours.

If you did not request this, ignore this email."""
	
	return (send_email(smtp_email, smtp_password, user_email, subject, body))


def send_deletion_email(user_email: str, username: str, token: str):
	smtp_email = os.getenv('SMTP_EMAIL')
	smtp_password = os.getenv('SMTP_PASSWORD')
	subject = "Confirm Account Deletion - ft_transcendence"
	link = f"https://localhost:1443/api/gdpr/confirm-deletion/{token}"
	body = f"""Hello {username},

You requested to DELETE your account.

WARNING: This action is IRREVERSIBLE!
All your data will be permanently deleted

Click this link to confirm deletion:
{link}

This link expires in 24 hours.

If you did not request this, ignore this email."""
	
	return (send_email(smtp_email, smtp_password, user_email, subject, body))


def validate_format(format: str):
	if format not in ['json', 'csv']:
		raise HTTPException(status_code=400, detail="Invalid format. Use 'json' or 'csv'")


def create_gdpr_token(user_id: int, operation_type: str):
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	token_str = secrets.token_urlsafe(32)
	expires_at = datetime.now() + timedelta(hours=24)
	cursor = conn.cursor(dictionary=True)
	try:
		cursor.execute("""INSERT INTO gdpr_tokens (user_id, token, operation_type, expires_at)
			VALUES (%s, %s, %s, %s)""", (user_id, token_str, operation_type, expires_at))
		conn.commit()
	except Exception as e:
		cursor.close()
		conn.close()
		raise HTTPException(status_code=500, detail=f"Error creating token: {e}")
	finally:
		cursor.close()
		conn.close()
	
	return (token_str, expires_at)


def validate_token(token: str, operation_type: str):
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	cursor.execute("""SELECT id, user_id, expires_at, used
		FROM gdpr_tokens WHERE token = %s AND operation_type = %s""", 
		(token, operation_type))
	token_data = cursor.fetchone()
	cursor.close()
	conn.close()
	
	if not token_data:
		raise HTTPException(status_code=404, detail=f"Invalid {operation_type} token")
	if token_data['used']:
		raise HTTPException(status_code=400, detail="Token already used")
	if datetime.now() > token_data['expires_at']:
		raise HTTPException(status_code=400, detail="Token expired")
	
	return (token_data['id'], token_data['user_id'])


def mark_token_used(token_id: int):
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	
	cursor = conn.cursor()
	cursor.execute("UPDATE gdpr_tokens SET used = TRUE, used_at = NOW() WHERE id = %s", (token_id,))
	conn.commit()
	cursor.close()
	conn.close()


def get_all_user_data(user_id: int):
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	
	# User
	cursor.execute("SELECT id, email, username, picture, sub FROM users WHERE id = %s", (user_id,))
	user = cursor.fetchone()
	if not user:
		raise HTTPException(status_code=404, detail="User not found")
	
	# Stats
	cursor.execute("""SELECT best_score, total_score, games, total_jumps, total_double_jumps, average_score, average_double_jumps
		FROM stats WHERE user_id = %s""", (user_id,))
	stats = cursor.fetchone() or {"message": "No stats available"}
	
	# Games History
	cursor.execute("""SELECT id, score, duration_seconds, jumps, double_jumps, difficulty, created_at
		FROM games WHERE user_id = %s ORDER BY created_at DESC""", (user_id,))
	games = cursor.fetchall()
	
	for game in games:
		if game.get('created_at'):
			game['created_at'] = game['created_at'].isoformat()
	
	# Gamification
	cursor.execute("""SELECT best_score, current_streak, xp, total_games, total_score, level, last_played
		FROM user_gamification WHERE user_id = %s""", (user_id,))
	gamification = cursor.fetchone()
	if gamification and gamification.get('last_played'):
		gamification['last_played'] = gamification['last_played'].isoformat()
	if not gamification:
		gamification = {"message": "No gamification data available"}
	
	# Achievements Unlocked
	cursor.execute("""SELECT ua.id, ua.unlocked_at, a.name, a.description, a.badge_icon, a.xp_reward, a.category, a.threshold
		FROM user_achievements ua JOIN achievements a ON ua.achievement_id = a.id
		WHERE ua.user_id = %s ORDER BY ua.unlocked_at DESC""", (user_id,))
	achievements = cursor.fetchall()
	
	for achievement in achievements:
		if achievement.get('unlocked_at'):
			achievement['unlocked_at'] = achievement['unlocked_at'].isoformat()
	
	# Friends
	cursor.execute("""SELECT f.id, f.user_id, f.friend_id, u.username, u.email
		FROM friendships f JOIN users u ON f.friend_id = u.id
		WHERE f.user_id = %s ORDER BY f.id""", (user_id,))
	friendships = cursor.fetchall()

	for f in friendships:
		f['friend_username'] = f.pop('username')
		f['friend_email'] = f.pop('email')

	cursor.close()
	conn.close()
	return ({"user": user, "stats": stats, "games": games, "gamification": gamification, 
		"achievements": achievements, "friends": friendships, "export_date": datetime.now().isoformat(), 
		"total_games": len(games), "total_achievements": len(achievements), "total_friends": len(friendships)})


def dict_to_csv(data):
	output = StringIO()

	output.write("=== USER ===\n")
	output.write("field,value\n")
	for key, val in data['user'].items():
		output.write(f"{key},{val}\n")

	output.write("\n=== STATS ===\n")
	output.write("metric,value\n")
	for key, val in data['stats'].items():
		output.write(f"{key},{val}\n")
	
	output.write("\n=== GAMES ===\n")
	if data['games']:
		headers = list(data['games'][0].keys())
		output.write(",".join(headers) + "\n")
		for game in data['games']:
			vals = [str(game[h]) for h in headers]
			output.write(",".join(vals) + "\n")
	
	output.write("\n=== GAMIFICATION ===\n")
	output.write("metric,value\n")
	for key, val in data['gamification'].items():
		output.write(f"{key},{val}\n")
	
	output.write("\n=== ACHIEVEMENTS ===\n")
	if data['achievements']:
		headers = list(data['achievements'][0].keys())
		output.write(",".join(headers) + "\n")
		for achievement in data['achievements']:
			vals = [str(achievement[h]) for h in headers]
			output.write(",".join(vals) + "\n")

	output.write("\n=== FRIENDS ===\n")
	output.write("id,friend_id,username,email\n")
	for f in data['friends']:
		output.write(f"{f['id']},{f['friend_id']},{f['friend_username']},{f['friend_email']}\n")
	
	return (output.getvalue())


@gdpr_router.get("/export/{format}")
def request_export(format: str, token: Annotated[dict, Depends(decode_token)]):
	validate_format(format)
	user_id = int(token.get("sub"))
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	cursor.execute("SELECT username, email FROM users WHERE id = %s", (user_id,))
	user = cursor.fetchone()
	cursor.close()
	conn.close()
	
	if not user:
		raise HTTPException(status_code=404, detail="User not found")
	token_str, expires_at = create_gdpr_token(user_id, 'export')
	send_export_request_email(user['email'], user['username'], token_str, format)
	
	return ({"success": True,
		"message": "Confirmation email sent. Check your inbox to download your data.",
		"message_key": "confirmationEmailSent",
		"email": user['email'], "format": format, "expires_at": expires_at.isoformat()})


@gdpr_router.get("/confirm-export/{token}/{format}")
def confirm_export(token: str, format: str):
	validate_format(format)
	token_id, user_id = validate_token(token, 'export')
	mark_token_used(token_id)
	
	data = get_all_user_data(user_id)
	username = data['user']['username']
	timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
	filename = f"gdpr_{username}_{timestamp}.{format}"
	
	# Generate file content
	if format == 'json':
		content = json.dumps(data, indent=2, ensure_ascii=False, default=str)
		media_type = "application/json"
	else:  # csv
		content = dict_to_csv(data)
		media_type = "text/csv"
	
	return Response(content=content, media_type=media_type,
		headers={"Content-Disposition": f"attachment; filename={filename}"})

@gdpr_router.post("/request-deletion")
def request_deletion(req: DeletionRequest, token: Annotated[dict, Depends(decode_token)]):
	user_id = int(token.get("sub"))
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	cursor.execute("SELECT email, username, password FROM users WHERE id = %s", (user_id,))
	user = cursor.fetchone()
	cursor.close()
	conn.close()
	
	if not user:
		raise HTTPException(status_code=404, detail="User not found")
	if not bcrypt.checkpw(req.password.encode('utf-8'), user['password'].encode('utf-8')):
		raise HTTPException(status_code=401, detail="Incorrect password")
	
	token_str, expires_at = create_gdpr_token(user_id, 'deletion')
	send_deletion_email(user['email'], user['username'], token_str)
	
	return ({"success": True, "message": "Confirmation email sent. Please check your inbox.",
		"message_key": "confirmationEmailSent",
		"email": user['email'], "expires_at": expires_at.isoformat()})


@gdpr_router.delete("/confirm-deletion/{token}")
def confirm_deletion(token: str):
	token_id, user_id = validate_token(token, 'deletion')
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	cursor.execute("SELECT username, email FROM users WHERE id = %s", (user_id,))
	user = cursor.fetchone()
	
	if not user:
		cursor.close()
		conn.close()
		raise HTTPException(status_code=404, detail="User not found")
	
	cursor.execute("UPDATE gdpr_tokens SET used = TRUE, used_at = NOW() WHERE id = %s", (token_id,))
	cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
	conn.commit()
	cursor.close()
	conn.close()
	
	return ({"success": True, "message": "Account permanently deleted",
		"username": user['username'], "email": user['email'],
		"deleted_at": datetime.now().isoformat()})


def _do_delete_account(token: str):
	"""Shared logic for account deletion (used by both DELETE and GET endpoints)."""
	token_id, user_id = validate_token(token, 'deletion')
	conn = get_connection()
	if not conn:
		raise HTTPException(status_code=503, detail="Database connection error")
	cursor = conn.cursor(dictionary=True)
	cursor.execute("SELECT username, email FROM users WHERE id = %s", (user_id,))
	user = cursor.fetchone()
	if not user:
		cursor.close(); conn.close()
		raise HTTPException(status_code=404, detail="User not found")
	cursor.execute("UPDATE gdpr_tokens SET used = TRUE, used_at = NOW() WHERE id = %s", (token_id,))
	cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
	conn.commit()
	cursor.close(); conn.close()
	return user['username']


@gdpr_router.get("/confirm-deletion/{token}")
def confirm_deletion_link(token: str):
	"""Handle account deletion confirmed via email link (browser GET request)."""
	try:
		username = _do_delete_account(token)
		html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Account Deleted</title>
  <meta http-equiv="refresh" content="6;url=https://localhost:1443/login">
  <style>
    body {{ font-family: system-ui, sans-serif; max-width: 480px; margin: 5rem auto;
           text-align: center; color: #e5e7eb; background: #111827; padding: 2rem; border-radius: 12px; }}
    h2 {{ color: #34d399; }} a {{ color: #a78bfa; }}
  </style>
</head>
<body>
  <h2>✅ Account deleted</h2>
  <p>Hello <strong>{username}</strong>, your account has been permanently deleted.</p>
  <p style="color:#9ca3af;font-size:0.9rem">You will be redirected to the login page in 6 seconds…</p>
  <a href="https://localhost:1443/login">Go to login now</a>
</body>
</html>"""
		return HTMLResponse(content=html)
	except HTTPException as e:
		html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"><title>Error</title>
  <style>
    body {{ font-family: system-ui, sans-serif; max-width: 480px; margin: 5rem auto;
           text-align: center; color: #e5e7eb; background: #111827; padding: 2rem; border-radius: 12px; }}
    h2 {{ color: #f87171; }} a {{ color: #a78bfa; }}
  </style>
</head>
<body>
  <h2>⚠️ Error</h2>
  <p>{e.detail}</p>
  <a href="https://localhost:1443/login">Go to login</a>
</body>
</html>"""
		return HTMLResponse(content=html, status_code=e.status_code)
