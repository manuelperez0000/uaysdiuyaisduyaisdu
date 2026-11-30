export default function View({ text, send, currentUser }) {
    return (
        <div>
            <div>
                {text.map((item, index) => (
                    item?.type === "message" ? (
                        <div
                            className={`chat-message ${item.sender === currentUser ? "chat-message--own" : "chat-message--other"}`}
                            key={item.id}
                        >
                            <strong>{item.sender}: </strong>
                            <span>{item.content}</span>
                        </div>
                    ) : (
                        <div key={index}>{item}</div>
                    )
                ))}
            </div>
            <form onSubmit={(e) => send(e)}>
                <input type="text" placeholder="type here..." />
            </form>
        </div>
    )
}