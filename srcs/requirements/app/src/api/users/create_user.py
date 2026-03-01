# Standard library imports
import bcrypt
import json
import re
from typing import Optional, Union
import secrets
import string

# Third-party imports
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator, ValidationError

# Local imports
from ..conexion.conexion import get_connection
from ..utils.jwt.jwt_utils import encode_token
from ..utils.response import Response, ResponseError
from ..utils.query import query_executor

create_user_router = APIRouter()

class UserCreate(BaseModel):
	email: str
	username: str
	password: str = None
	sub: str = None
	picture: str = "default_photo"

	@field_validator('email')
	def validate_email(cls, v):
		regex = r'^[a-zA-Z0-9.%-]+@[a-zA-Z0-9.]+\.[a-zA-Z]{2,}$'
		if not re.match(regex, v):
			raise ValueError('InvalidEmail')
		return v

	@field_validator('password')
	def validate_password(cls, v):
		if len(v) < 8:
			raise ValueError('PasswordTooShort')
		if not re.match(r'^[a-zA-Z0-9]+$', v):
			raise ValueError('InvalidPassword')
		return v

class UserResponse(BaseModel):
	success: bool
	message: str
	username: Optional[str] = None
	error: Optional[str] = None

def create_user(user_data: UserCreate) -> Response:
	"""
	Crea un usuario usando el modelo UserCreate
	"""
	conexion = get_connection()

	if not conexion:
		raise Exception("Unable to connect to the Database")

	try:
		cursor = conexion.cursor(dictionary=True)
		query = "SELECT email, username FROM users WHERE email=%s OR username=%s"
		existing_user = query_executor(conexion, cursor, query, fetch_all=1, params=(user_data.email, user_data.username))

		if existing_user:
			if existing_user['email'] == user_data.email and existing_user['username'] == user_data.username:
				message = "UserExists"
			elif existing_user['username'] == user_data.username:
				message = "UserExists"
			else:
				message = "EmailExists"
			raise ResponseError(status=False, error=400, msg=message)

		hashed_password = None
		if user_data.password:
			password_bytes = user_data.password.encode('utf-8')
			salt = bcrypt.gensalt()
			hashed_password = bcrypt.hashpw(password_bytes, salt).decode('utf-8')

		insert_query = "INSERT INTO users (email, username, password, sub, picture) VALUES (%s, %s, %s, %s, %s)"
		query_executor(conexion, cursor, insert_query, params=(
			user_data.email,
			user_data.username,
			hashed_password,
			user_data.sub,
			user_data.picture
		), commit=True)

		user_id = cursor.lastrowid
		conexion.close()
		return Response(
			status=True,
			msg={"message": "User created", "username": user_data.username, "user_id": user_id}
		)
	except ResponseError:
		conexion.close()
		raise
	except Exception as e:
		conexion.close()
		raise Exception(str(e))

def generate_password() -> str:
	alfabeth = string.ascii_letters + string.digits
	long = 20
	password = ''.join(secrets.choice(alfabeth) for _ in range(long))
	return password

def exist_user(request: dict) -> Response:
	conexion = get_connection()

	if not conexion:
		raise ResponseError(
			status=False,
			error=500,
			msg="No se pudo conectar a la base de datos"
		)
	try:
		if not request['email']:
			raise ResponseError(
				status=False,
				error=400,
				msg="No hay email en la request de google oauth"
			)
		user_oauth = UserCreate(email=request['email'], username=request['name'], password=generate_password(), sub=request['sub'], picture=request['picture'])
		cursor = conexion.cursor(dictionary=True)
		query = "SELECT id, email, username FROM users WHERE email=%s"
		existing_user = query_executor(conexion, cursor, query, fetch_all=1, params=(user_oauth.email,))
		if not existing_user:
			response = create_user(user_oauth)
			user_id = response.msg["user_id"]
			return Response (
				status= True,
				msg = {
					"id": user_id,
					"email": user_oauth.email,
					"username": user_oauth.username,
					"sub": user_oauth.sub,
					"picture": user_oauth.picture
				}
			)
		else:
			print("Estoy en el else")
			update_query = """
			UPDATE users
			SET sub = %s, picture = %s
			WHERE email = %s
			"""
			query_executor(conexion, cursor, update_query, params=(
				user_oauth.sub,
				user_oauth.picture,
				user_oauth.email), commit=True)

			select_query= """
			SELECT id, email, username, sub, picture FROM users WHERE email = %s
			"""
			db_user = query_executor(conexion, cursor, select_query, fetch_all=1, params=(user_oauth.email,))
			return Response(
					status= True,
					msg = {
						"id": db_user['id'],
						"email": db_user['email'],
						"username": db_user['username'],
						"sub": db_user['sub'],
						"picture": db_user['picture']
					}
				)
	except Exception as e:
		raise ResponseError(
			status=False,
			error=500,
			msg=str(e)
		)
	finally:
		conexion.close()

@create_user_router.post("/register")
async def register(request: Request) -> Response:
	"""
	To create the user in the app
	"""
	print("[POST /register]")
	try:
		json_input = await request.body()
		json_data = json.loads(json_input.decode('utf-8'))
		print(f"[POST /register] New user: email={json_data.get('email')}, username={json_data.get('username')}")

		user_data = UserCreate(**json_data)
		response = create_user(user_data)

		if not response.status:
			print(f"[POST /register] Registration failure. Reason: {response.msg}")
			raise ResponseError(
				status=response.status,
				error=response.error,
				msg=response.msg
			)

		## Registration successfull ##

		# Create session cookie (JWT)
		jwt_token = encode_token({
			"id": response.msg["user_id"],
			"username": user_data.username,
			"email": user_data.email
		})

		# Send cookie to the user
		print(f"[POST /register] Registration success. Username: {response.msg['username']}")
		return JSONResponse(
			status_code=200,
			content={
				"success": True,
				"access_token": jwt_token,
				"token_type": "bearer"
			}
		)
	except ResponseError:
		raise
	except ValidationError as e:
		first_err = e.errors()[0] if e.errors() else {}
		msg = first_err.get('msg', 'ValidationError').split(', ')[-1]
		print(f"[POST /register] Validation failure (400). Message: {msg}")
		raise ResponseError(
			status=False,
			error=400,
			msg=msg
		)
	except json.JSONDecodeError:
		print(f"[POST /register] Registration failure (400). Message: JSON request not valid")
		raise ResponseError(
			status=False,
			error=400,
			msg="JSONNotValid"
		)
	except Exception as e:
		raise ResponseError(
			status=False,
			error=500,
			msg="InternalError"
		)
