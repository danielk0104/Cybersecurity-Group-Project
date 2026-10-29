import Header from "../components/Header"
import { Link } from "react-router-dom"
import { useState } from "react"

function Login() {
    const [email, setEmail] = useState("")
    const [pass, setPass] = useState("")

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Login" />

                    <main className="flex flex-col p-5">
                        <section className="flex flex-col p-5">
                            <h3>Email Address</h3>
                            <input
                                type="text"
                                value={email}
                                maxLength="100"
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter email address"
                                className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                            />
                        </section>

                        <section className="flex flex-col p-5">
                            <h3>Password</h3>
                            <input
                                type="text"
                                value={pass}
                                maxLength="100"
                                onChange={(e) => setPass(e.target.value)}
                                placeholder="Enter email address"
                                className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                            />
                        </section>

                        <section className="flex flex-col p-5 items-center">
                            <Link className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" to="/home">Login</Link>
                            <Link className="text-indigo-500 min-w-100 mt-3 text-center text-xl font-bold" to="/">Forgot Password?</Link>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}

export default Login