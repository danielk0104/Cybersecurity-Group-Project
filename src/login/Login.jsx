
import { useState } from "react"
import Header from "../components/Header"
import AccountForm from "../components/AccountForm"
import BackButton from "../components/BackButton"
import { Link, useNavigate } from "react-router-dom"

function Login() {
    // [Daniel] Navigation hook
    const navigate = useNavigate()

    // [Nadine] Store email and password entered by the user
    const [email, setEmail] = useState("")
    const [pass, setPass] = useState("")

    // [Nadine] Store login errors and loading status
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    // [Daniel] Link to next page from form submission
    // [Nadine] Connect login form to the backend API
    async function handleSubmit(event) {
        event.preventDefault()
        setError("")
        setLoading(true)

        try {
            const response = await fetch("http://localhost:5000/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email,
                    password: pass
                })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Login failed.")
            }

            // [Nadine] Navigate only after successful authentication
            navigate("/home")

        } catch (err) {
            console.error("Login error:", err)
            setError(err.message || "Could not connect to the server.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Login" />

                    <main className="flex flex-col p-5">
                        <section className="flex flex-col">
                            <BackButton link="/" />
                        </section>

                        <section className="flex flex-col">
                            {/* [Daniel] Login form */}
                            <form onSubmit={handleSubmit}>
                                <AccountForm
                                    email={email}
                                    setEmail={setEmail}
                                    pass={pass}
                                    setPass={setPass}
                                />

                                {/* [Nadine] Display login errors */}
                                {error && (
                                    <p className="text-red-600 text-center font-semibold">
                                        {error}
                                    </p>
                                )}

                                <div className="flex flex-col mt-5 items-center">
                                    <button
                                        className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold disabled:opacity-50"
                                        type="submit"
                                        disabled={loading}
                                    >
                                        {loading ? "Logging in..." : "Login"}
                                    </button>
                                </div>
                            </form>
                        </section>

                        <section className="flex flex-col items-center">
                            <Link
                                className="text-indigo-500 min-w-100 mt-3 text-center text-xl font-bold"
                                to="/forgot-password"
                            >
                                Forgot Password?
                            </Link>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}

export default Login