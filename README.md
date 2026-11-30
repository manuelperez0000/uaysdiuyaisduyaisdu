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

En una terminal:

```powershell
cd backend
npm install
npm run dev
```

En otra terminal, desde la raíz:

```powershell
npm install
npm run dev
```

## API

- `POST /register` — `{ "name": "...", "password": "..." }`
- `POST /login` — inicia sesión y devuelve el token Bearer
- `GET /users` — lista usuarios sin exponer hashes
- `POST /pool` — crea una sala para el usuario autenticado
- `POST /connect` — `{ "id": "..." }`; une al usuario autenticado a la sala
- `GET /messages?poolId=...` — últimos 100 mensajes de una sala a la que pertenece el usuario
- `POST /postMessage` — `{ "msg": "...", "pool": "..." }`; guarda y distribuye el mensaje a miembros conectados
- `GET /health` — comprobación de disponibilidad

Las rutas de sala requieren `Authorization: Bearer <token>`. El WebSocket usa la misma sesión: al abrir `ws://localhost:3000/`, el cliente envía `{"type":"authenticate","token":"..."}`. Los mensajes recibidos tienen tipo `message`.
