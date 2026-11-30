import { randomUUID } from "node:crypto";
import express from "express";
import asyncRoute from "../lib/asyncRoute.js";

export default function createPostMessageRouter({ database, requireSession, sendToUser }) {
    const router = express.Router();

    router.post("/", requireSession, asyncRoute(async (request, response) => {
        const { msg, pool: poolId } = request.body || {};
        if (typeof msg !== "string" || !msg.trim() || msg.length > 4000) {
            return response.status(400).json({
                success: false,
                error: "Message must be between 1 and 4000 characters.",
            });
        }
        if (typeof poolId !== "string" || !poolId.trim()) {
            return response.status(400).json({ success: false, error: "A pool id is required." });
        }

        const result = await database.query(
            `INSERT INTO messages (id, pool_id, sender_id, content)
             SELECT $1, members.pool_id, $3, $4
             FROM pool_members AS members
             WHERE members.pool_id = $2 AND members.user_id = $3
             RETURNING id, pool_id, sender_id, content, created_at`,
            [randomUUID(), poolId.trim(), request.user.id, msg.trim()],
        );
        if (result.rowCount === 0) {
            return response.status(403).json({ success: false, error: "Join this pool before sending messages." });
        }

        const message = { ...result.rows[0], sender: request.user.name };
        const members = await database.query(
            "SELECT user_id FROM pool_members WHERE pool_id = $1",
            [poolId.trim()],
        );
        for (const member of members.rows) {
            sendToUser(member.user_id, { type: "message", message });
        }
        return response.status(201).json({ success: true, message });
    }));

    return router;
}
