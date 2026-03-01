# Database Scripts

## seed_test_users.py

Script para crear usuarios de prueba en la base de datos. Útil para desarrollo y testing.

### Uso

Desde dentro del contenedor Docker:
```bash
docker exec 42_app python /app/seed_test_users.py
```

O copiarlo primero al contenedor:
```bash
docker cp srcs/requirements/database/seed_test_users.py 42_app:/app/
docker exec 42_app python /app/seed_test_users.py
```

### Usuarios Creados

| Usuario  | Contraseña   | Email                       |
|----------|--------------|----------------------------|
| admin    | admin123     | admin@transcendence.com    |
| player1  | password123  | player1@transcendence.com  |
| testuser | test1234     | test@transcendence.com     |
| jugador  | jugador123   | jugador@transcendence.com  |

### Características

- Detecta usuarios existentes y los omite
- Hash de contraseñas con bcrypt
- Muestra resumen de operaciones realizadas
