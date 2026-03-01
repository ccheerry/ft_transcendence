from pathlib import Path
from dotenv import load_dotenv
import os
from authlib.integrations.starlette_client import OAuth


from ..utils.vault import *

# Cargar variables de entorno desde .env
# __file__ -> config.py -> oauth -> api -> backend_python -> trascendence
env_path = Path(__file__).resolve().parent.parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# Configuración JWT
SECRET_KEY = get_creds("JWT_SECRET")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(get_creds("ACCESS_TOKEN_EXPIRE_MINUTES"))

# Configuración OAuth Google
GOOGLE_CLIENT_ID = get_creds("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = get_creds("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = get_creds("GOOGLE_REDIRECT_URI")

if not all([GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI]):
	raise RuntimeError("Missing required Google OAuth enviroment variables")

oauth = OAuth()
oauth.register(
	name='google',
	server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
	client_id=GOOGLE_CLIENT_ID,
	client_secret=GOOGLE_CLIENT_SECRET,
	client_kwargs={
		'scope': 'email openid profile'
	}
)

