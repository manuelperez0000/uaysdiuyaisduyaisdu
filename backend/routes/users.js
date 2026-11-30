import express from "express";
import asyncRoute from "../lib/asyncRoute.js";

export default function createUsersRouter({ database }) {
    const router = express.Router();
    router.get("/", asyncRoute(async (_request, response) => {
        const result = await database.query("SELECT id, name FROM users ORDER BY name");
        return response.json({ success: true, users: result.rows });
    }));
    return router;
}
