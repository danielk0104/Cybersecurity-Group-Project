import Header from "../components/Header"
import Menu from "../components/Menu"
import LessonItem from "./LessonItem"
import { useState, useEffect } from "react"

function Lessons() {
    // [Daniel] Variables for displaying the lessons
    const [lessons, setLessons] = useState([])
    const [error, setError] = useState("")

    // [Daniel] Variable for searching lessons
    const [searchLessons, setSearchLessons] = useState("")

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
            .catch(() => setError("Could not load lessons."))
    }, [])

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Lessons" search={true} searchLessons={searchLessons} setSearchLessons={setSearchLessons} />

                    <main className="flex flex-col px-5 pb-5">
                        {/*Comment (Nadine): This will display cybersecurity lessons from the backend*/}
                        <section className="flex flex-col p-5 mb-20">
                            <h3 className="text-indigo-500 text-4xl font-bold mb-5">Cybersecurity Lessons</h3>
                            
                            {error && <p className="text-red-500">{error}</p>}

                            {lessons.map((lesson) => (
                                <LessonItem search={searchLessons} title={lesson.title} description={lesson.description} />
                            ))}
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default Lessons