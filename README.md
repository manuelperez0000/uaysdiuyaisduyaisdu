# Messenger

Aplicación de chat con frontend React/Vite, API Express, PostgreSQL y eventos en tiempo real mediante WebSocket.

## Requisitos

- Node.js 20 o superior
- PostgreSQL y una base de datos creada

Configura `DATABASE_URL` en `backend/.env`, por ejemplo:

```env
DATABASE_URL=postgresql://usuario:contraseña@localhost:5432/messenger
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
```

Al iniciar, el backend crea las tablas `users`, `chat_pools`, `pool_members` y `messages` si aún no existen. Las contraseñas se guardan usando scrypt. Las sesiones duran 24 horas, se mantienen en memoria y se invalidan al reiniciar el backend.

## Iniciar

Para producción, desde la raíz genera el frontend:

```powershell
npm run build
```

La build se guarda en `backend/dist` y el backend la sirve en la página raíz. Inicia el backend:

```powershell
cd backend
npm start
```

En desarrollo, inicia el backend con `npm run dev` dentro de `backend` y Vite con `npm run dev` desde la raíz.

## API

- `POST /api/v1/register` — `{ "name": "...", "password": "..." }`
- `POST /api/v1/login` — inicia sesión y devuelve el token Bearer
- `GET /api/v1/users` — lista usuarios sin exponer hashes
- `POST /api/v1/pool` — crea una sala para el usuario autenticado
- `POST /api/v1/connect` — `{ "id": "..." }`; une al usuario autenticado a la sala
- `GET /api/v1/messages?poolId=...` — últimos 100 mensajes de una sala a la que pertenece el usuario
- `POST /api/v1/postMessage` — `{ "msg": "...", "pool": "..." }`; guarda y distribuye el mensaje a miembros conectados
- `GET /api/v1/health` — comprobación de disponibilidad

Las rutas de sala requieren `Authorization: Bearer <token>`. El WebSocket en `/api/v1/ws` usa la misma sesión; el cliente envía `{"type":"authenticate","token":"..."}`. Los mensajes recibidos tienen tipo `message`.
