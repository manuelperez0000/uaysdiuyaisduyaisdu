export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function createSession(sessions, token, user) {
    const session = {
        user,
        expiresAt: Date.now() + SESSION_TTL_MS,
    };
    sessions.set(token, session);
    return session;
}

export function getValidSession(sessions, token) {
    const session = sessions.get(token);
    if (!session) {
        return null;
    }
    if (session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return null;
    }
    return session;
}
