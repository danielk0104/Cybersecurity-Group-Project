import Header from "../components/Header"
import AccountForm from "../components/AccountForm"
import BackButton from "../components/BackButton"
import { useNavigate } from "react-router-dom"

function CreateAccount() {
    // [Daniel] Navigation hook
    const navigate = useNavigate()

    // [Daniel] Link to next page from form submission
    function handleSubmit(nav) {
        nav.preventDefault()
        navigate("/home")
    }

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Create Account" />

                    <main className="flex flex-col p-5">
                        <section className="flex flex-col">
                            <BackButton link="/" />
                        </section>
                        
                        <section className="flex flex-col">
                            {/* [Daniel] Create account form */}
                            <form onSubmit={handleSubmit}>
                                <AccountForm />
                                <div className="flex flex-col mt-5 items-center">
                                    <button className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" type="submit">Continue</button>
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