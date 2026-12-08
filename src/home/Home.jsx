
import { useEffect, useState } from "react"
import Header from "../components/Header"
import Menu from "../components/Menu"
import Message from "../components/Message"
import { Link } from "react-router-dom"

// [Daniel] Stats for display on home page; icons from https://heroicons.com/
// Static items for now. Will probably be changed later
const stats = [
    [5, "Day Streak", <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.176 7.547 7.547 0 0 1-1.705-1.715.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248ZM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.546 3.75 3.75 0 0 1 3.255 3.718Z" clipRule="evenodd" />],
    [3, "Badges Earned", <path fillRule="evenodd" d="M9 4.5a.75.75 0 0 1 .721.544l.813 2.846a3.75 3.75 0 0 0 2.576 2.576l2.846.813a.75.75 0 0 1 0 1.442l-2.846.813a3.75 3.75 0 0 0-2.576 2.576l-.813 2.846a.75.75 0 0 1-1.442 0l-.813-2.846a3.75 3.75 0 0 0-2.576-2.576l-2.846-.813a.75.75 0 0 1 0-1.442l2.846-.813A3.75 3.75 0 0 0 7.466 7.89l.813-2.846A.75.75 0 0 1 9 4.5ZM18 1.5a.75.75 0 0 1 .728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 0 1 0 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 0 1-1.456 0l-.258-1.036a2.625 2.625 0 0 0-1.91-1.91l-1.036-.258a.75.75 0 0 1 0-1.456l1.036-.258a2.625 2.625 0 0 0 1.91-1.91l.258-1.036A.75.75 0 0 1 18 1.5ZM16.5 15a.75.75 0 0 1 .712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 0 1 0 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 0 1-1.422 0l-.395-1.183a1.5 1.5 0 0 0-.948-.948l-1.183-.395a.75.75 0 0 1 0-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0 1 16.5 15Z" clipRule="evenodd" />],
    [3, "Lessons finished", <path d="M11.25 4.533A9.707 9.707 0 0 0 6 3a9.735 9.735 0 0 0-3.25.555.75.75 0 0 0-.5.707v14.25a.75.75 0 0 0 1 .707A8.237 8.237 0 0 1 6 18.75c1.995 0 3.823.707 5.25 1.886V4.533ZM12.75 20.636A8.214 8.214 0 0 1 18 18.75c.966 0 1.89.166 2.75.47a.75.75 0 0 0 1-.708V4.262a.75.75 0 0 0-.5-.707A9.735 9.735 0 0 0 18 3a9.707 9.707 0 0 0-5.25 1.533v16.103Z" />],
    ["Rank 30", "Of 300", <path fillRule="evenodd" d="M5.166 2.621v.858c-1.035.148-2.059.33-3.071.543a.75.75 0 0 0-.584.859 6.753 6.753 0 0 0 6.138 5.6 6.73 6.73 0 0 0 2.743 1.346A6.707 6.707 0 0 1 9.279 15H8.54c-1.036 0-1.875.84-1.875 1.875V19.5h-.75a2.25 2.25 0 0 0-2.25 2.25c0 .414.336.75.75.75h15a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-2.25-2.25h-.75v-2.625c0-1.036-.84-1.875-1.875-1.875h-.739a6.706 6.706 0 0 1-1.112-3.173 6.73 6.73 0 0 0 2.743-1.347 6.753 6.753 0 0 0 6.139-5.6.75.75 0 0 0-.585-.858 47.077 47.077 0 0 0-3.07-.543V2.62a.75.75 0 0 0-.658-.744 49.22 49.22 0 0 0-6.093-.377c-2.063 0-4.096.128-6.093.377a.75.75 0 0 0-.657.744Zm0 2.629c0 1.196.312 2.32.857 3.294A5.266 5.266 0 0 1 3.16 5.337a45.6 45.6 0 0 1 2.006-.343v.256Zm13.5 0v-.256c.674.1 1.343.214 2.006.343a5.265 5.265 0 0 1-2.863 3.207 6.72 6.72 0 0 0 .857-3.294Z" clipRule="evenodd" />]
]

function Home() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [username, setUsername] = useState("")
    const [usernameError, setUsernameError] = useState("")
    const [savingUsername, setSavingUsername] = useState(false)
    const [userExperience, setUserExperience] = useState("Beginner")
    const [experienceLoading, setExperienceLoading] = useState(true)

    useEffect(() => {
        fetch("http://localhost:5000/api/me", {
            credentials: "include"
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error("Could not load your account.")
                }
                return response.json()
            })
            .then(data => {
                setUser(data.user)
            })
            .catch(error => {
                console.error(error)
            })
            .finally(() => {
                setLoading(false)
            })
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

    const xp = Number(user?.xp) || 0
    const level = Math.floor(xp / 500) + 1
    const xpInLevel = xp % 500
    const xpProgress = (xpInLevel / 500) * 100

    async function handleUsernameSubmit(event) {
        event.preventDefault()
        setUsernameError("")
        setSavingUsername(true)

        try {
            const response = await fetch("http://localhost:5000/api/set-username", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ username })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Could not save your username.")
            }

            // Reload the user details after setting the username
            const userResponse = await fetch("http://localhost:5000/api/me", {
                credentials: "include"
            })

            const userData = await userResponse.json()

            if (!userResponse.ok) {
                throw new Error("Username saved, but could not reload your account.")
            }

            setUser(userData.user)
            setUsername("")
        } catch (error) {
            setUsernameError(error.message)
        } finally {
            setSavingUsername(false)
        }
    }

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Home" subtitle={user?.username || "User"} />

                    <main className="flex flex-col p-5 mt-40">
                        <section className="flex flex-row px-5 pb-5">
                            <div className="w-lg">
                                <h3 className="text-indigo-500 text-4xl font-bold">
                                    Hi {loading ? "..." : user?.username || "User"}!
                                </h3>
                                <Message />
                            </div>
                            <Link aria-label="Profile" to="/profile">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-16">
                                    <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z" clipRule="evenodd" />
                                </svg>
                            </Link>
                        </section>

                        {user?.needsUsernameSetup && (
                            <section className="bg-white rounded-2xl p-5 mb-5 border border-indigo-200">
                                <h3 className="text-indigo-500 text-xl font-bold">
                                    Choose your username
                                </h3>
                                <p className="text-gray-600 my-2">
                                    Welcome back! Please choose a username for your CyberQuest account.
                                </p>
                                <form onSubmit={handleUsernameSubmit} className="flex flex-col gap-3">
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={event => setUsername(event.target.value)}
                                        placeholder="Enter a username"
                                        minLength="3"
                                        maxLength="20"
                                        required
                                        className="border border-gray-300 rounded-lg p-3"
                                    />
                                    {usernameError && (
                                        <p className="text-red-600">{usernameError}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={savingUsername}
                                        className="bg-indigo-600 text-white rounded-lg px-5 py-3 font-semibold hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {savingUsername ? "Saving..." : "Save Username"}
                                    </button>
                                </form>
                            </section>
                        )}

                        {/* [Daniel] Level display */}
                        {/* [Daniel] All values are static for now, they can be changed to dynamic later */}
                        <section className="bg-white rounded-2xl p-5 flex flex-row items-center border border-gray-200">
                            <div>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-24">
                                    <path fillRule="evenodd" d="M12.516 2.17a.75.75 0 0 0-1.032 0 11.209 11.209 0 0 1-7.877 3.08.75.75 0 0 0-.722.515A12.74 12.74 0 0 0 2.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 0 0 .374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 0 0-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08Zm3.094 8.016a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="mx-5 flex-1">
                                <h3 className="text-indigo-500 text-2xl font-bold">
                                    {loading ? "Loading..." : `Level ${level}`}
                                </h3>
                                <div className="bg-gray-300 rounded-full w-full h-3 my-3">
                                    <div
                                        className="bg-indigo-500 rounded-full h-3"
                                        style={{ width: `${xpProgress}%` }}
                                    />
                                </div>
                                <p className="text-gray-500 text-right">
                                    {loading ? "Loading XP..." : `${xpInLevel}/500 XP`}
                                </p>
                                <p className="text-gray-500 text-right text-sm">
                                    {loading ? "" : `${xp} total XP`}
                                </p>
                            </div>
                        </section>

                        {/* [Daniel] Stats display; uses stats array */}
                        <section className="grid grid-cols-2 gap-5 my-5">
                            {stats.map((stat, index) => (
                                <section key={index} className="bg-white rounded-2xl p-5 flex flex-col border border-gray-200">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-12">
                                        {stat[2]}
                                    </svg>
                                    <h3 className="text-indigo-500 text-3xl font-bold">{stat[0]}</h3>
                                    <p className="text-gray-500">{stat[1]}</p>
                                </section>
                            ))}
                        </section>

                        {/* Cybersecurity challenge feature - Nadine*/}
                        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5">
                            <h3 className="text-indigo-500 text-2xl font-bold">
                                Ready for a Challenge?
                            </h3>
                            <p className="my-3 text-gray-600">
                                Test your knowledge with realistic cybersecurity scenarios,
                                multiple-choice questions and instant feedback.
                            </p>
                            <Link
                                to="/challenges"
                                className="inline-block rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                            >
                                Play Cybersecurity Challenges
                            </Link>
                        </section>

                        {/* [Daniel] Continue learning part... presumably displaying the last lesson the user was learning */}
                        <section className="flex flex-col mb-20">
                            <h3 className="text-indigo-500 text-3xl font-bold mb-5">Continue Learning...</h3>
                            <Link to="/lessons">
                                <div className="bg-white rounded-2xl p-5 flex flex-row items-center border border-gray-200">
                                    <div className="flex flex-col w-lg">
                                        <h3 className="text-indigo-500 text-2xl font-bold">View Lessons</h3>
                                        <p className="text-gray-500">You are currently at <strong>{userExperience}</strong> level.</p>
                                    </div>
                                    <div>
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-12">
                                            <path fillRule="evenodd" d="M12.97 3.97a.75.75 0 0 1 1.06 0l7.5 7.5a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 1 1-1.06-1.06l6.22-6.22H3a.75.75 0 0 1 0-1.5h16.19l-6.22-6.22a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                </div>
                            </Link>
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default Home
