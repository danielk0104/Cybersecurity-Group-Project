
import Header from "../components/Header"
import AccountForm from "../components/AccountForm"
import BackButton from "../components/BackButton"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
//UseState section added - Nadine

function CreateAccount() {
    // [Daniel] Navigation hook
    const navigate = useNavigate()

    //Form section added - Nadine
    const [username, setUsername] = useState("")
    const [email, setEmail] = useState("")
    const [pass, setPass] = useState("")
    const [experience, setExperience] = useState("Beginner")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    // [Daniel] Link to next page from form submission
    async function handleSubmit(nav) {
        nav.preventDefault()
        //Additional section added - Nadine
        setError("")
        setLoading(true)

        try {
            const response = await fetch("http://localhost:5000/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    username,
                    email,
                    password: pass,
                    experience
                })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || data.message || "Failed to create account.")
            }

            //Line below - Daniel
            navigate("/home")

        } catch (error) {
            console.error("Registration error:", error)

            if (error instanceof TypeError) {
                setError("Cannot connect to the server. Please check that the backend is running.")
            } else {
                setError(error.message)
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Create Account" />

                    <main className="flex flex-col p-5 mt-30">
                        <section className="flex flex-col">
                            <BackButton link="/" />
                        </section>

                        <section className="flex flex-col">
                            {/* [Daniel] Create account form */}
                            <form onSubmit={handleSubmit}>
                                {/* [Nadine] Account form component edited */}
                                {error && (
                                    <p className="text-red-500 text-center">{error}</p>
                                )}
                                {loading && (
                                    <p className="text-center">Creating account...</p>
                                )}

                                {/* Update - Username field added - Nadine */}
                                <div className="flex flex-col px-5 mt-5">
                                    <label
                                        htmlFor="username"
                                        className="text-xl font-semibold text-gray-700 mb-2"
                                    >
                                        Username
                                    </label>

                                    <input
                                        id="username"
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="Choose a username"
                                        minLength={3}
                                        maxLength={20}
                                        pattern="[a-zA-Z0-9_]+"
                                        title="Use 3–20 characters: letters, numbers or underscores."
                                        className="border border-gray-300 rounded-lg p-3 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                        required
                                    />

                                    <p className="text-sm text-gray-500 mt-1">
                                        3–20 characters. Letters, numbers and underscores only.
                                    </p>
                                </div>

                                <AccountForm
                                    email={email}
                                    setEmail={setEmail}
                                    pass={pass}
                                    setPass={setPass}
                                />

                                <p className="text-sm text-gray-600 px-5">
                                    Your password must contain:
                                </p>
                                <ul className="text-sm text-gray-600 px-8 list-disc">
                                    <li>At least 8 characters</li>
                                    <li>One uppercase letter</li>
                                    <li>One lowercase letter</li>
                                    <li>One number</li>
                                    <li>One special character (!, @, #, etc.)</li>
                                </ul>

                                {/* Experience level selection added - Nadine */}
                                <div className="flex flex-col px-5 mt-8">
                                    <label
                                        htmlFor="experience"
                                        className="text-xl font-semibold text-gray-700 mb-2"
                                    >
                                        Your Experience Level
                                    </label>

                                    <select
                                        id="experience"
                                        value={experience}
                                        onChange={(e) => setExperience(e.target.value)}
                                        className="border border-gray-300 rounded-lg p-3 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                        required
                                    >
                                        <option value="Beginner">
                                            Beginner - I am new to cybersecurity
                                        </option>
                                        <option value="Intermediate">
                                            Intermediate - I understand the basics
                                        </option>
                                        <option value="Advanced">
                                            Advanced - I have strong cybersecurity knowledge
                                        </option>
                                    </select>
                                </div>

                                {/* Extra form details (email, password) added above - Nadine 
                                Also altered the continue button below a little*/}
                                <div className="flex flex-col mt-5 items-center">
                                    <button
                                        aria-live="polite"
                                        className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold"
                                        type="submit"
                                        disabled={loading}
                                    >
                                        {loading ? "Creating Account..." : "Continue"}
                                    </button>
                                </div>
                            </form>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}

export default CreateAccount