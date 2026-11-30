import { apiRequest } from "../utils.js"

export default async function connect(inputParts) {
    if (inputParts.length !== 2) {
        return {
            status: false,
            msg: "Invalid connect command. Usage: /connect <id> or /help for more information.",
        }
    }

    const [, id] = inputParts
    const data = await apiRequest("/connect", {
        method: "POST",
        body: JSON.stringify({ id }),
    })
    return { status: true, msg: `Successfully connected to ${id}.`, id: data.poolId }
}
