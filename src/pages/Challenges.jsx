
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Interactive component for API-generated challenges
function GeneratedChallenge({ challenge }) {
  const [answer, setAnswer] = useState(null);
  const [submitted, setSubmitted] = useState(false);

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatedChallenges, setGeneratedChallenges] = useState([]);
  const [intelError, setIntelError] = useState("");

  // Store the logged-in user's experience level
  const [userExperience, setUserExperience] = useState("");
  const [experienceLoading, setExperienceLoading] = useState(true);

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

  // Load the original database challenges
  useEffect(() => {
    fetch("http://localhost:5000/api/challenges")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load challenges");
        return res.json();
      })
      .then(setChallenges)
      .catch(() =>
        setError("Could not connect to the challenge API. Is your backend running?")
      )
      .finally(() => setLoading(false));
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

  const filteredChallenges = challenges.filter((challenge) =>
    userDifficulties.includes(challenge.difficulty)
  );

  const filteredGeneratedChallenges = generatedChallenges.filter(
    (challenge) =>
      userDifficulties.includes(challenge.difficulty)
  );

  // Submit answers for the original database challenges
  async function submitAnswer(challenge) {
    if (answers[challenge.id] === undefined) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/challenges/${challenge.id}/answer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answerIndex: Number(answers[challenge.id]),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not check answer");
      }

      setResults((previous) => ({
        ...previous,
        [challenge.id]: result,
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 px-5 py-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/home" className="text-indigo-600 hover:underline">
          ← Back to Home
        </Link>

        <h1 className="mt-5 text-3xl font-bold text-gray-900">
          Cybersecurity Challenges
        </h1>

        <p className="mt-2 mb-6 text-gray-600">
          Read each scenario, choose an answer, and test your cybersecurity knowledge.
        </p>

        {/* Display the user's experience level */}
        {!experienceLoading && userExperience && (
          <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
            <p className="font-semibold text-indigo-800">
              Your learning level: {userExperience}
            </p>
            <p className="mt-1 text-sm text-indigo-700">
              Your challenges are selected based on your experience level.
            </p>
          </div>
        )}

        {(loading || experienceLoading) && (
          <p>Loading your personalised challenges...</p>
        )}

        {error && <p className="mb-4 text-red-600">{error}</p>}

        {!loading &&
          !experienceLoading &&
          !error &&
          filteredChallenges.length === 0 && (
            <p className="mb-6 text-gray-600">
              No challenges are currently available for your experience level.
            </p>
          )}

        {/* Original challenges from your database */}
        <div className="space-y-6">
          {filteredChallenges.map((challenge) => {
            const result = results[challenge.id];

            return (
              <section
                key={challenge.id}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{challenge.title}</h2>
                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-700">
                    {challenge.topic} · {challenge.difficulty}
                  </span>
                </div>

                <p className="mt-4 text-gray-700">{challenge.scenario}</p>
                <h3 className="mt-4 font-semibold">{challenge.question}</h3>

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
                        checked={Number(answers[challenge.id]) === index}
                        disabled={Boolean(result)}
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

                {!result ? (
                  <button
                    onClick={() => submitAnswer(challenge)}
                    disabled={answers[challenge.id] === undefined}
                    className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Submit Answer
                  </button>
                ) : (
                  <div
                    className={`mt-4 rounded-lg p-4 ${
                      result.correct
                        ? "bg-green-50 text-green-800"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    <strong>
                      {result.correct ? "Correct!" : "Not quite!"}
                    </strong>
                    <p className="mt-1">{result.explanation}</p>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* New API-generated challenges */}
        <section className="mt-10 space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Real-World Threat Challenges
          </h2>

          {intelError && (
            <p className="text-red-600">
              {intelError} Make sure your backend is running.
            </p>
          )}

          {!intelError &&
            !experienceLoading &&
            !loading &&
            filteredGeneratedChallenges.length === 0 && (
              <p className="text-gray-600">
                No real-world threat challenges are currently available for your level.
              </p>
            )}

          {!intelError &&
            generatedChallenges.length === 0 && (
              <p className="text-gray-600">
                Loading real-world threat challenges...
              </p>
            )}

          {filteredGeneratedChallenges.map((challenge) => (
            <GeneratedChallenge
              key={challenge.id}
              challenge={challenge}
            />
          ))}
        </section>
      </div>
    </main>
  );
}