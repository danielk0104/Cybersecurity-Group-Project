import Header from "../components/Header"
import AccountForm from "../components/AccountForm"
import BackButton from "../components/BackButton"
import { Link, useNavigate } from "react-router-dom"

function Login() {
    // [Daniel] Navigation hook
    const navigate= useNavigate()

    // [Daniel] Link to next page from form submission
    function handleSubmit(nav) {
        nav.preventDefault()
        navigate("/home")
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
                                <AccountForm />
                                <div className="flex flex-col mt-5 items-center">
                                    <button className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" type="submit">Login</button>
                                </div>
                            </form>
                        </section>

                        <section className="flex flex-col items-center">
                            <Link className="text-indigo-500 min-w-100 mt-3 text-center text-xl font-bold" to="/">Forgot Password?</Link>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}

export default Login