import mysql.connector
import os
import time

# Configuración de la base de datos MariaDB
DB_CONFIG = {
    "host": "10.5.0.6",
    "user": "app",
    "password": "app",
    "database": "app"
}

def get_connection():
	"""
	Crear la conexion esta en mySQL y no en SQLite por lo que cuidao
	"""
	try:
		conexion = mysql.connector.connect(**DB_CONFIG)
		return conexion
	except mysql.connector.Error as err:
		print(f"Failure conexion: {err.errno}")
		return None
