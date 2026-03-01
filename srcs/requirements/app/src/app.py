# Standard library imports
from typing import Annotated

# Third-party imports
from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.params import Depends
from contextlib import asynccontextmanager
import asyncio

# Local application imports
from api.login.login import login_user_router
from api.oauth.config import GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, SECRET_KEY
from starlette.middleware.sessions import SessionMiddleware
from api.users.create_user import create_user_router
from api.oauth.login_oauth import create_user_google_router
from api.users.profile.user_profile import user_profile_inter
from api.stats.stats_leaderboard import stats_user
from api.chat.llm_created import llm_agent
from api.users.gdpr import gdpr_router
from api.analytics.analytics import analytics_router
from api.gamification.experience import experience
from api.gamification.badges import badges
from api.gamification.profile import profile_gamification
from api.gamification.history import history_gamification
from api.gamification.leaderboard import leaderboard
from api.users.friends import friends_router
from api.utils.jwt.jwt_utils import decode_token
from api.utils.security import httpErrorHandler
from api.conexion.conexion import get_connection

@asynccontextmanager
async def lifespan(app: FastAPI):
	print("startup")
	max_retries = 10
	retry_delay = 5

	for attempt in range(1, max_retries + 1):
		try:
			conexion = get_connection()
			if not conexion:
				raise Exception("Could not connect to the database")
			cursor = conexion.cursor()
			cursor.execute("SHOW TABLES")
			tables = cursor.fetchall()
			cursor.close()
			conexion.close()

			print(f"Succesfully conected to the database. Tables found: {len(tables)}")
			break
		except Exception as e:
			print(f"Attempt {attempt}/{max_retries} failed: {e}")
			if attempt == max_retries:
				print("ERROR: Could not connect to the database after 10 attempts")
				raise
			print(f"Next attempt in {retry_delay} seconds...")
			await asyncio.sleep(retry_delay)

	yield
	print("end")

app = FastAPI(title="Transcendence API", version="1.0.0", lifespan=lifespan)

origins = [
	"http://10.5.0.2",
	"https://10.5.0.2",
	"http://10.5.0.3",
	"https://10.5.0.3",
	"http://10.5.0.4",
	"https://10.5.0.4",
	"https://localhost",
	"http://localhost",
	"https://localhost:1443",
	"http://localhost:1443",
	"http://localhost:5500",
	"http://127.0.0.1:5500",
	"https://localhost:1443/api/auth",
]

app.add_middleware(
	CORSMiddleware,
	allow_origins = origins,
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
	)
# Session middleware required by Authlib (stores oauth state)
app.add_middleware(SessionMiddleware, secret_key=SECRET_KEY)
app.middleware('http')(httpErrorHandler)

oauth = OAuth()
oauth.register(
	name='google',
	server_metadata_url = "https://accounts.google.com/.well-known/openid-configuration",
	client_id = GOOGLE_CLIENT_ID,
	client_secret = GOOGLE_CLIENT_SECRET,
	client_kwargs= {
		'scope': 'email openid profile',
		'redirect_uri': GOOGLE_REDIRECT_URI
	}
)
# Exponer la instancia OAuth en app.state para evitar importaciones circulares
app.state.oauth = oauth

@app.get("/api")
def read_root():
	print("[GET /] Petición recibida en raíz")
	return {"message": "Transcendence API - Migrado de PHP", "endpoints": ["/login"]}



app.include_router(prefix="/api", router=login_user_router)
app.include_router(prefix="/api", router=friends_router)

app.include_router(prefix="/api", router=create_user_google_router)

app.include_router(prefix="/api", router=create_user_router)

@app.get("/api/trascendence")
def enter(my_user: Annotated[dict, Depends(decode_token)]):
	return {"message": f"Hola {my_user['username']}", "user_id": my_user['sub']}

app.include_router(prefix= "/api/profile",router=user_profile_inter)

app.include_router(prefix="/api", router=stats_user, dependencies=[Depends(decode_token)])

app.include_router(prefix="/api/gdpr", router=gdpr_router)

app.include_router(prefix="/api/analytics", router=analytics_router, dependencies=[Depends(decode_token)])

app.include_router(prefix="/api", router=llm_agent)

app.include_router(prefix="/api/gamification", router=experience)

app.include_router(prefix="/api/gamification", router=badges)

app.include_router(prefix="/api/gamification", router=profile_gamification)

app.include_router(prefix="/api/gamification", router=leaderboard)

app.include_router(prefix="/api/gamification", router=history_gamification)

if __name__ == "__main__":
	import uvicorn
	uvicorn.run(app, host="127.0.0.1", port=80)
