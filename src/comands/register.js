import { apiRequest } from "../utils.js"

export default async function register(inputParts) {
    if (inputParts.length !== 3) {
        return "Invalid register command. Usage: /register <name> <password> or /help for more information."
    }

    const [, name, password] = inputParts
    await apiRequest("/register", {
        method: "POST",
        body: JSON.stringify({ name, password }),
    })
    return `Registered successfully: ${name}`
}
