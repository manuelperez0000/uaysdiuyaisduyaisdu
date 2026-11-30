import { randomUUID } from "node:crypto";
import express from "express";
import asyncRoute from "../lib/asyncRoute.js";

export default function createPoolRouter({ database, requireSession }) {
    const router = express.Router();

    router.post("/", requireSession, asyncRoute(async (request, response) => {
        const client = await database.connect();
        const poolId = randomUUID();
        try {
            await client.query("BEGIN");
            await client.query(
                "INSERT INTO chat_pools (id, owner_id) VALUES ($1, $2)",
                [poolId, request.user.id],
            );
            await client.query(
                "INSERT INTO pool_members (pool_id, user_id) VALUES ($1, $2)",
                [poolId, request.user.id],
            );
            await client.query("COMMIT");
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
        return response.status(201).json({ success: true, poolId });
    }));

    return router;
}
