import { randomBytes } from "node:crypto";
import express from "express";
import asyncRoute from "../lib/asyncRoute.js";
import { createSession } from "../lib/session.js";
import { verifyPassword } from "../security/password.js";

function isValidCredentials(name, password) {
    return typeof name === "string" && name.trim().length > 0 && name.trim().length <= 50
        && typeof password === "string" && password.length >= 1 && password.length <= 256;
}

export default function createLoginRouter({ database, sessions }) {
    const router = express.Router();

    router.post("/", asyncRoute(async (request, response) => {
        const { name, password } = request.body || {};
        if (!isValidCredentials(name, password)) {
            return response.status(400).json({ success: false, error: "Name and password are required." });
        }

        const result = await database.query(
            "SELECT id, name, password_hash FROM users WHERE name = $1",
            [name.trim()],
        );
        let user;
        for (const candidate of result.rows) {
            if (await verifyPassword(password, candidate.password_hash)) {
                user = candidate;
                break;
            }
        }
        if (!user) {
            return response.status(401).json({ success: false, error: "Invalid name or password." });
        }

        const token = randomBytes(32).toString("hex");
        const publicUser = { id: user.id, name: user.name };
        const session = createSession(sessions, token, publicUser);
        return response.json({ success: true, user: publicUser, token, expiresAt: session.expiresAt });
    }));

    return router;
}
