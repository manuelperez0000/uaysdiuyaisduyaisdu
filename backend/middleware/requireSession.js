import { getValidSession } from "../lib/session.js";

export default function createRequireSession(sessions) {
    return (request, response, next) => {
        const authorization = request.get("authorization") || "";
        const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
        const session = getValidSession(sessions, token);
        if (!session) {
            return response.status(401).json({ success: false, error: "Authentication required." });
        }
        request.user = session.user;
        next();
    };
}
