import { useState } from "react"

// [Daniel] Sets a random message to display when the page is loaded
function Message() {
    const messages = [
        "Learn to stay safe online",
        "Is this email legit?",
        "Reply quickly",
        "Do not redeem",
        "No, you did not win a prize",
        "Credible"
    ]

    const [display] = useState(() => messages[Math.floor(Math.random() * messages.length)])

    return (
        <p><i>{display}</i></p>
    )
}

export default Message