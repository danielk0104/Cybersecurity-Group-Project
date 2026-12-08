import { useState } from "react"
import { Link } from "react-router-dom"
import Header from "../components/Header"
import BackButton from "../components/BackButton"

function ForgotPassword() {
    const [email, setEmail] = useState("")
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()

        setMessage("")
        setError("")
        setLoading(true)

        try {
            const response = await fetch(
                "http://localhost:5000/api/forgot-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Could not process your request.")
            }

            setMessage(
                data.message ||
                "If an account exists for that email, password reset instructions will be sent."
            )

        } catch (err) {
            console.error("Forgot password error:", err)
            setError(err.message || "Could not connect to the server.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-gray-100 min-h-screen">
            <div className="animate-slide">
                <Header title="Forgot Password" />

                <main className="flex flex-col p-5">
                    <section>
                        <BackButton link="/login" />
                    </section>

                    <section className="flex flex-col items-center mt-10">
                        <h2 className="text-2xl font-bold text-indigo-600">
                            Reset Your Password
                        </h2>

                        <p className="text-gray-600 text-center mt-3">
                            Enter the email address associated with your
                            CyberQuest account. If an account exists, we'll
                            send instructions to reset your password.
                        </p>

                        <form
                            onSubmit={handleSubmit}
                            className="flex flex-col w-full mt-8"
                        >
                            <label className="text-lg font-semibold">
                                Email Address
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email address"
                                required
                                maxLength="254"
                                className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                            />

                            {error && (
                                <p aria-live="polite" className="text-red-600 text-center mt-4 font-semibold">
                                    {error}
                                </p>
                            )}

                            {message && (
                                <p aria-live="polite" className="text-green-700 text-center mt-4 font-semibold">
                                    {message}
                                </p>
                            )}

                            <button
                                aria-live="polite"
                                type="submit"
                                disabled={loading}
                                className="bg-indigo-200 text-indigo-600 px-4 py-3 rounded-3xl mt-6 text-xl font-bold disabled:opacity-50"
                            >
                                {loading ? "Sending..." : "Send Reset Link"}
                            </button>
                        </form>

                        <Link
                            to="/login"
                            className="text-indigo-500 font-bold mt-6"
                        >
                            Back to Login
                        </Link>
                    </section>
                </main>
            </div>
        </div>
    )
}

export default ForgotPassword
