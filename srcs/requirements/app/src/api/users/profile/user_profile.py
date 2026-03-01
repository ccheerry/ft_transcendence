import json
import re
from typing import Annotated
from fastapi.params import Depends
from pydantic import BaseModel
from fastapi import APIRouter, Header, Request
import bcrypt

from ...conexion.conexion import get_connection
from ...utils.jwt.jwt_utils import decode_token, encode_token
from ...utils.response import Response, ResponseError
from ..create_user import UserCreate
from ...utils.jwt.jwt_utils import oauth2_scheme
from ...utils.query import query_executor

user_profile_inter = APIRouter()

class JWTDecoded(BaseModel):
	sub: str
	username: str
	email: str
	exp: int


def query_consult(conexion, cursor, profile_data: dict, params: list, updates: list, jwt_data: JWTDecoded) -> str:
	if profile_data.get('email') is not None:
		email_regex = r'^[a-zA-Z0-9.%-]+@[a-zA-Z0-9.]+\.[a-zA-Z]{2,}$'
		if not re.match(email_regex, profile_data['email']):
			raise ResponseError(status=False, error=400, msg="InvalidEmail")
		updates.append("email = %s")
		params.append(profile_data['email'])
		
	if profile_data.get('username') is not None:
		updates.append("username = %s")
		params.append(profile_data['username'])
	
	if profile_data.get('picture') is not None:
		updates.append("picture = %s")
		params.append(profile_data['picture'])
	
	if profile_data.get('password') is not None:
		# Validate current password before allowing the change
		if not profile_data.get('current_password'):
			raise ResponseError(status=False, error=400, msg="Current password is required")
		cursor.execute("SELECT password FROM users WHERE email = %s AND username = %s",
			(jwt_data.email, jwt_data.username))
		user_row = cursor.fetchone()
		if not user_row:
			raise ResponseError(status=False, error=404, msg="User not found")
		stored_hash = user_row['password']
		if isinstance(stored_hash, str):
			stored_hash = stored_hash.encode('utf-8')
		if not bcrypt.checkpw(profile_data['current_password'].encode('utf-8'), stored_hash):
			raise ResponseError(status=False, error=400, msg="Incorrect current password")
		hashed = bcrypt.hashpw(profile_data['password'].encode('utf-8'), bcrypt.gensalt())
		updates.append("password = %s")
		params.append(hashed)
	
	if profile_data.get('username') is not None:
		query = """SELECT id FROM users WHERE username = %s AND id != %s"""
		check = query_executor(conexion=conexion, cursor=cursor, query=query, fetch_all=1, params=(profile_data['username'], jwt_data.sub))
		if check:
			raise ResponseError(status=False, error=400, msg="UserExists")

	if profile_data.get('email') is not None:
		query = """SELECT id FROM users WHERE email = %s AND id != %s"""
		check = query_executor(conexion=conexion, cursor=cursor, query=query, fetch_all=1, params=(profile_data['email'], jwt_data.sub))
		if check:
			raise ResponseError(status=False, error=400, msg="EmailExists")
		
	
	params.extend([jwt_data.email, jwt_data.username])
	query = f"UPDATE users SET {', '.join(updates)} WHERE email = %s AND username = %s"
	return query

@user_profile_inter.post("/modify")
async def modify_profile(request: Request, access_token: Annotated[str, Depends(decode_token)]) -> Response:
	conexion = None
	try:
		json_input = await request.body()
		json_data = json.loads(json_input.decode('utf-8'))
		jwt_data = JWTDecoded(**access_token)
		conexion = get_connection()
		if not conexion:
			raise ResponseError(
				status=False,
				error=400,
				msg="Could not connect to the database"
			)
		cursor = conexion.cursor(dictionary=True)
		updates = []
		params = []
		query = query_consult(conexion, cursor, json_data, params, updates, jwt_data)
		if not updates:
			raise ResponseError(status=False, error=400, msg="NoChanges")
		query_executor(conexion, cursor, query, params=tuple(params), commit=True)
		new_username = json_data.get('username', jwt_data.username)
		new_email = json_data.get('email', jwt_data.email)
		new_token = encode_token({
			"id": jwt_data.sub,
			"username": new_username,
			"email": new_email
		})
		
		return Response (
			status = True,
			msg = {
			"message": "Profile updated succesfully",
			"updated_fields": [field.split(" = ")[0] for field in updates],
			"access_token": new_token
			}
		)
	except ResponseError as e:
		raise e
	except Exception as e:
		raise ResponseError(
			status=False,
			error=500,
			msg=f"Internal Error: {str(e)}"
		)
	finally:
		if conexion:
			conexion.close()


@user_profile_inter.get("/")
def dashboard(access_token: Annotated[str, Depends(decode_token)]) -> Response:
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
		cursor = conexion.cursor(dictionary=True)
		query = "SELECT * FROM users WHERE email = %s AND username = %s"
		existing_user = query_executor(conexion, cursor, query, fetch_all=1, params=(jwt_data.email, jwt_data.username))
		if existing_user is not None:
			pic = existing_user.get('picture', 'default_photo')
			# If picture is stored as raw base64 (no data: prefix) and not a URL, add data URI prefix
			if pic and isinstance(pic, str) and not pic.startswith('data:') and pic != 'default_photo' and not (pic.startswith('http://') or pic.startswith('https://') or pic.startswith('//')):
				pic = f"data:image/png;base64,{pic}"
			return  Response(
					status = True,
					msg = {
						"email": existing_user['email'],
						"username": existing_user['username'],
						"sub": existing_user.get('sub'),
						"password": existing_user.get('password'),
						"picture": pic
					}
				)
		raise ResponseError(
			status=False,
			error=400,
			msg={
				"detail": "No login found",
				"headers": {"WWW-Authenticate": "Bearer"}
			}
		)
	except ResponseError as e:
		raise e
	except Exception as e:
		raise ResponseError(
			status=False,
			error=500,
			msg=f"Internal Error: {str(e)}"
		)
	finally:
		if conexion:
			conexion.close()