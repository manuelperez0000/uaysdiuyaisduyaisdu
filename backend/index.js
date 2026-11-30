import "dotenv/config";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import database from "./database.js";
import { getValidSession } from "./lib/session.js";
import createRequireSession from "./middleware/requireSession.js";
import createConnectRouter from "./routes/connect.js";
import createHealthRouter from "./routes/health.js";
import createLoginRouter from "./routes/login.js";
import createMessagesRouter from "./routes/messages.js";
import createPoolRouter from "./routes/pool.js";
import createPostMessageRouter from "./routes/postMessage.js";
import createRegisterRouter from "./routes/register.js";
import createUsersRouter from "./routes/users.js";

const app = express();
const server = createServer(app);
const buildDirectory = fileURLToPath(new URL("./dist", import.meta.url));
const sockets = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const sessions = new Map();
const userSockets = new Map();
const requireSession = createRequireSession(sessions);
const port = Number.parseInt(process.env.PORT || "3000", 10);
const allowedOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

const sessionCleanup = setInterval(() => {
    for (const [token, session] of sessions) {
        if (session.expiresAt <= Date.now()) {
            sessions.delete(token);
        }
    }
}, 60 * 60 * 1000);
sessionCleanup.unref();

app.use((request, response, next) => {
    const origin = request.headers.origin;
    if (!origin || origin === allowedOrigin) {
        response.setHeader("Access-Control-Allow-Origin", origin || allowedOrigin);
        response.setHeader("Vary", "Origin");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (request.method === "OPTIONS") {
        return response.sendStatus(204);
    }
    next();
});
app.use(express.json({ limit: "32kb" }));

app.use("/api/v1/health", createHealthRouter());
app.use("/api/v1/register", createRegisterRouter({ database }));
app.use("/api/v1/login", createLoginRouter({ database, sessions }));
app.use("/api/v1/loggin", createLoginRouter({ database, sessions }));
app.use("/api/v1/users", createUsersRouter({ database }));
app.use("/api/v1/pool", createPoolRouter({ database, requireSession }));
app.use("/api/v1/connect", createConnectRouter({ database, requireSession }));
app.use("/api/v1/messages", createMessagesRouter({ database, requireSession }));
app.use("/api/v1/postMessage", createPostMessageRouter({
    database,
    requireSession,
    sendToUser,
}));
app.use("/api/v1", (_request, response) => {
    response.status(404).json({ success: false, error: "API route not found." });
});

app.use((error, _request, response, next) => {
    if (response.headersSent) {
        return next(error);
    }
    console.error("API request failed:", error);
    if (error.code === "23505") {
        return response.status(409).json({ success: false, error: "That user name is already registered." });
    }
    return response.status(500).json({ success: false, error: "Internal server error." });
});

app.use(express.static(buildDirectory));
app.get("/{*path}", (_request, response) => {
    response.sendFile(fileURLToPath(new URL("./dist/index.html", import.meta.url)));
});

function sendToUser(userId, payload) {
    const connections = userSockets.get(userId);
    if (!connections) {
        return;
    }
    const message = JSON.stringify(payload);
    for (const socket of connections) {
        if (socket.readyState === WebSocket.OPEN) {
            socket.send(message);
        }
    }
}

server.on("upgrade", (request, socket, head) => {
    if (request.url !== "/api/v1/ws") {
        socket.destroy();
        return;
    }
    sockets.handleUpgrade(request, socket, head, (webSocket) => {
        sockets.emit("connection", webSocket, request);
    });
});

sockets.on("connection", (socket) => {
    let userId;
    let expirationTimeout;
    socket.on("message", (rawMessage) => {
        let payload;
        try {
            payload = JSON.parse(rawMessage.toString());
        } catch {
            socket.close(1008, "Invalid message.");
            return;
        }
        if (!payload || typeof payload !== "object"
            || userId || payload.type !== "authenticate" || typeof payload.token !== "string") {
            socket.close(1008, "Authentication required.");
            return;
        }
        const session = getValidSession(sessions, payload.token);
        if (!session) {
            socket.close(1008, "Invalid session.");
            return;
        }
        const { user } = session;
        userId = user.id;
        expirationTimeout = setTimeout(
            () => socket.close(1008, "Session expired."),
            session.expiresAt - Date.now(),
        );
        const connections = userSockets.get(userId) || new Set();
        connections.add(socket);
        userSockets.set(userId, connections);
        socket.send(JSON.stringify({ type: "authenticated", user: { id: user.id, name: user.name } }));
    });
    socket.on("close", () => {
        clearTimeout(expirationTimeout);
        if (!userId) {
            return;
        }
        const connections = userSockets.get(userId);
        connections?.delete(socket);
        if (connections?.size === 0) {
            userSockets.delete(userId);
        }
    });
});

async function start() {
    await database.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      email TEXT,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
    CREATE TABLE IF NOT EXISTS chat_pools (
      id TEXT PRIMARY KEY,
      owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS pool_members (
      pool_id TEXT NOT NULL REFERENCES chat_pools(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (pool_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      pool_id TEXT NOT NULL REFERENCES chat_pools(id) ON DELETE CASCADE,
      sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS messages_pool_created_idx ON messages (pool_id, created_at);
  `);
    server.listen(port, () => {
        console.log(`Chat API and WebSocket server listening on port ${port}`);
    });
}

start().catch((error) => {
    console.error("Could not start chat server:", error);
    process.exitCode = 1;
});
