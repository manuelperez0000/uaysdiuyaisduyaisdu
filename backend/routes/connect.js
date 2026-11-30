import express from "express";
import asyncRoute from "../lib/asyncRoute.js";

export default function createConnectRouter({ database, requireSession }) {
    const router = express.Router();

    router.post("/", requireSession, asyncRoute(async (request, response) => {
        const { id } = request.body || {};
        if (typeof id !== "string" || !id.trim()) {
            return response.status(400).json({ success: false, error: "A pool id is required." });
        }
        const result = await database.query(
            `INSERT INTO pool_members (pool_id, user_id)
             SELECT id, $2 FROM chat_pools WHERE id = $1
             ON CONFLICT (pool_id, user_id) DO NOTHING
             RETURNING pool_id`,
            [id.trim(), request.user.id],
        );
        if (result.rowCount === 0) {
            const poolExists = await database.query("SELECT 1 FROM chat_pools WHERE id = $1", [id.trim()]);
            if (poolExists.rowCount === 0) {
                return response.status(404).json({ success: false, error: "Pool not found." });
            }
        }
        return response.json({ success: true, poolId: id.trim() });
    }));

    return router;
}
