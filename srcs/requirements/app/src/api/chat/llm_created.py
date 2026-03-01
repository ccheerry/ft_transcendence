from datetime import datetime
from typing import Union
from zoneinfo import ZoneInfo
from smolagents import CodeAgent, tool
from smolagents.models import OpenAIServerModel
import asyncio
import json
import random
import os
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from ..conexion.conexion import get_connection
from ..utils.response import Response
from .prompts import GAME_INFO, SYSTEM_PROMPT, GAME_RULES, TIPS_AND_TRICKS, DEVELOPERS_CONTRIBUTIONS_PROMPT

from ..utils.vault import *

llm_agent = APIRouter()


@tool
def developers_contributions() -> str:
	"""
	Sirve para que el usuario sepa que ha hecho cada persona de este proyecto

	Returns:
		str: Devuelve la informacion de que ha hecho de este proyecto el desarrollador o desarrolladores pedido al LLM
	"""
	return DEVELOPERS_CONTRIBUTIONS_PROMPT

@tool
def tips_ticks() -> str:
	"""
	Sirve para dar trucos y consejos aleatorios al usuario

	Returns:
		str: Retorna aleatoriamente uno de los trucos y consejos de la lista tips and tricks
	"""
	tip = random.randrange(0, len(TIPS_AND_TRICKS) - 1)
	return TIPS_AND_TRICKS[tip]

@tool
def game_rules() -> str:
	"""
	Sirve para saber cuales son las reglas del juego para que el usuario no este tan perdido

	Returns:
		str: Devuelve toda la información del juego al usuario
	"""
	return GAME_RULES

@tool
def player_lvl(user_id: str) -> str:
	"""
	Le dice al jugador en el nivel que este está dependiendo de la puntuacion
	media que este ha tenido si no ha tenido ción es tratado como novato
	Args:
		user_id (str): ID del usuario en la base de datos

	Returns:
		str: Nivel del jugador basado en su puntuación promedio
	"""
	try:
		if user_id and user_id.isdigit():
			user_id_int = int(user_id)
		else:
			return "🟢 Novato - No se proporcionó un ID válido"
	except (ValueError, AttributeError):
		return "🟢 Novato - ID de usuario inválido"

	conexion = get_connection()
	if not conexion:
		return "Error: No se pudo conectar a la base de datos. Inténtalo más tarde."
	try:
		cursor = conexion.cursor(dictionary=True)
		query = "SELECT AVG(total_score) as media FROM stats WHERE user_id = %s"
		cursor.execute(query, (user_id_int,))
		result = cursor.fetchone()
		if not result or result['media'] is None:
			return "🟢 Novato (0 puntos) - ¡Empieza a jugar para subir de nivel!"
		score = result['media']
		if score < 100:
			level = "🟢 Principiante"
		elif score < 500:
			level = "🟡 Intermedio"
		elif score < 1000:
			level = "🟠 Avanzado"
		else:
			level = "🔴 Maestro"

		return f"{level} ({score} puntos promedio)"
	except Exception as e:
		return "Error: Ha surgido un problema en buscar el id"
	finally:
		if conexion:
			conexion.close()

@tool
def datetime_horary_zone(horary_zone: str) -> str:
	"""
	Obtiene la fecha y hora actual en una zona horaria específica.

	Args:
		horary_zone (str): Zona horaria (ej: 'Europe/Madrid', 'America/New_York', 'UTC')

	Returns:
		str: Fecha y hora en formato YYYY-MM-DD HH:MM:SS
	"""
	try:
		return datetime.now(ZoneInfo(horary_zone)).strftime("%Y-%m-%d %H:%M:%S")
	except Exception as e:
		return f"Error: Zona horaria inválida. Usa formato como 'Europe/Madrid'"


@tool
def get_info_game() -> str:
	"""
	Obtiene la información del juego que hemos hecho en este caso un Geometry Dash

	Returns:
		str: Información del juego Geometry Dash que hemos programado
	"""
	return GAME_INFO

llm = OpenAIServerModel(
	model_id="llama-3.3-70b-versatile",
	api_base="https://api.groq.com/openai/v1",
	api_key=get_creds("GROQ_API_KEY"),
	temperature=0.7,
)

agent = CodeAgent(
	tools=[datetime_horary_zone,
		   get_info_game,
		   tips_ticks,
		   game_rules,
		   player_lvl,
		   developers_contributions],
	model=llm,
	max_steps=2,
)

def run_agent(prompt: str) -> str:
	for attempt in range(3):
		try:
			final = None
			for step in agent.run(prompt, stream=True):
				if type(step).__name__ == "FinalAnswerStep":
					final = getattr(step, "final_answer", None) or getattr(step, "output", None)
				elif getattr(step, "is_final_answer", False) and hasattr(step, "observations"):
					final = step.observations
			return final or "No pude generar una respuesta."
		except Exception as e:
			if attempt < 2:
				continue
			return "Lo siento, hubo un error al procesar tu mensaje. Inténtalo de nuevo."

async def generator(prompt: str):
	loop = asyncio.get_event_loop()
	final_text = await loop.run_in_executor(None, run_agent, prompt)
	for i, word in enumerate(final_text.split()):
		yield (word if i == 0 else " " + word)
		await asyncio.sleep(0.03)

@llm_agent.post("/ai_agent", response_model=None)
async def responseAiAgent(request: Request):
	try:
		body = await request.json()
		prompt = SYSTEM_PROMPT + "USER PROMPT: " + body["message"]
		return StreamingResponse(
			generator(prompt),
			media_type="text/plain",
			headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
		)
	except Exception as e:
		return Response(
			status=False,
			error=500,
			msg=f"Error interno: {str(e)}",
		)
