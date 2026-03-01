# Third-party imports
from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, RedirectResponse
from urllib.parse import quote_plus

# Local imports - Usar imports relativos
from .config import oauth, GOOGLE_REDIRECT_URI
from ..users.create_user import exist_user
from ..utils.jwt.jwt_utils import encode_token
from ..utils.response import Response, ResponseError

create_user_google_router = APIRouter()


@create_user_google_router.get("/login_google")
async def login_google(request: Request):
	return await oauth.google.authorize_redirect(request, GOOGLE_REDIRECT_URI)

@create_user_google_router.get('/auth')
async def auth(request: Request):
	print("[GET /auth] Callback de Google OAuth recibido")
	try:
		token = await oauth.google.authorize_access_token(request)
	except OAuthError as e:
		print(f"[GET /auth] Error OAuth: {e}")
		return RedirectResponse(url="/auth/callback?error=Failed to authenticate with Google", status_code=302)
	
	user = token.get('userinfo')
	if not user:
		return RedirectResponse(url="/auth/callback?error=No user information received from Google", status_code=302)
	
	try:
		response = exist_user(user)
		if response.status:
			user_data = response.msg
			jwt_token = encode_token({
				"id": user_data["id"],
				"username": user_data["username"],
				"email": user_data["email"]
			})
			picture = user.get('picture', '')
			callback_url = f"/auth/callback?token={jwt_token}&username={user_data['username']}&email={user_data['email']}&picture={quote_plus(picture)}"
			return RedirectResponse(url=callback_url, status_code=302)
		else:
			return RedirectResponse(url="/auth/callback?error=Error al procesar usuario de OAuth", status_code=302)
	except Exception as e:
		print(f"[GET /auth] Error procesando usuario: {e}")
		return RedirectResponse(url=f"/auth/callback?error={str(e)}", status_code=302)