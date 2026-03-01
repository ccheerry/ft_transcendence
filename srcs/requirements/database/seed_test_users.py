#!/usr/bin/env python3
"""
Script para crear usuarios de prueba en la base de datos
Ejecutar: python seed_test_users.py
"""

import bcrypt
import sys
import os

# Agregar el path del src para importar los módulos de la app
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../app/src'))

try:
    from api.conexion.conexion import get_connection
    from api.utils.query import query_executor
except ImportError as e:
    print(f"Error al importar módulos: {e}")
    print("Asegúrate de ejecutar este script desde el contenedor Docker o tener las dependencias instaladas")
    sys.exit(1)

# Usuarios de prueba con sus contraseñas
TEST_USERS = [
    {
        'email': 'admin@transcendence.com',
        'username': 'admin',
        'password': 'admin123',
        'picture': 'default_photo'
    },
    {
        'email': 'player1@transcendence.com',
        'username': 'player1',
        'password': 'password123',
        'picture': 'default_photo'
    },
    {
        'email': 'test@transcendence.com',
        'username': 'testuser',
        'password': 'test1234',
        'picture': 'default_photo'
    },
    {
        'email': 'jugador@transcendence.com',
        'username': 'jugador',
        'password': 'jugador123',
        'picture': 'default_photo'
    }
]

def hash_password(password: str) -> str:
    """Hash a password using bcrypt"""
    password_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_bytes, salt).decode('utf-8')

def create_test_users():
    """Create test users in the database"""
    print("Conectando a la base de datos...")
    conexion = get_connection()
    
    if not conexion:
        print("Error: No se pudo conectar a la base de datos")
        return False
    
    try:
        cursor = conexion.cursor(dictionary=True)
        users_created = 0
        users_skipped = 0
        
        for user_data in TEST_USERS:
            # Check if user already exists
            check_query = "SELECT username FROM users WHERE email=%s OR username=%s"
            existing = query_executor(
                conexion, 
                cursor, 
                check_query, 
                fetch_all=1, 
                params=(user_data['email'], user_data['username'])
            )
            
            if existing:
                print(f"⚠️  Usuario '{user_data['username']}' ya existe, saltando...")
                users_skipped += 1
                continue
            
            # Hash the password
            hashed_password = hash_password(user_data['password'])
            
            # Insert user
            insert_query = "INSERT INTO users (email, username, password, sub, picture) VALUES (%s, %s, %s, %s, %s)"
            query_executor(
                conexion,
                cursor,
                insert_query,
                params=(
                    user_data['email'],
                    user_data['username'],
                    hashed_password,
                    None,
                    user_data['picture']
                ),
                commit=True
            )
            
            print(f"✅ Usuario creado: {user_data['username']} (password: {user_data['password']})")
            users_created += 1
        
        print(f"\n{'='*60}")
        print(f"Resumen:")
        print(f"  - Usuarios creados: {users_created}")
        print(f"  - Usuarios existentes (saltados): {users_skipped}")
        print(f"{'='*60}\n")
        
        if users_created > 0:
            print("Credenciales de usuarios de prueba:")
            print("-" * 60)
            for user in TEST_USERS:
                print(f"  Usuario: {user['username']:15} | Password: {user['password']}")
            print("-" * 60)
        
        conexion.close()
        return True
        
    except Exception as e:
        print(f"❌ Error al crear usuarios: {e}")
        conexion.close()
        return False

if __name__ == "__main__":
    print("="*60)
    print("Script de creación de usuarios de prueba")
    print("="*60)
    print()
    
    success = create_test_users()
    
    if success:
        print("\n✅ Script completado exitosamente")
    else:
        print("\n❌ Error al ejecutar el script")
        sys.exit(1)
