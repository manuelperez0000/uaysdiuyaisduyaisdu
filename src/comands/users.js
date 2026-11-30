import { apiRequest } from "../utils.js"

export default async function users(inputParts) {
    if (inputParts.length !== 1) {
        return "Invalid users command. Usage: /users or /help for more information."
    }
    const data = await apiRequest("/users")
    return data.users.map((user) => `${user.name} (${user.id})`)
}
