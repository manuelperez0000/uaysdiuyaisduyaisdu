import { apiRequest } from "../utils.js"

export default async function pool(inputParts) {
    if (inputParts.length !== 1) {
        return { error: "Invalid pool command. Usage: /pool or /help for more information." }
    }
    return apiRequest("/pool", { method: "POST" })
}
