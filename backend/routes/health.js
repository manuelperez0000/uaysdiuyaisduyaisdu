import express from "express";

export default function createHealthRouter() {
    const router = express.Router();
    router.get("/", (_request, response) => {
        response.json({ success: true });
    });
    return router;
}
