import express from "express";
import asyncRoute from "../lib/asyncRoute.js";
import { hashPassword } from "../security/password.js";

function isValidCredentials(name, password) {
    return typeof name === "string" && name.trim().length > 0 && name.trim().length <= 50
        && typeof password === "string" && password.length >= 1 && password.length <= 256;
}

function createRandomEmail(length = 10, domain = "provicional.com") {
    const randomLetters = "1234567890qwertyuiopasdfghjklzxcvbnm";
    let username = "";
    for (let i = 0; i < length; i++) {
        const randomIndex = Math.floor(Math.random() * randomLetters.length);
        username += randomLetters[randomIndex];
    }
    return `${username}@${domain}`;
}

export default function createRegisterRouter({ database }) {
    const router = express.Router();

    router.post("/", asyncRoute(async (request, response) => {
        const { name, password } = request.body || {};
        if (!isValidCredentials(name, password)) {
            return response.status(400).json({
                success: false,
                error: "Name must be 1-50 characters and password must be 1-256 characters.",
            });
        }

        const normalizedName = name.trim();
        const passwordHash = await hashPassword(password);
        const client = await database.connect();
        try {
            await client.query("BEGIN");
            await client.query(
                "SELECT pg_advisory_xact_lock(hashtext($1)::bigint)",
                [normalizedName],
            );
            const existingUser = await client.query(
                "SELECT 1 FROM users WHERE name = $1 LIMIT 1",
                [normalizedName],
            );
            if (existingUser.rowCount > 0) {
                await client.query("ROLLBACK");
                return response.status(409).json({
                    success: false,
                    error: "That user name is already registered.",
                });
            }
            const result = await client.query(
                "INSERT INTO users (name, password_hash, email) VALUES ($1, $2, $3) RETURNING id, name, email",
                [normalizedName, passwordHash, createRandomEmail()],
            );
            await client.query("COMMIT");
            return response.status(201).json({ success: true, user: result.rows[0] });
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    }));

    return router;
}
