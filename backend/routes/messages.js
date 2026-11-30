import express from "express";
import asyncRoute from "../lib/asyncRoute.js";

export default function createMessagesRouter({ database, requireSession }) {
    const router = express.Router();

    router.get("/", requireSession, asyncRoute(async (request, response) => {
        const poolId = request.query.poolId;
        if (typeof poolId !== "string" || !poolId.trim()) {
            return response.status(400).json({ success: false, error: "A pool id is required." });
        }
        const result = await database.query(
            `SELECT recent.id, recent.pool_id, recent.sender_id, recent.content, recent.created_at, users.name AS sender
             FROM (
               SELECT messages.id, messages.pool_id, messages.sender_id, messages.content, messages.created_at
               FROM messages
               INNER JOIN pool_members ON pool_members.pool_id = messages.pool_id
               WHERE messages.pool_id = $1 AND pool_members.user_id = $2
               ORDER BY messages.created_at DESC
               LIMIT 100
             ) AS recent
             INNER JOIN users ON users.id = recent.sender_id
             ORDER BY recent.created_at ASC`,
            [poolId.trim(), request.user.id],
        );
        return response.json({ success: true, messages: result.rows });
    }));

    return router;
}
