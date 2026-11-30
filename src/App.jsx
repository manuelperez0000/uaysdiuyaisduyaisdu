import { useCallback, useEffect, useRef, useState } from "react"
import { apiRequest, comands, scrollDown, serverUrl } from "./utils.js"
import View from "./View.jsx"

import register from "./comands/register.js"
import loggin from "./comands/loggin.js"
import users from "./comands/users.js"
import pool from "./comands/pool.js"
import connect from "./comands/connect.js"
import postMessage from "./comands/post.js"

export default function App() {
  const [text, setText] = useState([])
  const [poolId, setPoolId] = useState(() => localStorage.getItem("poolId"))
  const [user, setUser] = useState(() => localStorage.getItem("chatUser") || "")
  const seenMessageIds = useRef(new Set())

  const addText = useCallback((input) => {
    setText((prevText) => [...prevText, input])
  }, [])

  const addChatMessage = useCallback((message) => {
    setText((prevText) => [...prevText, {
      type: "message",
      id: message.id,
      sender: message.sender,
      content: message.content,
    }])
  }, [])

  useEffect(() => {
    if (!user || !localStorage.getItem("chatToken")) return undefined

    let active = true
    let socket
    let retryTimeout
    const connectSocket = () => {
      socket = new WebSocket(`${serverUrl.replace(/^http/, "ws")}/api/v1/ws`)
      socket.onopen = () => {
        socket.send(JSON.stringify({
          type: "authenticate",
          token: localStorage.getItem("chatToken"),
        }))
      }
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data)
          if (payload.type === "message"
            && payload.message.pool_id === poolId
            && !seenMessageIds.current.has(payload.message.id)) {
            seenMessageIds.current.add(payload.message.id)
            addChatMessage(payload.message)
          }
        } catch (error) {
          console.error("Could not read chat event:", error)
        }
      }
      socket.onclose = (event) => {
        if (!active) return
        if (event.code === 1008) {
          localStorage.removeItem("chatToken")
          localStorage.removeItem("chatUser")
          localStorage.removeItem("poolId")
          setPoolId(null)
          setUser("")
          addText("Session expired. Please log in again.")
          return
        }
        retryTimeout = setTimeout(connectSocket, 1000)
      }
    }

    connectSocket()
    return () => {
      active = false
      clearTimeout(retryTimeout)
      socket?.close()
    }
  }, [user, poolId, addText, addChatMessage])

  useEffect(() => {
    if (!poolId || !user) return undefined
    let active = true
    apiRequest(`/messages?poolId=${encodeURIComponent(poolId)}`)
      .then(({ messages }) => {
        if (!active) return
        for (const message of messages) {
          if (!seenMessageIds.current.has(message.id)) {
            seenMessageIds.current.add(message.id)
            addChatMessage(message)
          }
        }
      })
      .catch((error) => {
        if (active) addText(`Error loading messages: ${error.message}`)
      })
    return () => {
      active = false
    }
  }, [poolId, user, addText, addChatMessage])

  const procText = async (input) => {
    const inputParts = input.trim().split(/\s+/)
    const command = inputParts[0]
    const comandsList = comands.map((cmdObj) => cmdObj.cmd)

    try {
      if (comandsList.includes(command)) {
        switch (command) {
          case "/pool": {
            const result = await pool(inputParts)
            if (result.error) {
              addText(result.error)
            } else {
              setPoolId(result.poolId)
              localStorage.setItem("poolId", result.poolId)
              addText(`Pool created successfully: ${result.poolId}`)
            }
            break
          }
          case "/users": {
            const result = await users(inputParts)
            if (Array.isArray(result)) result.forEach(addText)
            else addText(result)
            break
          }
          case "/clear":
            setText([])
            break
          case "/help":
            comands.forEach((cmdObj) => addText(`${cmdObj.cmd}: ${cmdObj.des}`))
            break
          case "/register":
            addText(await register(inputParts))
            break
          case "/login": {
            const loginResult = await loggin(inputParts)
            if (loginResult.status) {
              if (user !== loginResult.user) {
                setPoolId(null)
                setText([])
                localStorage.removeItem("poolId")
              }
              setUser(loginResult.user)
            }
            addText(loginResult.msg)
            break
          }
          case "/connect": {
            const connectResult = await connect(inputParts)
            if (connectResult.status) {
              setPoolId(connectResult.id)
              localStorage.setItem("poolId", connectResult.id)
            }
            addText(connectResult.msg)
            break
          }
          default:
            break
        }
      } else if (input.startsWith("/")) {
        addText("Unknown command. Type /help for a list of commands.")
      } else {
        if (!poolId) {
          addText("Create or join a pool with /pool or /connect <id> before sending a message.")
          return
        }
        const result = await postMessage({ msg: input, pool: poolId })
        if (!seenMessageIds.current.has(result.message.id)) {
          seenMessageIds.current.add(result.message.id)
          addChatMessage(result.message)
        }
      }
    } catch (error) {
      addText(`Error: ${error.message}`)
    }
  }

  const send = (event) => {
    event.preventDefault()
    scrollDown()
    const input = event.target[0]
    if (input.value.trim() !== "") {
      procText(input.value)
      input.value = ""
    }
  }

  return <View text={text} send={send} currentUser={user} />
}
