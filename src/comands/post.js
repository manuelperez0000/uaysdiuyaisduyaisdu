import { apiRequest } from "../utils.js"

export default async function postMessage({ msg, pool }) {
    return apiRequest("/postMessage", {
        method: "POST",
        body: JSON.stringify({ msg, pool }),
    })
}
