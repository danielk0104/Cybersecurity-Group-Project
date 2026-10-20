
import { useState } from "react"

function CreateAccount() {
  const [experience, setExperience] = useState("")

  const levels = ["Beginner", "Intermediate", "Advanced"]

  function handleContinue() {
    if (!experience) {
      alert("Please select your experience level.")
      return
    }

    alert(`You selected: ${experience}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-center mb-3">
          Your experience level
        </h1>

        <p className="text-gray-600 text-center mb-8">
          Choose the level that best describes your cybersecurity knowledge.
        </p>

        <div className="space-y-4">
          {levels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setExperience(level)}
              className={`w-full py-4 rounded-xl border-2 font-semibold ${
                experience === level
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-800 border-gray-300 hover:border-indigo-500"
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="w-full mt-8 bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700"
        >
          Continue
        </button>
      </div>
    </div>
  )
}

export default CreateAccount
