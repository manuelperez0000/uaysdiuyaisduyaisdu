import { apiRequest } from "../utils.js"

export default async function loggin(inputParts) {
    if (inputParts.length !== 3) {
        return {
            status: false,
            msg: "Invalid login command. Usage: /login <name> <password> or /help for more information.",
        }
    }

    const [, name, password] = inputParts
    const data = await apiRequest("/login", {
        method: "POST",
        body: JSON.stringify({ name, password }),
    })
    localStorage.setItem("chatToken", data.token)
    localStorage.setItem("chatUser", data.user.name)
    return { status: true, user: data.user.name, msg: `Logged in successfully: ${data.user.name}` }
}
