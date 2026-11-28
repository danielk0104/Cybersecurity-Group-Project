
import { use, useEffect, useState } from "react"
import InteractiveScenario from "../challenges/InteractiveScenario"
import Header from "../components/Header"
import Menu from "../components/Menu"

// Interactive component for API-generated challenges
function GeneratedChallenge({ challenge }) {
  const [answer, setAnswer] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  //Edited some section of the Challenges jsx to make sure users with certain levels have access to specific challenges when signing up - Nadine
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-gray-900">
          {challenge.title}
        </h3>
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-700">
          {challenge.topic} · {challenge.difficulty}
        </span>
      </div>

      <p className="my-4 text-gray-700">{challenge.scenario}</p>
      <h4 className="font-semibold text-gray-900">{challenge.question}</h4>

      <div className="mt-3 space-y-2">
        {challenge.options.map((option, index) => (
          <label
            key={index}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              answer === index
                ? "border-indigo-500 bg-indigo-50"
                : "border-gray-200"
            }`}
          >
            <input
              type="radio"
              name={challenge.id}
              checked={answer === index}
              disabled={submitted}
              onChange={() => setAnswer(index)}
              className="mt-1"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>

      {!submitted ? (
        <button
          onClick={() => setSubmitted(true)}
          disabled={answer === null}
          className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Submit Answer
        </button>
      ) : (
        <div
          className={`mt-4 rounded-lg p-4 ${
            answer === challenge.answerIndex
              ? "bg-green-50 text-green-800"
              : "bg-red-50 text-red-800"
          }`}
        >
          <strong>
            {answer === challenge.answerIndex ? "Correct!" : "Not quite!"}
          </strong>
          <p className="mt-2">{challenge.explanation}</p>
          <button
            className="mt-3 underline"
            onClick={() => {
              setAnswer(null);
              setSubmitted(false);
            }}
          >
            Try again
          </button>
        </div>
      )}
    </section>
  );
}

export default function Challenges() {
  const [challenges, setChallenges] = useState([]);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState({});
  // Update: Stores the user's question progress for each difficulty level - Nadine
  const [difficultyProgress, setDifficultyProgress] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatedChallenges, setGeneratedChallenges] = useState([]);
  const [intelError, setIntelError] = useState("");

  // Store the logged-in user's experience level
  const [userExperience, setUserExperience] = useState("");
  const [experienceLoading, setExperienceLoading] = useState(true);

  // Selected challenge difficulty - Nadine
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);

  // Learning progress for unlocking challenges - Nadine
const [learningProgress, setLearningProgress] = useState(null);
const [progressLoading, setProgressLoading] = useState(true);

  // Get the logged-in user's experience level
  useEffect(() => {
    async function loadUserExperience() {
      try {
        const response = await fetch("http://localhost:5000/api/me", {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Could not load user experience.");
        }

        const data = await response.json();

        setUserExperience(
          ["Beginner", "Intermediate", "Advanced"].includes(
            data.user.experience
          )
            ? data.user.experience
            : "Beginner"
        );
      } catch (err) {
        console.error("Could not load experience:", err);
        setError("Could not load your experience level. Please log in again.");
      } finally {
        setExperienceLoading(false);
      }
    }

    loadUserExperience();
  }, []);

  //Control lessons/challenges user can access
  useEffect(() => {
    const fetchProgress = async () => {
      try {
            const response = await fetch(
                "http://localhost:5000/api/learning-progress",
                { credentials: "include" }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch learning progress");
            }

            const progress = await response.json();
            setLearningProgress(progress);

      } catch (error) {
            console.error("Error fetching progress:", error);
            setError("Could not load your learning progress. Please try again.");
      } finally {
            setProgressLoading(false);
      }
    };

    fetchProgress();
  }, []);

  // Load the original database challenges
  useEffect(() => {
    async function loadChallenges() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/challenges",
          { credentials: "include" }
        );

        if (!response.ok) {
          throw new Error("Could not load challenges.");
        }

        const data = await response.json();
        setChallenges(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadChallenges();
  }, []);

  // Restore previously saved challenge answers
  useEffect(() => {
    async function loadChallengeProgress() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/challenges/progress",
          { credentials: "include" }
        );

        if (!response.ok) {
          throw new Error("Could not load saved challenge progress.");
        }

        const data = await response.json();

        const savedResults = {};

        data.answers.forEach((answer) => {
          if (answer.isCorrect) {
            savedResults[answer.challengeId] = {
              correct: true,
              explanation: "You have already completed this question.",
            };
          }
        });

        setResults(savedResults);
        setDifficultyProgress(data.progress || {});
      } catch (err) {
        console.error("Could not restore challenge progress:", err);
      }
    }

    loadChallengeProgress();
  }, []);

  // Load additional challenges generated from MITRE ATT&CK data
  useEffect(() => {
    async function loadGeneratedChallenges() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/challenges/generated"
        );

        if (!response.ok) {
          throw new Error("Could not load generated challenges.");
        }

        const data = await response.json();
        setGeneratedChallenges(data);
      } catch (err) {
        setIntelError(err.message);
      }
    }

    loadGeneratedChallenges();
  }, []);

  // Filter challenges based on the user's experience level
  const allowedDifficulties = {
    Beginner: ["Beginner"],
    Intermediate: ["Beginner", "Intermediate"],
    Advanced: ["Beginner", "Intermediate", "Advanced"],
  };

  const userDifficulties =
    allowedDifficulties[userExperience] || ["Beginner"];

  
  //Check if user has completed all parts of specific difficulty level
  const isDifficultyComplete = (difficulty) => {
    if (!learningProgress)
      return false;

    const lessonsDone =
    learningProgress.learningProgress?.[difficulty]?.difficultyComplete

    const challengesDone =
        learningProgress.challengeProgress?.[difficulty]?.difficultyComplete;

    const scenarioDone =
        learningProgress.completedScenarios?.includes(difficulty);

    return lessonsDone && challengesDone && scenarioDone;
  };

  // Check if the user can access challenges at this difficulty
const canAccessChallenges = (difficulty) => {
    if (!learningProgress) return false;

    // Lessons must be completed before challenges can be accessed
    const lessonsDone =
        learningProgress.lessonProgress?.[difficulty]?.difficultyComplete;

    if (!lessonsDone) return false;

    switch (difficulty) {
        case "Beginner":
            return true;

        case "Intermediate":
            return isDifficultyComplete("Beginner");

        case "Advanced":
            return (
                isDifficultyComplete("Beginner") &&
                isDifficultyComplete("Intermediate")
            );

        default:
            return false;
    }
};

  // Only show questions belonging to the selected difficulty - Nadine
  const filteredChallenges = challenges.filter(
    (challenge) => challenge.difficulty === selectedDifficulty
  );

  const filteredGeneratedChallenges = generatedChallenges.filter(
    (challenge) => challenge.difficulty === selectedDifficulty
  );

  // Submit answers for the original database challenges
  async function submitAnswer(challenge) {
    if (answers[challenge.id] === undefined) return;

    try {
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/challenges/${challenge.id}/answer`,
        {
          method: "POST",
          credentials: "include", //for the backend to save progress on the correct user account - Nadine
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answerIndex: Number(answers[challenge.id]),
          }),
        }
      );

      const text = await response.text();

      let result;

      try {
        result = JSON.parse(text);
      } catch {
        throw new Error(
          "The backend returned an unexpected response. Check that it is running on port 5000."
        );
      }

      if (!response.ok) {
        throw new Error(result.error || "Could not check answer");
      }

      setResults((previous) => ({
        ...previous,
        [challenge.id]: result,
      }));

      // This will update the user's progress for specific difficulty level
      setDifficultyProgress((previous) => ({
        ...previous,
        [challenge.difficulty]: {
          correctQuestions: result.correctQuestions,
          totalQuestions: result.totalQuestions,
          difficultyComplete: result.difficultyComplete,
        },
      }));

    } catch (err) {
      setError(err.message);
    }
  }

  // Difficulty information - Nadine
  const difficultyDescriptions = {
    Beginner: "Test your understanding of basic cybersecurity concepts.",
    Intermediate: "Build on your knowledge with more challenging questions.",
    Advanced: "Put your advanced cybersecurity knowledge to the test.",
  };

  return (
    <div className="bg-gray-100">
      <div className="animate-slide">
        <div className="flex flex-col min-h-screen">
          <Header title="Cybersecurity Challenges" />

          <main className="min-h-screen bg-gray-100 p-5 mb-10 mt-30">
            <div className="mx-auto max-w-3xl">
              {/* <Link to="/home" className="text-indigo-600 hover:underline">
                ← Back to Home
              </Link> */}

              {/* <h1 className="mt-5 text-3xl font-bold text-gray-900">
                Cybersecurity Challenges
              </h1> */}

              <p className="mt-2 mb-6 text-gray-600">
                Choose a difficulty level and test your cybersecurity knowledge.
              </p>

              {/* Display the user's experience level */}
              {!experienceLoading && userExperience && (
                <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                  <p className="font-semibold text-indigo-800">
                    Your learning level: {userExperience}
                  </p>
                  <p className="mt-1 text-sm text-indigo-700">
                    You can access challenges up to your experience level.
                  </p>
                </div>
              )}

              {(loading || experienceLoading || progressLoading) && (
                <p>Loading your personalised challenges...</p>
              )}

              {error && <p className="mb-4 text-red-600">{error}</p>}

              {!loading && !experienceLoading && !error && (
                <>
                  {/* Difficulty selection screen - Nadine */}
                  {selectedDifficulty === null && (
                    <>
                      <h2 className="mb-4 text-xl font-semibold text-gray-800">
                        Choose your challenge level
                      </h2>

                      <div className="flex flex-col gap-4">
                        {["Beginner", "Intermediate", "Advanced"].map(
                          (difficulty) => {
                            const hasAccess =
                              userDifficulties.includes(difficulty) &&
                              canAccessChallenges(difficulty);

                            return (
                              <button
                                key={difficulty}
                                type="button"
                                disabled={!hasAccess}
                                onClick={() => setSelectedDifficulty(difficulty)}
                                className={`w-full rounded-2xl border p-6 text-left transition ${
                                  hasAccess
                                    ? "bg-white border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 cursor-pointer"
                                    : "bg-gray-200 border-gray-300 cursor-not-allowed opacity-60"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <h3 className="text-indigo-600 text-2xl font-bold">
                                    {difficulty}
                                  </h3>

                                  <span
                                    className={`text-sm font-semibold ${
                                      hasAccess
                                        ? "text-green-600"
                                        : "text-red-500"
                                    }`}
                                  >
                                    {hasAccess ? "Available" : "Locked 🔒"}
                                  </span>
                                </div>

                                <p className="text-gray-600 mt-2">
                                  {difficultyDescriptions[difficulty]}
                                </p>

                                {hasAccess && (
                                  <p className="text-indigo-600 font-semibold mt-3">
                                    View {difficulty} questions →
                                  </p>
                                )}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </>
                  )}

                  {/* Display only the selected difficulty's questions - Nadine */}
                  {selectedDifficulty !== null && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedDifficulty(null)}
                        className="flex flex-row items-center font-semibold mb-5"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 mr-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                        </svg>
                        Back to challenge levels
                      </button>

                      <h2 className="text-2xl font-bold text-indigo-700 mb-3">
                        {selectedDifficulty} Questions
                      </h2>

                      <p className="text-gray-600 mb-6">
                        These questions are for the {selectedDifficulty.toLowerCase()} level only.
                      </p>

                      {/* Display question completion progress */}
                      {difficultyProgress[selectedDifficulty] && (
                        <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                          <p className="font-semibold text-indigo-800">
                            Questions completed:{" "}
                            {difficultyProgress[selectedDifficulty].correctQuestions} /{" "}
                            {difficultyProgress[selectedDifficulty].totalQuestions}
                          </p>

                          {difficultyProgress[selectedDifficulty].difficultyComplete && (
                            <p className="mt-2 font-semibold text-green-700">
                              Congratulations! You have completed all questions at this difficulty!
                            </p>
                          )}
                        </div>
                      )}

                      {/* Interactive cybersecurity scenarios */}
                      <div className="mb-8">
                        <InteractiveScenario difficulty={selectedDifficulty} />
                      </div>

                      {/* Original challenges from the database */}
                      <div className="space-y-6">
                        {filteredChallenges.map((challenge) => {
                          const result = results[challenge.id];

                          return (
                            <section
                              key={challenge.id}
                              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-xl font-bold">
                                  {challenge.title}
                                </h3>
                                <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-700">
                                  {challenge.topic} · {challenge.difficulty}
                                </span>
                              </div>

                              <p className="mt-4 text-gray-700">
                                {challenge.scenario}
                              </p>
                              <h4 className="mt-4 font-semibold">
                                {challenge.question}
                              </h4>

                              <div className="mt-3 space-y-2">
                                {challenge.options.map((option, index) => (
                                  <label
                                    key={index}
                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                                      Number(answers[challenge.id]) === index
                                        ? "border-indigo-500 bg-indigo-50"
                                        : "border-gray-200"
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`challenge-${challenge.id}`}
                                      value={index}
                                      checked={
                                        Number(answers[challenge.id]) === index
                                      }
                                      disabled={Boolean(result?.correct)}
                                      onChange={(event) =>
                                        setAnswers((previous) => ({
                                          ...previous,
                                          [challenge.id]: event.target.value,
                                        }))
                                      }
                                      className="mt-1"
                                    />
                                    <span>{option}</span>
                                  </label>
                                ))}
                              </div>

                              {!result || !result.correct ? (
                                <button
                                  onClick={() => submitAnswer(challenge)}
                                  disabled={answers[challenge.id] === undefined}
                                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {result && !result.correct ? "Try Again" : "Submit Answer"}
                                </button>
                              ) : (
                                <div className="mt-4 rounded-lg bg-green-50 p-4 text-green-800">
                                  <strong>
                                    Correct!
                                  </strong>
                                  <p className="mt-1">{result.explanation}</p>
                                </div>
                              )}
                            </section>
                          );
                        })}
                      </div>

                      {/* New API-generated challenges */}
                      <section className="mt-8 space-y-6">
                        {filteredGeneratedChallenges.map((challenge) => (
                          <GeneratedChallenge
                            key={challenge.id}
                            challenge={challenge}
                          />
                        ))}
                      </section>

                      {filteredChallenges.length === 0 &&
                        filteredGeneratedChallenges.length === 0 && (
                          <p className="mt-6 text-gray-600">
                            No {selectedDifficulty.toLowerCase()} questions are currently available.
                          </p>
                        )}

                      {intelError && (
                        <p className="mt-6 text-red-600">
                          {intelError} Make sure the backend is running.
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </main>

          <Menu />
        </div>
      </div>
    </div>
  );
}
