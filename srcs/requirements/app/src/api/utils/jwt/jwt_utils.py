from fastapi.security import OAuth2PasswordBearer
from typing_extensions import Annotated
from fastapi import Depends
from fastapi.exceptions import HTTPException
import jwt
from datetime import datetime, timezone, timedelta

from ...oauth.config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def encode_token(payload: dict) -> str:
	expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
	payload_Dict = {
		"sub": str(payload['id']),
		"username": payload['username'],
		"email": payload.get('email', ''),
		"exp": expire
	}
	token = jwt.encode(payload_Dict, SECRET_KEY, algorithm=ALGORITHM)
	return token

def decode_token(token: Annotated[str, Depends(oauth2_scheme)]) -> dict | HTTPException:
	try:
		data = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
		if "sub" not in data:
			raise HTTPException(
				status_code=401,
				detail="Token inválido: falta identificador de usuario",
				headers={"WWW-Authenticate": "Bearer"}
			)
		return data
	except jwt.ExpiredSignatureError:
		raise HTTPException(
			status_code=401,
			detail="Token expirado",
			headers={"WWW-Authenticate": "Bearer"}
		)
	except jwt.InvalidTokenError:
		raise HTTPException(
			status_code=401,
			detail="Token inválido",
			headers={"WWW-Authenticate": "Bearer"}
		) 
