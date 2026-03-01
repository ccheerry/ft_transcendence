# Standard library imports
import bcrypt
import json

# Third-party imports
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# Local imports
from ..conexion.conexion import get_connection
from ..utils.jwt.jwt_utils import encode_token
from ..utils.response import Response, ResponseError
from ..utils.query import query_executor

login_user_router = APIRouter()

class BaseResponse(BaseModel):
	success: bool
	message: str

class ResponseCorrect(BaseResponse):
	user_id: int
	username: str
	email: str

class ResponseWrong(BaseResponse):
	error: str


class UserLogin(BaseModel):
	username: str
	password: str


def validate_user(user_data: UserLogin) -> dict:
	"""
	Validate the user and return user data if successful
	"""
	conexion = get_connection()
	if not conexion:
		raise ResponseError(
			status=False,
			error=500,
			msg="No se pudo conectar a la base de datos"
		)
	
	try:
		if user_data.username and user_data.password:
			cursor = conexion.cursor(dictionary=True)
			query = "SELECT id, username, email, password FROM users WHERE username = %s"
			db_user = query_executor(conexion, cursor, query, fetch_all=1, params=(user_data.username,))
			
			if db_user:
				if bcrypt.checkpw(user_data.password.encode('utf-8'), 
								db_user['password'].encode('utf-8')):
					return {
						"user_id": db_user['id'],
						"username": db_user['username'],
						"email": db_user['email']
					}
			
			raise ResponseError(
				status=False,
				error=401,
				msg="Usuario o contraseña inválidos"
			)
		
		raise ResponseError(
			status=False,
			error=400,
			msg="Usuario o contraseña requeridos"
		)
	except ResponseError:
		raise
	except Exception as e:
		raise ResponseError(
			status=False,
			error=500,
			msg=str(e)
		)
	finally:
		conexion.close()

@login_user_router.post("/login")
async def login(request: Request) -> JSONResponse:
	"""
	To login the user
	"""
	print("[POST /login] Petición de login recibida")
	try:
		json_input = await request.body()
		json_data = json.loads(json_input.decode('utf-8'))
		print(f"[POST /login] Datos recibidos: username={json_data.get('username')}, password={'*' * len(json_data.get('password', ''))}")
		
		user_login = UserLogin(**json_data)
		user_data = validate_user(user_login)
		token = encode_token({"id": user_data["user_id"], "username": user_data["username"], "email": user_data["email"]})
		
		response_data = {
			"success": True,
			"access_token": token,
			"token_type": "bearer",
			"user": {
				"id": user_data["user_id"],
				"username": user_data["username"],
				"email": user_data["email"]
			}
		}
		print(f"[POST /login] Login exitoso para usuario: {user_data['username']}")
		return JSONResponse(status_code=200, content=response_data)
	except ResponseError as e:
		print(f"[POST /login] Error: {e.msg}")
		raise e
	except json.JSONDecodeError:
		print("[POST /login] Error: JSON inválido")
		raise ResponseError(
			status=False,
			error=400,
			msg="El formato del JSON no es válido"
		)
	except Exception as e:
		print(f"[POST /login] Error inesperado: {str(e)}")
		raise ResponseError(
			status=False,
			error=500,
			msg=str(e)
		)