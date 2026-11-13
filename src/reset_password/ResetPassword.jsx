
import { useState } from "react"
import { Link, useSearchParams, useNavigate } from "react-router-dom"
import Header from "../components/Header"
import BackButton from "../components/BackButton"

function ResetPassword() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()

    const token = searchParams.get("token")

    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()

        setError("")

        if (!token) {
            setError("This password reset link is invalid.")
            return
        }

        if (password !== confirmPassword) {
            setError("Your passwords do not match.")
            return
        }

        const passwordValid =
            password.length >= 8 &&
            password.length <= 72 &&
            /[A-Z]/.test(password) &&
            /[a-z]/.test(password) &&
            /[0-9]/.test(password) &&
            /[^A-Za-z0-9]/.test(password)

        if (!passwordValid) {
            setError(
                "Password must include 8–72 characters, an uppercase letter, a lowercase letter, a number and a special character."
            )
            return
        }

        setLoading(true)

        try {
            const response = await fetch(
                "http://localhost:5000/api/reset-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        token,
                        password
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Could not reset your password.")
            }

            alert("Your password has been reset successfully!")
            navigate("/login")

        } catch (err) {
            console.error("Reset password error:", err)
            setError(err.message || "Could not connect to the server.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-gray-100 min-h-screen">
            <div className="animate-slide">
                <Header title="Reset Password" />

                <main className="flex flex-col p-5">
                    <section>
                        <BackButton link="/login" />
                    </section>

                    <section className="flex flex-col mt-10">
                        <h2 className="text-2xl font-bold text-indigo-600 text-center">
                            Create a New Password
                        </h2>

                        <p className="text-gray-600 text-center mt-3">
                            Choose a new password for your CyberQuest account.
                        </p>

                        <form
                            onSubmit={handleSubmit}
                            className="flex flex-col mt-8"
                        >
                            <label className="font-semibold">
                                New Password
                            </label>

                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                maxLength="72"
                                placeholder="Enter new password"
                                className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                            />

                            <label className="font-semibold mt-5">
                                Confirm New Password
                            </label>

                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                maxLength="72"
                                placeholder="Confirm new password"
                                className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                            />

                            <p className="text-sm text-gray-600 mt-4">
                                Password requirements:
                            </p>

                            <ul className="list-disc pl-6 text-sm text-gray-600">
                                <li>8–72 characters</li>
                                <li>One uppercase letter</li>
                                <li>One lowercase letter</li>
                                <li>One number</li>
                                <li>One special character</li>
                            </ul>

                            {error && (
                                <p className="text-red-600 text-center mt-4 font-semibold">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="bg-indigo-200 text-indigo-600 px-4 py-3 rounded-3xl mt-6 text-xl font-bold disabled:opacity-50"
                            >
                                {loading ? "Updating..." : "Reset Password"}
                            </button>
                        </form>

                        <Link
                            to="/login"
                            className="text-indigo-500 text-center font-bold mt-6"
                        >
                            Back to Login
                        </Link>
                    </section>
                </main>
            </div>
        </div>
    )
}

export default ResetPassword