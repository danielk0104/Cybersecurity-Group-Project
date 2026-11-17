import { useState } from "react"

// [Daniel] Sets a random message to display when the page is loaded
function Message() {
    const messages = [
        "Your journey continues...",
        "Keep going!",
        "You're making progress...",
        "Welcome back",
        "Nice to see you again"
    ]

    const display = useState(() => messages[Math.floor(Math.random() * messages.length)])

    return (
        <p className="text-gray-500">{display}</p>
    )
}

export default Message