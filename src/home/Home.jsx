import Message from "../components/Message"
import { useEffect, useState } from "react"
// Comment from Nadine: useState lets React store the lessons it receives, useEffect lets React request the lessons when the page loads

// Comment from Nadine: lessons will hold the lessons received from the backend, error will hold a message if something goes wrong
function Home() {
    const [lessons, setLessons] = useState([])
    const [error, setError] = useState("")

    // Comment from Nadine: Fetch cybersecurity lessons from our backend API. If failed, it saves an error message
    useEffect(() => {
        fetch("http://localhost:5000/api/lessons")
        .then((response) => {
            if (!response.ok) {
            throw new Error("Failed to load lessons")
            }
            return response.json()
        })
        .then((data) => setLessons(data))
        .catch(() => setError("Could not load lessons. Please try again."))
    }, [])

    return (
        <div className="animate-slide">
            <div className="flex flex-col items-center justify-center min-h-screen">
                <header>
                    <h1 className="text-4xl font-bold">CyberQuest</h1>
                </header>
                <main className="flex flex-col items-center justify-center">
                    <section>
                        <Message />
                    </section>

                    {/* Comment (Nadine): This will display cybersecurity lessons from the backend */}
                    <section className="mt-8 w-full max-w-lg px-4">
                        <h2 className="text-2xl font-bold mb-4">
                            Cybersecurity Lessons
                        </h2>

                        {error && <p className="text-red-600">{error}</p>}

                        {lessons.map((lesson) => (
                        <div
                            key={lesson.id}
                            className="bg-indigo-50 rounded-xl p-4 mb-4"
                        >
                            <h3 className="text-xl font-semibold">
                                {lesson.title}
                            </h3>
                            <p className="text-sm text-indigo-600">
                                {lesson.difficulty}
                            </p>
                            <p className="mt-2">{lesson.description}</p>
                        </div>
                        ))}
                    </section>
                </main>
            </div>
        </div>
    )
}

export default Home