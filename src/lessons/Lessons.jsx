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

    // Experience level of the logged-in user - Nadine
    const [userExperience, setUserExperience] = useState("Beginner")
    const [experienceLoading, setExperienceLoading] = useState(true)

    // Selected lesson difficulty - Nadine
    const [selectedDifficulty, setSelectedDifficulty] = useState(null)

    // Learning progress for unlocking difficulty levels - Nadine
    const [learningProgress, setLearningProgress] = useState(null)
    const [progressLoading, setProgressLoading] = useState(true)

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

    // Fetch the experience level of the logged-in user - Nadine
    useEffect(() => {
        fetch("http://localhost:5000/api/me", {
            credentials: "include"
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Could not retrieve user experience level.")
                }
                return response.json()
            })
            .then((data) => {
                const experience = data.user?.experience

                if (["Beginner", "Intermediate", "Advanced"].includes(experience)) {
                    setUserExperience(experience)
                } else {
                    setUserExperience("Beginner")
                }
            })
            .catch((error) => {
                console.error("Experience level error:", error)
                setError("Could not load your experience level. Please log in again.")
            })
            .finally(() => setExperienceLoading(false))
    }, [])

    //Load the user's lesson, challenge and scenario progress
    useEffect(() => {
        const loadProgress = async () => {
            try {
                const response = await fetch(
                    "http://localhost:5000/api/learning-progress",
                    { credentials: "include" }
                );

                if (!response.ok) {
                    throw new Error ("Could not receive learning progress.");
                }

                const data = await response.json();
                setLearningProgress(data);

            } catch (error) {
                console.error("Learning progress error:", error);
                setError("Could not load your learning progress. Please try again.");

            } finally {
                setProgressLoading(false);
            }
        };
        
        loadProgress();
    }, []);

    // Filter lessons according to the user's experience level - Nadine
    const allowedDifficulties = {
        Beginner: ["Beginner"],
        Intermediate: ["Beginner", "Intermediate"],
        Advanced: ["Beginner", "Intermediate", "Advanced"]
    }

    const availableDifficulties = allowedDifficulties[userExperience] || ["Beginner"]

    // Check if the user has completed all requirements for a difficulty level
    const isDifficultyComplete = (difficulty) => {
    if (!learningProgress) return false;

    const lessonsComplete =
        learningProgress.lessonProgress?.[difficulty]?.difficultyComplete;

    const challengesComplete =
        learningProgress.challengeProgress?.[difficulty]?.difficultyComplete;

    const scenarioComplete =
        learningProgress.completedScenarios?.includes(difficulty);

    return lessonsComplete && challengesComplete && scenarioComplete;
    }; 

    // Check if the previous difficulty has been completed
const canUnlockDifficulty = (difficulty) => {
    if (difficulty === "Beginner") return true;

    if (difficulty === "Intermediate") {
        return isDifficultyComplete("Beginner");
    }

    if (difficulty === "Advanced") {
        return (
            isDifficultyComplete("Beginner") &&
            isDifficultyComplete("Intermediate")
        );
    }

    return false;
    };

    // Only show lessons belonging to the selected difficulty - Nadine
    const filteredLessons = lessons.filter(
        (lesson) => lesson.difficulty === selectedDifficulty
    )

    // Difficulty information - Nadine
    const difficultyDescriptions = {
        Beginner: "Learn the basics of cybersecurity and online safety.",
        Intermediate: "Build your cybersecurity knowledge and skills.",
        Advanced: "Challenge yourself with more advanced cybersecurity topics."
    }

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header
                        title="Lessons"
                        search={selectedDifficulty !== null}
                        searchLessons={searchLessons}
                        setSearchLessons={setSearchLessons}
                    />

                    <main className={selectedDifficulty !== null ? "flex flex-col mt-40" : "flex flex-col mt-30"}>
                        {/*Comment (Nadine): This will display cybersecurity lessons from the backend*/}
                        <section className="flex flex-col p-5 mb-20">
                            <h3 className="text-indigo-500 text-4xl font-bold mb-5">
                                Cybersecurity Lessons
                            </h3>

                            {/* Display the user's experience level - Nadine */}
                            <p className="text-gray-600 mb-4">
                                Your experience level: <strong>{userExperience}</strong>
                            </p>

                            {error && <p className="text-red-500">{error}</p>}

                            {experienceLoading || progressLoading ? (
                                <p className="text-gray-500">Loading your lessons...</p>
                            ) : (
                                <>
                                    {/* Difficulty selection screen, edited some section of the Challenges jsx to make sure users with certain levels have access to specific lessons when signing up - Nadine */}
                                    {selectedDifficulty === null && (
                                        <>
                                            <h4 className="text-gray-800 text-xl font-semibold mb-4">
                                                Choose your learning level
                                            </h4>

                                            <p className="text-gray-600 mb-5">
                                                Select a difficulty level to view its lessons.
                                                You can access levels up to your experience level.
                                            </p>

                                            <div className="flex flex-col gap-4">
                                                {["Beginner", "Intermediate", "Advanced"].map((difficulty) => {
                                                    const meetsExperienceRequirement = availableDifficulties.includes(difficulty);
                                                    const hasUnlockedDifficulty = canUnlockDifficulty(difficulty);
                                                    
                                                    const hasAccess = meetsExperienceRequirement && hasUnlockedDifficulty;

                                                    return (
                                                        <button
                                                            key={difficulty}
                                                            type="button"
                                                            disabled={!hasAccess}
                                                            onClick={() => {
                                                                setSelectedDifficulty(difficulty)
                                                                setSearchLessons("")
                                                            }}
                                                            className={`w-full rounded-2xl border p-6 text-left transition ${
                                                                hasAccess
                                                                    ? "bg-white border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 cursor-pointer"
                                                                    : "bg-gray-200 border-gray-300 cursor-not-allowed opacity-60"
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-3">
                                                                <h4 className="text-indigo-600 text-2xl font-bold">
                                                                    {difficulty}
                                                                </h4>

                                                                <span className={`text-sm font-semibold ${
                                                                    hasAccess
                                                                        ? "text-green-600"
                                                                        : "text-red-500"
                                                                }`}>
                                                                    {hasAccess ? "Available" : "Locked 🔒"}
                                                                </span>
                                                            </div>

                                                            <p className="text-gray-600 mt-2">
                                                                {difficultyDescriptions[difficulty]}
                                                            </p>

                                                            {hasAccess && (
                                                                <p className="text-indigo-600 font-semibold mt-3">
                                                                    View {difficulty} lessons →
                                                                </p>
                                                            )}
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </>
                                    )}

                                    {/* Display only the selected difficulty's lessons - Nadine */}
                                    {selectedDifficulty !== null && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedDifficulty(null)
                                                    setSearchLessons("")
                                                }}
                                                className="flex flex-row items-center font-semibold mb-5 text-left"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 mr-3">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                                                </svg>
                                                Back to learning levels
                                            </button>

                                            <h4 className="text-indigo-600 text-2xl font-bold mb-3">
                                                {selectedDifficulty} Lessons
                                            </h4>

                                            <p className="text-gray-600 mb-5">
                                                These lessons are for the {selectedDifficulty} difficulty level.
                                            </p>

                                            {filteredLessons.length === 0 && !error && (
                                                <p className="text-gray-500">
                                                    No {selectedDifficulty.toLowerCase()} lessons are currently available.
                                                </p>
                                            )}

                                            {filteredLessons.map((lesson) => (
                                                <LessonItem
                                                    key={lesson.id}
                                                    search={searchLessons}
                                                    title={lesson.title}
                                                    description={lesson.description}
                                                />
                                            ))}
                                        </>
                                    )}
                                </>
                            )}
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default Lessons
