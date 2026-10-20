
import Message from "../components/Message"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
// Comment from Nadine: useState lets React store the lessons it receives, useEffect lets React request the lessons when the page loads

// Comment from Nadine: lessons will hold the lessons received from the backend, error will hold a message if something goes wrong
function Home() {
    const [lessons, setLessons] = useState([])
    const [error, setError] = useState("")
    const [experience, setExperience] = useState("")
    const navigate = useNavigate()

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

    // Keep the lessons and error available for the next stage of the app.
    // The current screen asks the user to select their experience level.
    return (
        <div className="animate-slide">
            <div className="flex flex-col items-center justify-center min-h-screen px-4">
                <header>
                    <h1 className="text-4xl font-bold">CyberQuest</h1>
                </header>

                <main className="flex flex-col items-center justify-center w-full max-w-md">
                    <section className="mt-6">
                        <h2 className="text-2xl font-bold text-center">
                            Your experience level
                        </h2>
                        <p className="text-gray-600 text-center mt-2 mb-6">
                            Choose the level that best describes your cybersecurity knowledge.
                        </p>
                    </section>

                    <section className="w-full space-y-4">
                        {["Beginner", "Intermediate", "Advanced"].map((level) => (
                            <button
                                key={level}
                                type="button"
                                onClick={() => setExperience(level)}
                                className={`w-full py-4 rounded-xl border-2 font-semibold ${
                                    experience === level
                                        ? "bg-indigo-600 text-white border-indigo-600"
                                        : "bg-white text-gray-800 border-gray-300 hover:border-indigo-500"
                                }`}
                            >
                                {level}
                            </button>
                        ))}
                    </section>

                    <section className="w-full mt-6">
                        <button
                            type="button"
                            onClick={() => {
                                if (!experience) {
                                    alert("Please select your experience level.")
                                    return
                                }

                                navigate("/experience", {
                                    state: { experience }
                                })
                            }}
                            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700"
                        >
                            Continue
                        </button>
                    </section>
                </main>
            </div>
        </div>
    )
}

export default Home
