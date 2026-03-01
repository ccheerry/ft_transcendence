def query_executor(conexion, cursor, query: str, fetch_all: int = 0, params: tuple | None = None, commit: bool = False):
	cursor.execute(query, params)
	if commit:
		conexion.commit()
	if fetch_all == 2:
		return cursor.fetchall()
	elif fetch_all == 1:
		return cursor.fetchone()