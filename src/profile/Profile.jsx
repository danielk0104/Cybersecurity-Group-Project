import Header from "../components/Header"
import Menu from "../components/Menu"
import { Link } from "react-router-dom"
import { useEffect, useState } from "react"

function Profile() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
            fetch("http://localhost:5000/api/me", {
                credentials: "include"
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error("Could not load your account.")
                    }
                    return response.json()
                })
                .then(data => {
                    setUser(data.user)
                })
                .catch(error => {
                    console.error(error)
                })
                .finally(() => {
                    setLoading(false)
                })
        }, [])

    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Profile" subtitle={user?.username || "User"} />

                    <main className="flex flex-col p-5 mt-40">
                        <section className="flex flex-col items-center justify-center">
                            <Link className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" to="/">Log Out</Link>
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default Profile