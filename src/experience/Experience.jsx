import Header from "../components/Header"
import { Link } from "react-router-dom"
import { useState } from "react"

// [Daniel] Options for experience level; icons from https://heroicons.com/
const levels = [
    ["Beginner", "I am new to online safety.", <path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z" clipRule="evenodd" />],
    ["Intermediate", "I know some basics.", <path fillRule="evenodd" d="M11.828 2.25c-.916 0-1.699.663-1.85 1.567l-.091.549a.798.798 0 0 1-.517.608 7.45 7.45 0 0 0-.478.198.798.798 0 0 1-.796-.064l-.453-.324a1.875 1.875 0 0 0-2.416.2l-.243.243a1.875 1.875 0 0 0-.2 2.416l.324.453a.798.798 0 0 1 .064.796 7.448 7.448 0 0 0-.198.478.798.798 0 0 1-.608.517l-.55.092a1.875 1.875 0 0 0-1.566 1.849v.344c0 .916.663 1.699 1.567 1.85l.549.091c.281.047.508.25.608.517.06.162.127.321.198.478a.798.798 0 0 1-.064.796l-.324.453a1.875 1.875 0 0 0 .2 2.416l.243.243c.648.648 1.67.733 2.416.2l.453-.324a.798.798 0 0 1 .796-.064c.157.071.316.137.478.198.267.1.47.327.517.608l.092.55c.15.903.932 1.566 1.849 1.566h.344c.916 0 1.699-.663 1.85-1.567l.091-.549a.798.798 0 0 1 .517-.608 7.52 7.52 0 0 0 .478-.198.798.798 0 0 1 .796.064l.453.324a1.875 1.875 0 0 0 2.416-.2l.243-.243c.648-.648.733-1.67.2-2.416l-.324-.453a.798.798 0 0 1-.064-.796c.071-.157.137-.316.198-.478.1-.267.327-.47.608-.517l.55-.091a1.875 1.875 0 0 0 1.566-1.85v-.344c0-.916-.663-1.699-1.567-1.85l-.549-.091a.798.798 0 0 1-.608-.517 7.507 7.507 0 0 0-.198-.478.798.798 0 0 1 .064-.796l.324-.453a1.875 1.875 0 0 0-.2-2.416l-.243-.243a1.875 1.875 0 0 0-2.416-.2l-.453.324a.798.798 0 0 1-.796.064 7.462 7.462 0 0 0-.478-.198.798.798 0 0 1-.517-.608l-.091-.55a1.875 1.875 0 0 0-1.85-1.566h-.344ZM12 15.75a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Z" clipRule="evenodd" />],
    ["Advanced", "I am a pro!", <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" clipRule="evenodd" />]
]

function Experience() {
    const [exp, setExp] = useState("")

    // [Daniel] This function checks if an experience level has been chosen
    // If so, the continue button will appear
    function Continue(exp) {
        if (exp === "") {
            return null
        }

        return (
            <section className="flex flex-col items-center justify-center mt-50">
                <Link className="bg-indigo-200 text-indigo-500 px-4 py-2 rounded-3xl min-w-100 mt-3 text-center text-2xl font-bold" to="/home">Continue</Link>
            </section>
        )
    }

    // [Daniel] This function uses the exp variable to set the styling for a selected/unselected button
    function LevelButton(level) {
        if (exp === level[0]) { // [Daniel] Check if the selected exp level is equal to a given level (see the thingy loop below)
            return (
                <section className="bg-white rounded-2xl p-5 mt-5 flex flex-row items-center border-2 border-indigo-500">
                    <div>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-12">
                            {level[2]}
                        </svg>
                    </div>
                    <div className="mx-5">
                        <h3 className="text-indigo-500 text-xl font-bold">{level[0]}</h3>
                        <p className="text-xl">{level[1]}</p>
                    </div>
                </section>
            )
        } else { // [Daniel] ... if it's not, return the button HTML without the selected border
            return (
                <section className="bg-white rounded-2xl p-5 mt-5 flex flex-row items-center border border-gray-200">
                    <div>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-12">
                            {level[2]}
                        </svg>
                    </div>
                    <div className="mx-5">
                        <h3 className="text-indigo-500 text-xl font-bold">{level[0]}</h3>
                        <p className="text-xl">{level[1]}</p>
                    </div>
                </section>
            )
        }
    }

    // [Daniel] This is the main stuff that will be returned
    return (
        <div className="bg-gray-100">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Experience Level" />

                    <main className="flex flex-col p-5">
                        <section className="bg-white rounded-2xl p-5 border border-gray-200">
                            <h3 className="text-xl font-bold">Your Experience Level</h3>
                            <p className="text-xl">Choose the level that feels right for you. You can change this later.</p>
                        </section>

                        {/* [Daniel] Levels array is used to generate buttons for experience level */}
                        {levels.map((level) => (
                            <Link onClick={() => setExp(level[0])}>
                                {LevelButton(level)}
                            </Link>
                        ))}

                        {/* [Daniel] The continue button is only shown when a level is selected */}
                        {Continue(exp)}

                    </main>
                </div>
            </div>
        </div>
    )
}

export default Experience