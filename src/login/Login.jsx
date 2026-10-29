import Header from "../components/Header"
import AccountForm from "../components/AccountForm"
import BackButton from "../components/BackButton"
import { Link } from "react-router-dom"

function Login() {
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
                            <AccountForm />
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