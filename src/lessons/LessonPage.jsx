import Header from "../components/Header"
import Menu from "../components/Menu"
import { Link, useParams } from "react-router-dom"
import { useState, useEffect } from "react"

function LessonPage() {
    // [Daniel] Variables for displaying the lesson
    const [lessons, setLessons] = useState([])
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)

    // Comment from Nadine: Fetch cybersecurity lessons from our backend API. If failed, it saves an error message
    useEffect(() => {
        fetch("http://localhost:5000/api/lessons")
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to load lesson")
                }
                return response.json()
            })
            .then((data) => setLessons(data))
            .catch(() => setError("Could not load lesson."))
            .finally(() => setLoading(false))
    }, [])
    
    // [Daniel] Set the lessonPage to the selected lesson based on the id parameter in the URL
    const { id } = useParams()
    const lessonPage = lessons.find((lesson) => lesson.title === id)

    // [Daniel] Load the lesson content
    const [content, setContent] = useState([])

    useEffect(() => {
        fetch("http://localhost:5000/api/lessons/content")
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to load lesson")
                }
                return response.json()
            })
            .then((data) => setContent(data))
            .catch(() => setError("Could not load lesson."))
            .finally(() => setLoading(false))
    }, [])

    // [Daniel] Select the right content to display
    const lessonContent = content.find((item) => item.title === lessonPage.title)

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Lessons" />

                    <main className="flex flex-col mt-30">
                        <Link to="/lessons">
                            <section className="flex flex-row items-center p-5">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 mr-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                                </svg>
                                Back to lessons
                            </section>
                        </Link>
                        
                        <section className="flex flex-col p-5">
                            {/* [Daniel] Show the lesson based on the lesson page parameter */}
                            {loading ? (
                                <p>Loading lesson...</p>
                            ) : error ? (
                                <p className="text-red-500">{error}</p>
                            ) : lessonPage ? (
                                <div>
                                    <h3 className="text-indigo-500 text-4xl font-bold mb-5">
                                        {lessonPage.title}
                                    </h3>
                                    <p className="text-lg">{lessonContent?.content}</p>
                                </div>
                            ) : (
                                <p>That lesson does not appear to exist.</p>
                            )}
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default LessonPage