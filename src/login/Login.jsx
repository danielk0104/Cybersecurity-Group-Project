import Message from "../components/Message"
import { Link } from "react-router-dom"

// [Daniel] Content for the login page
function Login() {
    return (
        <div className="animate-slide">
            <div className="flex flex-col items-center justify-center min-h-screen">
                <header>
                    <h1 className="text-4xl font-bold">CyberQuest</h1>
                </header>
                <main className="flex flex-col items-center justify-center">
                    <section>
                        <Message />
                    </section>
                    <section className="flex flex-col items-center justify-center mt-100">
                        <Link className="bg-indigo-500 text-white px-4 py-2 rounded-3xl min-w-100 mt-3 text-center" to="/home">Get Started</Link>
                        <Link className="bg-indigo-500 text-white px-4 py-2 rounded-3xl min-w-100 mt-3 text-center" to="/">Login</Link>
                    </section>
                </main>
            </div>
        </div>
    )
}

export default Login