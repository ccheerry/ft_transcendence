from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..conexion.conexion import get_connection
from ..utils.jwt.jwt_utils import decode_token
from ..utils.response import Response, ResponseError
from ..utils.query import query_executor

friends_router = APIRouter()


# ─── Models ──────────────────────────────────────────────────────────────────

class AddFriendBody(BaseModel):
    username: str


# ─── GET /friends  ─ list my friends ─────────────────────────────────────────

@friends_router.get("/friends")
def get_friends(jwt_data: Annotated[dict, Depends(decode_token)]):
    me = int(jwt_data["sub"])
    conexion = get_connection()
    if not conexion:
        raise ResponseError(status=False, error=503, msg="DB connection error")
    try:
        cursor = conexion.cursor(dictionary=True)
        # Friendships: I added someone → they appear in MY friends list
        query = """
            SELECT
                u.id,
                u.username,
                u.picture,
                COALESCE(s.best_score, 0) AS best_score,
                CASE
                    WHEN g.last_played IS NOT NULL
                         AND g.last_played >= NOW() - INTERVAL 15 MINUTE
                    THEN 1 ELSE 0
                END AS online
            FROM friendships f
            JOIN users  u ON u.id = f.friend_id
            LEFT JOIN stats s ON s.user_id = u.id
            LEFT JOIN user_gamification g ON g.user_id = u.id
            WHERE f.user_id = %s
            ORDER BY u.username ASC
        """
        rows = query_executor(conexion, cursor, query, params=(me,), fetch_all=2)
        return {"friends": rows or []}
    finally:
        conexion.close()


# ─── POST /friends  ─ follow a user ──────────────────────────────────────────

@friends_router.post("/friends")
def add_friend(body: AddFriendBody, jwt_data: Annotated[dict, Depends(decode_token)]):
    me = int(jwt_data["sub"])
    conexion = get_connection()
    if not conexion:
        raise ResponseError(status=False, error=503, msg="DB connection error")
    try:
        cursor = conexion.cursor(dictionary=True)

        # Resolve target username → id
        row = query_executor(
            conexion, cursor,
            "SELECT id, username FROM users WHERE username = %s",
            params=(body.username,), fetch_all=1
        )
        if not row:
            raise ResponseError(status=False, error=404, msg="User not found")

        target_id = int(row["id"])

        if target_id == me:
            raise ResponseError(status=False, error=400, msg="Cannot add yourself")

        # Idempotent insert
        query_executor(
            conexion, cursor,
            "INSERT IGNORE INTO friendships (user_id, friend_id) VALUES (%s, %s)",
            params=(me, target_id), commit=True
        )

        # Return the new friend detail
        detail = query_executor(
            conexion, cursor,
            """SELECT u.id, u.username, u.picture,
                      COALESCE(s.best_score, 0) AS best_score,
                      CASE WHEN g.last_played >= NOW() - INTERVAL 15 MINUTE
                           THEN 1 ELSE 0 END AS online
               FROM users u
               LEFT JOIN stats s ON s.user_id = u.id
               LEFT JOIN user_gamification g ON g.user_id = u.id
               WHERE u.id = %s""",
            params=(target_id,), fetch_all=1
        )
        return {"success": True, "friend": detail}
    finally:
        conexion.close()


# ─── DELETE /friends/{username}  ─ unfollow ──────────────────────────────────

@friends_router.delete("/friends/{username}")
def remove_friend(username: str, jwt_data: Annotated[dict, Depends(decode_token)]):
    me = int(jwt_data["sub"])
    conexion = get_connection()
    if not conexion:
        raise ResponseError(status=False, error=503, msg="DB connection error")
    try:
        cursor = conexion.cursor(dictionary=True)
        row = query_executor(
            conexion, cursor,
            "SELECT id FROM users WHERE username = %s",
            params=(username,), fetch_all=1
        )
        if not row:
            raise ResponseError(status=False, error=404, msg="User not found")
        target_id = int(row["id"])
        query_executor(
            conexion, cursor,
            "DELETE FROM friendships WHERE user_id = %s AND friend_id = %s",
            params=(me, target_id), commit=True
        )
        return {"success": True}
    finally:
        conexion.close()


# ─── GET /users/search?q=xxx  ─ autocomplete ─────────────────────────────────

@friends_router.get("/users/search")
def search_users(q: str = "", jwt_data: Annotated[dict, Depends(decode_token)] = None):
    if not q or len(q.strip()) == 0:
        return {"users": []}
    me = None
    friend_ids = set()
    if jwt_data and "sub" in jwt_data:
        me = int(jwt_data["sub"])
    conexion = get_connection()
    if not conexion:
        raise ResponseError(status=False, error=503, msg="DB connection error")
    try:
        cursor = conexion.cursor(dictionary=True)
        pattern = q.strip() + "%"
        # Obtener IDs de amigos
        if me:
            friend_rows = query_executor(
                conexion, cursor,
                "SELECT friend_id FROM friendships WHERE user_id = %s",
                params=(me,), fetch_all=2
            )
            friend_ids = set(r["friend_id"] for r in friend_rows)
        # Buscar usuarios
        rows = query_executor(
            conexion, cursor,
            "SELECT id, username, picture FROM users WHERE username LIKE %s ORDER BY username ASC LIMIT 20",
            params=(pattern,), fetch_all=2
        )
        # Filtrar: no mostrarme ni amigos
        filtered = [u for u in rows if (not me or u["id"] != me) and (not me or u["id"] not in friend_ids)]
        return {"users": filtered[:10]}
    finally:
        conexion.close()
