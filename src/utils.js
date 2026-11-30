export const scrollDown = () => {
    setTimeout(() => {
      window.scrollTo(0, document.body.scrollHeight)
    }, 100);
  }

export const serverUrl = import.meta.env.DEV ? "http://localhost:3000" : window.location.origin

export async function apiRequest(path, options = {}) {
    const token = localStorage.getItem("chatToken")
    const response = await fetch(`${serverUrl}/api/v1${path}`, {
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    })
    const data = await response.json()
    if (!response.ok || data.success === false) {
        throw new Error(data.error || `Request failed (${response.status}).`)
    }
    return data
}

export const comands = [{cmd:"/clear",des:"Clear the chat"}, {cmd:"/help",des:"Show available commands"}, {cmd:"/register",des:"<user> <password>"}, {cmd:"/login",des:"<user> <password>"}, {cmd:"/pool",des:"create a chat pool"},{cmd:"/users",des:"list of users"},{cmd:"/connect",des:"<id> join a pool"}]