import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64);
    return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
    if (typeof storedHash !== "string") {
        return false;
    }
    const [salt, key] = storedHash.split(":");
    if (!salt || !key) {
        return false;
    }
    const derivedKey = await scrypt(password, salt, 64);
    const expectedKey = Buffer.from(key, "hex");
    return expectedKey.length === derivedKey.length && timingSafeEqual(expectedKey, derivedKey);
}
