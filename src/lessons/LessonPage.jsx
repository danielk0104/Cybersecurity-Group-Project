
import Header from "../components/Header"
import Menu from "../components/Menu"
import { Link, useParams } from "react-router-dom"
import { useState, useEffect } from "react"

function LessonPage() {
    // [Daniel] Variables for displaying the lesson
    const [lessons, setLessons] = useState([])
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)

    // [Daniel] Load the lesson content
    const [content, setContent] = useState([])

    // AI quiz variables
    const [quiz, setQuiz] = useState([])
    const [quizLoading, setQuizLoading] = useState(false)
    const [quizError, setQuizError] = useState("")
    const [selectedAnswers, setSelectedAnswers] = useState({})
    const [checkedAnswers, setCheckedAnswers] = useState({})
    const [quizScore, setQuizScore] = useState(null)
    const [quizCompleted, setQuizCompleted] = useState(false)
    const [quizPassed, setQuizPassed] = useState(false)
    const [lessonCompletion, setLessonCompletion] = useState(null)
    const [personalisedFeedback, setPersonalisedFeedback] = useState({})
    const [feedbackLoading, setFeedbackLoading] = useState({})

    const { id } = useParams()

    // [Daniel] Fetch cybersecurity lessons from our backend API
    useEffect(() => {
        fetch("http://localhost:5000/api/lessons")
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to load lessons")
                }
                return response.json()
            })
            .then((data) => setLessons(data))
            .catch((error) => {
                console.error("Lesson loading error:", error)
                setError("Could not load lesson. Please try again.")
            })
            .finally(() => setLoading(false))
    }, [])

    // [Daniel] Set the lessonPage to the selected lesson based on the id parameter in the URL
    const lessonPage = lessons.find((lesson) => lesson.title === id)
    // Load saved quiz progress when the student opens a lesson
useEffect(() => {
    if (!lessonPage) return;

    let cancelled = false;

    const fetchQuizProgress = async () => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/lessons/${lessonPage.id}/quiz/progress`,
                { credentials: "include" }
            );

            if (response.status === 401) return;

            if (!response.ok) {
                throw new Error("Failed to load quiz progress.");
            }

            const data = await response.json();

            if (cancelled || !data.quiz) return;

            const savedQuiz = data.quiz;

            setQuiz(savedQuiz.questions);
            setSelectedAnswers(savedQuiz.selectedAnswers);
            setCheckedAnswers(savedQuiz.checkedAnswers);
            setQuizCompleted(savedQuiz.completed);
            setQuizPassed(savedQuiz.passed);
            setQuizScore(savedQuiz.completed ? savedQuiz.score : null);

        } catch (error) {
            console.error("Error loading quiz progress:", error);
        }
    };

    fetchQuizProgress();

    return () => {
        cancelled = true;
    };
}, [lessonPage?.id]);

    // [Daniel] Load the lesson content after the lesson has been found
    useEffect(() => {
        if (!lessonPage) {
            return
        }

        let cancelled = false

        fetch("http://localhost:5000/api/lessons/content")
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to load lesson content")
                }
                return response.json()
            })
            .then((data) => {
                if (!cancelled) {
                    setContent(data)
                }
            })
            .catch((error) => {
                console.error("Lesson content error:", error)
            })

        return () => {
            cancelled = true
        }
    }, [lessonPage])

    // [Daniel] Select the right content to display
    const lessonContent = content.find((item) => item.title === lessonPage?.title)

    // Generate an AI quiz for the selected lesson
    const generateQuiz = async () => {
        setQuizLoading(true)
        setQuizError("")
        setQuiz([])
        setSelectedAnswers({})
        setCheckedAnswers({})
        setPersonalisedFeedback({})
        setFeedbackLoading({})
        setQuizScore(null)
        setQuizCompleted(false)
        setQuizPassed(false)
        setLessonCompletion(null)

        try {
            const response = await fetch(
                `http://localhost:5000/api/lessons/${lessonPage.id}/quiz`,
                {
                    method: "POST",
                    credentials: "include"
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Could not generate quiz.")
            }

            setQuiz(data.questions)
        } catch (error) {
            console.error("Quiz generation error:", error)
            setQuizError(error.message || "Could not generate quiz. Please try again.")
        } finally {
            setQuizLoading(false)
        }
    }

    // Save the student's quiz progress
const saveQuizProgress = async (answers, checked) => {
    const response = await fetch(
        `http://localhost:5000/api/lessons/${lessonPage.id}/quiz/progress`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                selectedAnswers: answers,
                checkedAnswers: checked
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Could not save quiz progress.");
    }
};


// Save the answer when a student selects an option
const selectAnswer = async (questionIndex, optionIndex) => {
    const updatedAnswers = {
        ...selectedAnswers,
        [questionIndex]: optionIndex
    };

    setSelectedAnswers(updatedAnswers);

    try {
        await saveQuizProgress(updatedAnswers, checkedAnswers);
    } catch (error) {
        setQuizError(error.message);
    }
};


// Check an answer and save the result
const checkAnswer = async (questionIndex) => {
    if (selectedAnswers[questionIndex] === undefined) {
        return;
    }

    if (checkedAnswers[questionIndex]) {
        return;
    }

    const updatedCheckedAnswers = {
        ...checkedAnswers,
        [questionIndex]: true
    };

    setCheckedAnswers(updatedCheckedAnswers);

    try {
        await saveQuizProgress(selectedAnswers, updatedCheckedAnswers);

        // Generate personalised feedback if the student gets the answer wrong
        const correctAnswer = quiz[questionIndex].answerIndex;
        const selectedAnswer = selectedAnswers[questionIndex];

        if (selectedAnswer !== correctAnswer) {
            setFeedbackLoading(previous => ({
                ...previous,
                [questionIndex]: true
            }));

            try {
                const response = await fetch(
                    `http://localhost:5000/api/lessons/${lessonPage.id}/quiz/feedback`,
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            questionIndex,
                            selectedAnswerIndex: selectedAnswer
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Could not generate feedback.");
                }

                setPersonalisedFeedback(previous => ({
                    ...previous,
                    [questionIndex]: data.feedback
                }));

            } catch (error) {
                console.error("Feedback generation error:", error);
                
                setPersonalisedFeedback(previous => ({
                    ...previous,
                    [questionIndex]: "Personalised feedback is temporarily unavailable. Please read the explanation above to understand the correct answer."
                }));
            } finally {
                setFeedbackLoading(previous => ({
                    ...previous,
                    [questionIndex]: false
                }));
            }
        }

        const allQuestionsChecked = quiz.every((question, index) => {
            return (
                selectedAnswers[index] !== undefined &&
                updatedCheckedAnswers[index] === true
            );
        });

        if (!allQuestionsChecked) return;

        const response = await fetch(
            `http://localhost:5000/api/lessons/${lessonPage.id}/quiz/complete`,
            {
                method: "POST",
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not complete quiz.");
        }

        setQuizScore(data.score);
        setQuizCompleted(data.completed);
        setQuizPassed(data.passed);

    } catch (error) {
        setQuizError(error.message);
    }
};


// Mark the lesson as complete after passing the quiz
const completeLesson = async () => {
    try {
        const response = await fetch(
            `http://localhost:5000/api/lessons/${lessonPage.id}/complete`,
            {
                method: "POST",
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not complete lesson.");
        }

        setLessonCompletion(data);

    } catch (error) {
        setQuizError(error.message);
    }
};

    return (
        <div className="bg-gray-100 min-h-screen">
            <div className="animate-slide">
                <div className="flex flex-col min-h-screen">
                    <Header title="Lessons" />

                    <main className="flex flex-col mt-30 mb-8">
                        <Link to="/lessons">
                            <section className="flex flex-row items-center p-5">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 mr-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                                </svg>
                                Back to lessons
                            </section>
                        </Link>

                        <section className="flex flex-col p-5">
                            {/* [Daniel] Show the lesson based on the lesson page parameter */}
                            {loading ? (
                                <p aria-live="polite">Loading lesson...</p>
                            ) : error ? (
                                <p className="text-red-500">{error}</p>
                            ) : lessonPage ? (
                                <div>
                                    <h3 className="text-indigo-500 text-4xl font-bold mb-5">
                                        {lessonPage.title}
                                    </h3>

                                    <p className="text-lg">
                                        {lessonContent?.content || lessonPage.description}
                                    </p>

                                    {/* AI generated quiz - Gemini */}
                                    <div className="bg-white rounded-2xl border border-gray-200 p-5 mt-8 mb-10">
                                        <h3 className="text-indigo-600 text-2xl font-bold mb-3">
                                            Test Your Knowledge
                                        </h3>

                                        <p className="text-gray-600 mb-5">
                                            Ready to see what you have learned?
                                            Take a short quiz to test your understanding of this lesson.
                                        </p>

                                        <button
                                            aria-live="polite"
                                            type="button"
                                            onClick={generateQuiz}
                                            disabled={quizLoading}
                                            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold rounded-xl px-5 py-3"
                                        >
                                            {quizLoading
                                                ? "Preparing your questions..."
                                                : quiz.length > 0
                                                    ? "Try Another Quiz"
                                                    : "Start Quiz"}
                                        </button>

                                        {quizError && (
                                            <p aria-live="polite" className="text-red-500 mt-4">
                                                {quizError}
                                            </p>
                                        )}

                                        {quiz.length > 0 && (
                                            <div className="mt-6 flex flex-col gap-6">
                                                {quiz.map((question, questionIndex) => (
                                                    <div
                                                        key={questionIndex}
                                                        className="border-t border-gray-200 pt-5"
                                                    >
                                                        <h4 className="font-bold text-lg mb-4">
                                                            {questionIndex + 1}. {question.question}
                                                        </h4>

                                                        <div className="flex flex-col gap-3">
                                                            {question.options.map((option, optionIndex) => {
                                                                const isSelected =
                                                                    selectedAnswers[questionIndex] === optionIndex

                                                                const isCorrect =
                                                                    question.answerIndex === optionIndex

                                                                const isChecked =
                                                                    checkedAnswers[questionIndex]

                                                                let optionStyle =
                                                                    "border-gray-300 hover:border-indigo-400"

                                                                if (isSelected) {
                                                                    optionStyle = "border-indigo-500 bg-indigo-50"
                                                                }

                                                                if (isChecked && isCorrect) {
                                                                    optionStyle = "border-green-500 bg-green-50"
                                                                } else if (isChecked && isSelected && !isCorrect) {
                                                                    optionStyle = "border-red-500 bg-red-50"
                                                                }

                                                                return (
                                                                    <button
                                                                        key={optionIndex}
                                                                        type="button"
                                                                        disabled={isChecked}
                                                                        onClick={() => selectAnswer(questionIndex, optionIndex)}
                                                                        className={`w-full text-left border rounded-xl p-3 transition ${optionStyle}`}
                                                                    >
                                                                        {String.fromCharCode(65 + optionIndex)}. {option}
                                                                    </button>
                                                                )
                                                            })}

                                                            {quizCompleted && (
                                                                <div className="mt-6 border-t border-gray-200 pt-5">
                                                                    <h4 className="text-xl font-bold mb-2">
                                                                        Quiz Results
                                                                    </h4>

                                                                    <p className="text-lg">
                                                                        Your score: {quizScore}/{quiz.length}
                                                                    </p>

                                                                    <p className={`font-semibold ${quizPassed ? "text-green-600" : "text-red-500"}`}>
                                                                        {quizPassed
                                                                            ? "Congratulations! You passed the quiz."
                                                                            : "You didn't pass this time. You need at least 3 correct answers. Try again!"}
                                                                    </p>

                                                                    {quizPassed && !lessonCompletion && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={completeLesson}
                                                                            className="mt-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl px-5 py-3"
                                                                        >
                                                                            Complete Lesson
                                                                        </button>
                                                                    )}

                                                                    {lessonCompletion && (
                                                                        <p className="text-green-600 font-semibold mt-4">
                                                                            Lesson completed! You earned {lessonCompletion.xpAwarded} XP.
                                                                            Your total XP is {lessonCompletion.xp} XP.
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {!checkedAnswers[questionIndex] ? (
                                                            <button
                                                                type="button"
                                                                disabled={selectedAnswers[questionIndex] === undefined}
                                                                onClick={() => checkAnswer(questionIndex)}
                                                                className="mt-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold rounded-xl px-4 py-2"
                                                            >
                                                                Check Answer
                                                            </button>
                                                        ) : (
                                                            <div className="mt-4">
                                                                <p className={`font-semibold ${
                                                                    selectedAnswers[questionIndex] === question.answerIndex
                                                                        ? "text-green-600"
                                                                        : "text-red-500"
                                                                }`}>
                                                                    {selectedAnswers[questionIndex] === question.answerIndex
                                                                        ? "Correct answer!"
                                                                        : "Incorrect answer."}
                                                                </p>

                                                                <p className="text-gray-600 mt-2">
                                                                    {question.explanation}
                                                                </p>
                                                                {feedbackLoading[questionIndex] && (
                                                                    <p className="text-indigo-600 mt-3">
                                                                        Preparing your personalised feedback...
                                                                    </p>
                                                                )}
                                                                
                                                                {!feedbackLoading[questionIndex] && personalisedFeedback[questionIndex] && (
                                                                    <div className="mt-3 rounded-xl bg-indigo-50 border border-indigo-200 p-4">
                                                                        <p className="font-semibold text-indigo-700 mb-1">
                                                                            Personalised learning feedback
                                                                        </p>
                                                                        
                                                                        <p className="text-gray-700">
                                                                            {personalisedFeedback[questionIndex]}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <p>That lesson does not appear to exist.</p>
                            )}
                        </section>
                    </main>

                    <Menu />
                </div>
            </div>
        </div>
    )
}

export default LessonPage