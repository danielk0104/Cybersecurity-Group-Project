import Message from "../components/Message"
import { Link } from "react-router-dom"
import logo from "../assets/CyberQuest Logo Transparent.png" //Logo for the app - Nadine

// [Daniel] Content for the login page
function Login() {
    return (
        <div className="bg-white">
            <div className="animate-slide">
                <div className="flex flex-col items-center justify-center min-h-screen">
                    <header>
                        {/* Replaced with proper logo - Nadine */}
                        <img
                            src={logo}
                            alt="CyberQuest Logo"
                            className="w-64 h-64 object-contain"
                        />
                    </header>
                    <main className="flex flex-col items-center justify-center">
                        <section>
                            <Message />
                        </section>
                        <section className="flex flex-col items-center justify-center mt-100">
                            <Link className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" to="/create_account">Get Started</Link>
                            <Link className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" to="/login">Login</Link>
                            <Link className="text-indigo-500 min-w-100 mt-3 text-center text-xl font-bold" to="/">Forgot Password?</Link>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}

export default Login