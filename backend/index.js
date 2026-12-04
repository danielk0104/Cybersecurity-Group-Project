require("dotenv").config({
    path: require("path").join(__dirname, ".env")
}); 

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const db = require("./database");
const app = express();
const PORT = 5000;
const crypto = require("crypto");

// Retry Gemini requests when the service is temporarily unavailable
const generateWithRetry = async (ai, request, maxAttempts = 3) => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await ai.models.generateContent(request);
        } catch (error) {
            const isTemporaryError = [429, 500, 502, 503, 504].includes(error.status);

            if (!isTemporaryError || attempt === maxAttempts) {
                throw error;
            }

            console.log(`Gemini temporarily unavailable. Retrying (${attempt}/${maxAttempts})...`);

            await new Promise(resolve => setTimeout(resolve, attempt * 2000));
        }
    }
};


app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Check that the Gemini API key is available for lesson quiz generator - Nadine
if (!process.env.GEMINI_API_KEY){
    console.warn ("Warning: Gemini API key not found in .env");
}

// --------------------------------------------------
// Sessions
// --------------------------------------------------


//Sessions are stored in memory for now
const sessions = new Map();

function createSession(userId, res) {
    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
        userId,
        expires: Date.now() + 24 * 60 * 60 * 1000
    });

    res.cookie("cyberquest_session", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 24 * 60 * 60 * 1000,
        path: "/"
    });
}

function getSession(req) {
    const token = req.cookies?.cyberquest_session;
        if (!token){
            return null;
        }

        const session = sessions.get(token);

        if (!session || session.expires <= Date.now()) {
        sessions.delete(token);
        return null;
    }

    return session;
}

// --------------------------------------------------
// Lesson information - Daniel
// --------------------------------------------------

const lessons = [
    {
        id: 1,
        title: "Phishing",
        difficulty: "Beginner",
        description:
            "Learn how to identify suspicious emails, links and messages.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Phishing"
    },
    {
        id: 2,
        title: "Passwords",
        difficulty: "Beginner",
        description:
            "Learn how to create strong passwords and use multi-factor authentication.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Password"
    },
    {
        id: 3,
        title: "Browsing",
        difficulty: "Beginner",
        description:
            "HTTPS, suspicious sites, and why open networks are risky.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Browser_security"
    },
    {
        id: 4,
        title: "Devices",
        difficulty: "Beginner",
        description:
            "Why updates matter, malware basics, and backups.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Computer"
    },
    {
        id: 5,
        title: "Networks",
        difficulty: "Intermediate",
        description:
            "IP addresses, DNS, firewalls, and VPNs.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Network_security"
    },
    {
        id: 6,
        title: "Encryption",
        difficulty: "Intermediate",
        description:
            "Symmetric vs. asymmetric encryption, hashing, and how HTTPS uses them.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Encryption"
    },
    {
        id: 7,
        title: "Web",
        difficulty: "Intermediate",
        description:
            "SQL injection, cross-site scripting (XSS), and the OWASP Top 10 at a conceptual level.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Internet_security"
    },
    {
        id: 8,
        title: "Malware",
        difficulty: "Intermediate",
        description:
            "Ransomware, trojans, DDoS, and how attacks typically unfold.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Malware"
    },
    {
        id: 9,
        title: "Threats",
        difficulty: "Advanced",
        description:
            "Identifying assets, attackers and attack paths, and prioritizing risk.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Computer_security"
    },
    {
        id: 10,
        title: "Authentication",
        difficulty: "Advanced",
        description:
            "OAuth, session management, least privilege, and common implementation mistakes.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Authenticator"
    },
    {
        id: 11,
        title: "Response",
        difficulty: "Advanced",
        description:
            "Detection, containment, recovery, and writing a post-incident review.",
        resource: "https://en.wikipedia.org/api/rest_v1/page/summary/Secure_by_design"
    }
];

// --------------------------------------------------
// API routes
// --------------------------------------------------


app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Cybersecurity API is running!"
    });
});

app.get("/api/lessons", (req, res) => {
    res.json(lessons);
});


// --------------------------------------------------
// Generate a quiz using Gemini
// --------------------------------------------------

app.post("/api/lessons/:id/quiz", async (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to generate a quiz."
            });
        }

        const lessonId = Number(req.params.id);
        const lesson = lessons.find(
            (item) => item.id === lessonId);

        if (!lesson) {
            return res.status(404).json({
                error: "Lesson not found."
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: "Gemini API key is not configured."
            });
        }

        // Get the lesson content to give Gemini more information
        let lessonText = lesson.description;

        try {
            const contentResponse = await fetch(lesson.resource);

            if (contentResponse.ok) {
                const contentData = await contentResponse.json();

                if (contentData.extract) {
                    lessonText += "\n\n" + contentData.extract;
                }
            }
        } catch (error) {
            console.log("External lesson content unavailable. Using the saved description.");
        }

        // Connect to Google Gemini
        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // Google Gemini generates five multiple-choice questions

        const prompt = `
            Create a cybersecurity quiz for a learning application called CyberQuest.

            Create exactly 5 multiple-choice questions about this lesson.

            Lesson title: ${lesson.title}
            Difficulty: ${lesson.difficulty}

            Lesson information:
            ${lessonText.slice(0, 7000)}

            Requirements:
            - Each question must have exactly 4 answer options.
            - Only one answer must be correct.
            - Questions must test understanding of the lesson.
            - Make the questions appropriate for the difficulty level.
            - Include a short explanation of the correct answer.
            - Do not repeat questions.
            - Return only the requested JSON structure/format only.
        `;

        const response = await generateWithRetry(ai,{
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseJsonSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            question: {
                                type: "STRING"
                            },
                            options: {
                                type: "ARRAY",
                                items: {
                                    type: "STRING"
                                }
                            },
                            answerIndex: {
                                type: "INTEGER"
                            },
                            explanation: {
                                type: "STRING"
                            }
                        },
                        required: [
                            "question",
                            "options",
                            "answerIndex",
                            "explanation"
                        ]
                    }
                }
            }
        });

        const questions = JSON.parse(response.text);

        // Check that Gemini returned the correct number and format of questions.
        const validQuiz =
            Array.isArray(questions)&&
            questions.length === 5 &&
            questions.every(question =>
                typeof question.question === "string" &&
                Array.isArray(question.options) &&
                question.options.length === 4 &&
                question.options.every(option => typeof option === "string") &&
                Number.isInteger(question.answerIndex) &&
                question.answerIndex >= 0 &&
                question.answerIndex <= 3 &&
                typeof question.explanation === "string"
            );

        if (!validQuiz) {
            throw new Error("Gemini returned an invalid quiz format.");
        }

        // Save the end of lesson quiz questions for users
        const saveQuiz = db.prepare(`
            INSERT INTO user_lesson_quiz_progress (
                userId,
                lessonId,
                questions,
                selectedAnswers,
                checkedAnswers,
                score,
                completed,
                passed
            )
            VALUES (?, ?, ?, '{}', '{}', 0, 0, 0)
            ON CONFLICT(userId, lessonId) DO UPDATE SET
                questions = excluded.questions,
                selectedAnswers = '{}',
                checkedAnswers = '{}',
                score = 0,
                completed = 0,
                passed = 0,
                updatedAt = CURRENT_TIMESTAMP
        `);

        saveQuiz.run(
            session.userId,
            lesson.id,
            JSON.stringify(questions)
        );

        // Send the generated questions to the frontend
        res.json({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            difficulty: lesson.difficulty,
            questions
        });

    } catch (error) {
        console.error("Google Gemini AI API quiz generation error:", error);

        const errorMessage = error.status === 503
        ? "Our quiz generator is busy right now. Please wait a moment and try again."
        : "We couldn't prepare your quiz right now. Please try again.";

    res.status(502).json({
        error: errorMessage
    });
}
});

// Generate a personalised feedback when a student gets an answer wrong
app.post("/api/lessons/:id/quiz/feedback", async (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to receive feedback."
            });
        }
if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: "Gemini API key is not configured."
            });
        }

        const lessonId = Number(req.params.id);
        const { questionIndex, selectedAnswerIndex } = req.body;

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                error: "Invalid lesson ID."
            });
        }

        const lesson = lessons.find(lesson => lesson.id === lessonId);

        if (
            !lesson ||
            !Number.isInteger(questionIndex) ||
            !Number.isInteger(selectedAnswerIndex)
        ) {
            return res.status(400).json({
                error: "Invalid lesson or answer details."
            });
        }

        // Find the quiz saved for this user
        const quiz = db.prepare(`
            SELECT questions
            FROM user_lesson_quiz_progress
            WHERE userId = ? AND lessonId = ?
        `).get(session.userId, lessonId);

        if (!quiz) {
            return res.status(404).json({
                error: "No saved quiz found."
            });
        }

        const questions = JSON.parse(quiz.questions);
        const question = questions[questionIndex];

        if (
            !question ||
            selectedAnswerIndex < 0 ||
            selectedAnswerIndex >= question.options.length
        ) {
            return res.status(400).json({
                error: "Invalid question or answer."
            });
        }

        // Only generate feedback for incorrect answers
        if (selectedAnswerIndex === question.answerIndex) {
            return res.status(400).json({
                error: "Personalised feedback is only needed for incorrect answers."
            });
        }

        // Get the student's experience level
        const user = db.prepare(`
            SELECT experience
            FROM users
            WHERE id = ?
        `).get(session.userId);

        const experience = user?.experience || "Beginner";

        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const prompt = `
            You are generating personalised learning feedback for CyberQuest.

            Lesson: ${lesson.title}
            Difficulty: ${lesson.difficulty}
            Student experience: ${experience}

            Question: ${question.question}
            Student's answer: ${question.options[selectedAnswerIndex]}
            Correct answer: ${question.options[question.answerIndex]}
            Explanation: ${question.explanation}

            Write 2-3 sentences of personalised feedback.

            Explain why the student's answer is incorrect and help them
            understand the correct concept.

            Adapt the explanation to their experience level:
            - Beginner: use simple language and explain basic concepts.
            - Intermediate: include more technical detail.
            - Advanced: explain the deeper cybersecurity concept.

            Avoid generic encouragement or simply repeating the question
            and explanation. Focus on the misunderstanding.
        `;

        const response = await generateWithRetry(ai, {
            model: "gemini-3.5-flash-lite",
            contents: prompt
        });

        const feedback = response.text?.trim();

        if (!feedback) {
            throw new Error("Gemini did not return feedback.");
        }

        return res.json({ feedback });

    } catch (error) {
        console.error("Personalised feedback error:", error);

        return res.status(502).json({
            error: "Could not generate personalised feedback."
        });
    }
});

// Get saved quiz progress for a lesson
app.get("/api/lessons/:id/quiz/progress", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to view quiz progress."
            });
        }

        const lessonId = Number(req.params.id);

        const quiz = db.prepare(`
            SELECT *
            FROM user_lesson_quiz_progress
            WHERE userId = ? AND lessonId = ?
        `).get(session.userId, lessonId);

        if (!quiz) {
            return res.json({ quiz: null });
        }

        res.json({
            quiz: {
                questions: JSON.parse(quiz.questions),
                selectedAnswers: JSON.parse(quiz.selectedAnswers),
                checkedAnswers: JSON.parse(quiz.checkedAnswers),
                score: quiz.score,
                completed: !!quiz.completed,
                passed: !!quiz.passed
            }
        });

    } catch (error) {
        console.error("Error loading saved quiz:", error);

        res.status(500).json({
            error: "Could not load saved quiz progress."
        });
    }
});

// Save the user's quiz answers
app.put("/api/lessons/:id/quiz/progress", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to save quiz progress."
            });
        }

        const lessonId = Number(req.params.id);
        const { selectedAnswers, checkedAnswers } = req.body;

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                error: "Invalid lesson ID."
            });
        }

        if (
            !selectedAnswers ||
            typeof selectedAnswers !== "object" ||
            Array.isArray(selectedAnswers) ||
            !checkedAnswers ||
            typeof checkedAnswers !== "object" ||
            Array.isArray(checkedAnswers)
        ) {
            return res.status(400).json({
                error: "Invalid quiz progress."
            });
        }

        const quiz = db.prepare(`
            SELECT questions, completed
            FROM user_lesson_quiz_progress
            WHERE userId = ? AND lessonId = ?
        `).get(session.userId, lessonId);

        if (!quiz) {
            return res.status(404).json({
                error: "No quiz found for this lesson."
            });
        }

        if (quiz.completed) {
            return res.status(400).json({
                error: "This quiz has already been completed."
            });
        }

        const questions = JSON.parse(quiz.questions);

        // Make sure the selected answers belong to this quiz
        for (const [key, answer] of Object.entries(selectedAnswers)) {
            const questionIndex = Number(key);

            if (
                !Number.isInteger(questionIndex) ||
                questionIndex < 0 ||
                questionIndex >= questions.length ||
                !Number.isInteger(answer) ||
                answer < 0 ||
                answer >= questions[questionIndex].options.length
            ) {
                return res.status(400).json({
                    error: "Invalid selected answer."
                });
            }
        }

        // Only allow answers to be marked as checked if they were selected
        for (const [key, checked] of Object.entries(checkedAnswers)) {
            const questionIndex = Number(key);

            if (
                !Number.isInteger(questionIndex) ||
                questionIndex < 0 ||
                questionIndex >= questions.length ||
                checked !== true ||
                selectedAnswers[key] === undefined
            ) {
                return res.status(400).json({
                    error: "Invalid checked answer."
                });
            }
        }

        db.prepare(`
            UPDATE user_lesson_quiz_progress
            SET selectedAnswers = ?,
                checkedAnswers = ?,
                updatedAt = CURRENT_TIMESTAMP
            WHERE userId = ? AND lessonId = ?
        `).run(
            JSON.stringify(selectedAnswers),
            JSON.stringify(checkedAnswers),
            session.userId,
            lessonId
        );

        res.json({
            message: "Quiz progress saved successfully."
        });

    } catch (error) {
        console.error("Error saving quiz progress:", error);

        res.status(500).json({
            error: "Could not save quiz progress."
        });
    }
});

// Complete the quiz and work out the user's score
app.post("/api/lessons/:id/quiz/complete", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to complete the quiz."
            });
        }

        const lessonId = Number(req.params.id);

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                error: "Invalid lesson ID."
            });
        }

        const quiz = db.prepare(`
            SELECT questions, selectedAnswers, checkedAnswers,
                   score, completed, passed
            FROM user_lesson_quiz_progress
            WHERE userId = ? AND lessonId = ?
        `).get(session.userId, lessonId);

        if (!quiz) {
            return res.status(404).json({
                error: "No saved quiz found for this lesson."
            });
        }

        // Return the existing result if the quiz is already complete
        if (quiz.completed) {
            return res.json({
                score: quiz.score,
                totalQuestions: JSON.parse(quiz.questions).length,
                passed: Boolean(quiz.passed),
                completed: true
            });
        }

        const questions = JSON.parse(quiz.questions);
        const selectedAnswers = JSON.parse(quiz.selectedAnswers);
        const checkedAnswers = JSON.parse(quiz.checkedAnswers);

        // Check that every question has been answered and checked
        const allAnswered = questions.every((question, index) => {
            return (
                selectedAnswers[index] !== undefined &&
                checkedAnswers[index] === true
            );
        });

        if (!allAnswered) {
            return res.status(400).json({
                error: "Please answer and check all questions first."
            });
        }

        // Work out how many answers were correct
        const score = questions.filter((question, index) => {
            return selectedAnswers[index] === question.answerIndex;
        }).length;

        const passed = score >= 5; //all questions must be passed to unlock next sections

        db.prepare(`
            UPDATE user_lesson_quiz_progress
            SET score = ?,
                completed = 1,
                passed = ?,
                updatedAt = CURRENT_TIMESTAMP
            WHERE userId = ? AND lessonId = ?
        `).run(
            score,
            passed ? 1 : 0,
            session.userId,
            lessonId
        );

        res.json({
            score,
            totalQuestions: questions.length,
            passed,
            completed: true
        });

    } catch (error) {
        console.error("Error completing quiz:", error);

        res.status(500).json({
            error: "Could not complete the quiz."
        });
    }
});


// --------------------------------------------------
// Save lesson completion and award XP - Nadine
// --------------------------------------------------


app.post("/api/lessons/:id/complete", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to complete lessons."
            });
        }

        const lessonId = Number(req.params.id);

        if (!Number.isInteger(lessonId) || lessonId < 1) {
            return res.status(400).json({
                error: "Invalid lesson ID."
            });
        }

        const lesson = lessons.find((item) => item.id === lessonId);

        if (!lesson) {
            return res.status(404).json({
                error: "Lesson not found."
            });
        }

        // Check that the user has passed the end of lesson quiz
        const quiz = db.prepare(`
            SELECT completed, passed
            FROM user_lesson_quiz_progress
            WHERE userId = ? AND lessonId = ?
        `).get(session.userId, lessonId);

        if (!quiz || !quiz.completed || quiz.passed !== 1) {
            return res.status(403).json({
                error: "You must pass the lesson quiz before completing this lesson."
            });
        }

        // Save completion and award XP only once
        const completeLesson = db.transaction(() => {
            const previousCompletion = db.prepare(`
                SELECT id
                FROM user_lesson_completions
                WHERE userId = ? AND lessonId = ?
            `).get(session.userId, String(lesson.id));

            let xpAwarded = 0;

            if (!previousCompletion) {
                db.prepare(`
                    INSERT INTO user_lesson_completions
                    (userId, lessonId, difficulty)
                    VALUES (?, ?, ?)
                `).run(
                    session.userId,
                    String(lesson.id),
                    lesson.difficulty
                );

                db.prepare(`
                    UPDATE users
                    SET xp = xp + 100
                    WHERE id = ?
                `).run(session.userId);

                xpAwarded = 100;
            }

            // This will count all lessons at specific difficulty level
            const totalLessons = lessons.filter(
                (item) => item.difficulty === lesson.difficulty
            ).length;

            // Count this user's completed lessons at specific difficulty level
            const completedLessons = db.prepare(`
                SELECT COUNT(*) AS total
                FROM user_lesson_completions
                WHERE userId = ?
                AND difficulty = ?
            `).get(
                session.userId,
                lesson.difficulty
            ).total;

            const difficultyComplete =
                totalLessons > 0 &&
                completedLessons === totalLessons;

            // Update the user's progress when every lesson is complete
            if (difficultyComplete) {
                db.prepare(`
                    INSERT INTO user_progress
                    (userId, difficulty, lessonCompleted)
                    VALUES (?, ?, 1)
                    ON CONFLICT(userId, difficulty)
                    DO UPDATE SET
                        lessonCompleted = 1,
                        updatedAt = CURRENT_TIMESTAMP
                `).run(
                    session.userId,
                    lesson.difficulty
                );
            }

            const user = db.prepare(`
                SELECT xp
                FROM users
                WHERE id = ?
            `).get(session.userId);

            return {
                completedLessons,
                totalLessons,
                difficultyComplete,
                xpAwarded,
                xp: user.xp
            };
        });

        const progress = completeLesson();

        res.json({
            message: "Lesson completed successfully!",
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            difficulty: lesson.difficulty,
            ...progress
        });

    } catch (error) {
        console.error("Lesson completion error:", error);

        res.status(500).json({
            error: "Could not save lesson completion."
        });
    }
});



// --------------------------------------------------
// Save Interactive scenarios compeletion - Nadine
// --------------------------------------------------

app.post("/api/scenarios/:difficulty/complete", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to complete the scenario."
            });
        }

        const difficulty = req.params.difficulty;

        const requiredThreats = {
            Beginner: ["sender", "urgency", "password", "link"],
            Intermediate: ["domain", "alert", "bankDetails", "sms"],
            Advanced: ["shopDomain", "price", "reviews", "payment"]
        };

        if (!requiredThreats[difficulty]) {
            return res.status(400).json({
                error: "Invalid scenario difficulty."
            });
        }

        // Check that all four threats have been identified.
        const { found } = req.body;
        const threats = requiredThreats[difficulty];

        if (
            !Array.isArray(found) ||
            !threats.every((threat) => found.includes(threat))
        ) {
            return res.status(400).json({
                error: "You must identify all four threats before completing the scenario."
            });
        }

        // Save completion only once for each user and difficulty.
        const previousCompletion = db.prepare(`
            SELECT id
            FROM user_scenario_completions
            WHERE userId = ? AND difficulty = ?
        `).get(session.userId, difficulty);

        let alreadyCompleted = Boolean(previousCompletion);

        if (!previousCompletion) {
            db.prepare(`
                INSERT INTO user_scenario_completions
                (userId, difficulty)
                VALUES (?, ?)
            `).run(session.userId, difficulty);
        }

        res.json({
            message: "Interactive scenario completed successfully!",
            difficulty,
            scenarioComplete: true,
            alreadyCompleted
        });

    } catch (error) {
        console.error("Scenario completion error:", error);

        res.status(500).json({
            error: "Could not save scenario completion."
        });
    }
});


// --------------------------------------------------
// Challenges
// --------------------------------------------------

app.get("/api/challenges", (req, res) => {
    try {
        const challenges = db.prepare(`
            SELECT id, title, scenario, question, options, difficulty, topic, source, sourceID
            FROM challenges
            WHERE status = 'approved'
            ORDER BY id
        `).all();

        const formattedChallenges = challenges.map(challenge => ({
            ...challenge,
            options: JSON.parse(challenge.options)
        }));

        res.json(formattedChallenges)

    } catch (error) {
        console.error("Challenge loading error:", error);

        res.status(500).json({
            error: "Could not load challenges"
        });
    }
});

// Get the user's saved challenge answers and progress
app.get("/api/challenges/progress", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to view challenge progress."
            });
        }

        const answers = db.prepare(`
            SELECT challengeId, difficulty, isCorrect
            FROM user_challenge_answers
            WHERE userId = ?
        `).all(session.userId);

        const totals = db.prepare(`
            SELECT difficulty, COUNT(*) AS totalQuestions
            FROM challenges
            WHERE status = 'approved'
            GROUP BY difficulty
        `).all();

        const progress = {};

        for (const item of totals) {
            const correctQuestions = answers.filter(answer =>
                answer.difficulty === item.difficulty &&
                answer.isCorrect === 1
            ).length;

            progress[item.difficulty] = {
                correctQuestions,
                totalQuestions: item.totalQuestions,
                difficultyComplete:
                item.totalQuestions > 0 &&
                correctQuestions === item.totalQuestions
            };
        }

        res.json({ answers, progress });

    } catch (error) {
        console.error("Challenge progress error:", error);

        res.status(500).json({
            error: "Could not load challenge progress."
        });
    }
});


// Checks answer and updates the user's XP and progress - Nadine
app.post("/api/challenges/:id/answer", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to answer questions."
            });
        }

        const id = Number(req.params.id);
        const { answerIndex } = req.body;

        if (
            !Number.isInteger(id) ||
            id < 1 ||
            !Number.isInteger(answerIndex) ||
            answerIndex < 0
        ) {
            return res.status(400).json({
                error: "Invalid question ID or answer."
            });
        }

        const question = db.prepare(`
            SELECT id, correctAnswer, explanation, options, difficulty
            FROM challenges
            WHERE id = ? AND status = 'approved'
        `).get(id);

        if (!question) {
            return res.status(404).json({
                error: "Question not found."
            });
        }

        const options = JSON.parse(question.options);

        if (answerIndex >= options.length) {
            return res.status(400).json({
                error: "Answer option does not exist."
            });
        }

        const isCorrect = answerIndex === question.correctAnswer;

        const saveAnswer = db.transaction(() => {
            const previousAnswer = db.prepare(`
                SELECT isCorrect
                FROM user_challenge_answers
                WHERE userId = ? AND challengeId = ?
            `).get(session.userId, String(question.id));

            // A question only earns XP the first time it is answered correctly
            const newlyCorrect =
                isCorrect && (!previousAnswer || previousAnswer.isCorrect !== 1);

            db.prepare(`
                INSERT INTO user_challenge_answers
                (userId, challengeId, difficulty, isCorrect)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(userId, challengeId)
                DO UPDATE SET
                    isCorrect = MAX(
                        user_challenge_answers.isCorrect,
                        excluded.isCorrect
                    ),
                    updatedAt = CURRENT_TIMESTAMP
            `).run(
                session.userId,
                String(question.id),
                question.difficulty,
                isCorrect ? 1 : 0
            );

            let xpAwarded = 0;

            if (newlyCorrect) {
                db.prepare(`
                    UPDATE users
                    SET xp = xp + 50
                    WHERE id = ?
                `).run(session.userId);

                xpAwarded += 50;
            }

            // Counts how many qustions user got correct against total questions

            const totalQuestions = db.prepare(`
                SELECT COUNT(*) AS total
                FROM challenges
                WHERE difficulty = ? AND status = 'approved'
            `).get(question.difficulty).total;

            const correctQuestions = db.prepare(`
                SELECT COUNT(*) AS total
                FROM user_challenge_answers
                WHERE userId = ?
                AND difficulty = ?
                AND isCorrect = 1
            `).get(
                session.userId,
                question.difficulty
            ).total;

            const difficultyComplete =
                totalQuestions > 0 &&
                correctQuestions === totalQuestions;

            // Checks whether the difficulty level was already completed
            const previousProgress = db.prepare(`
                SELECT challengeCompleted
                FROM user_progress
                WHERE userId = ? AND difficulty = ?
            `).get(session.userId, question.difficulty);

            let bonusAwarded = false;

            if (difficultyComplete && !previousProgress?.challengeCompleted) {

                db.prepare(`
                    INSERT INTO user_progress
                    (userId, difficulty, challengeCompleted)
                    VALUES (?, ?, 1)
                    ON CONFLICT(userId, difficulty)
                    DO UPDATE SET
                        challengeCompleted = 1,
                        updatedAt = CURRENT_TIMESTAMP
                `).run(
                    session.userId,
                    question.difficulty
                );

                // Award the difficulty completion bonus XP
                db.prepare(`
                    UPDATE users
                    SET xp = xp + 250
                    WHERE id = ?
                `).run(session.userId);

                xpAwarded += 250;
                bonusAwarded = true;
            }

            // Get the user's updated XP total
            const user = db.prepare(`
                SELECT xp
                FROM users
                WHERE id = ?
            `).get(session.userId);

            return {
                correctQuestions,
                totalQuestions,
                difficultyComplete,
                xpAwarded,
                bonusAwarded,
                xp: user.xp
            };
        });

        const progress = saveAnswer();

        res.json({
            correct: isCorrect,
            explanation: question.explanation,
            difficulty: question.difficulty,
            ...progress
        });

    } catch (error) {
        console.error("Question answer error:", error);

        res.status(500).json({
            error: "Could not check your answer."
        });
    }
});

// --------------------------------------------------
// Get the user's completed interactive scenario progress - Nadine
// --------------------------------------------------

app.get("/api/scenario-progress", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to view scenario progress."
            });
        }

        const completedScenarios = db.prepare(`
            SELECT difficulty
            FROM user_scenario_completions
            WHERE userId = ?
        `).all(session.userId).map(item => item.difficulty);

        res.json({
            completedScenarios
        });

    } catch (error) {
        console.error("Scenario progress error:", error);

        res.status(500).json({
            error: "Could not load scenario progress."
        });
    }
});


// Get the user's progress across all difficulty levels
app.get("/api/learning-progress", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in to view learning progress."
            });
        }

        const difficulties = ["Beginner", "Intermediate", "Advanced"];

        const lessonProgress = {};
        const challengeProgress = {};

        // Lesson progress
        for (const difficulty of difficulties) {
            const totalLessons = lessons.filter(
                lesson => lesson.difficulty === difficulty
            ).length;

            const completedLessons = db.prepare(`
                SELECT COUNT(*) AS total
                FROM user_lesson_completions
                WHERE userId = ? AND difficulty = ?
            `).get(session.userId, difficulty).total;

            lessonProgress[difficulty] = {
                completedLessons,
                totalLessons,
                difficultyComplete:
                    totalLessons > 0 && completedLessons === totalLessons
            };
        }

        // Challenge progress
        const challengeTotals = db.prepare(`
            SELECT difficulty, COUNT(*) AS total
            FROM challenges
            WHERE status = 'approved'
            GROUP BY difficulty
        `).all();

        const correctAnswers = db.prepare(`
            SELECT difficulty, COUNT(*) AS total
            FROM user_challenge_answers
            WHERE userId = ? AND isCorrect = 1
            GROUP BY difficulty
        `).all(session.userId);

        for (const difficulty of difficulties) {
            const totalQuestions = challengeTotals.find(
                item => item.difficulty === difficulty
            )?.total || 0;

            const correctQuestions = correctAnswers.find(
                item => item.difficulty === difficulty
            )?.total || 0;

            challengeProgress[difficulty] = {
                correctQuestions,
                totalQuestions,
                difficultyComplete:
                    totalQuestions > 0 && correctQuestions === totalQuestions
            };
        }

        // Completed scenarios
        const completedScenarios = db.prepare(`
            SELECT difficulty
            FROM user_scenario_completions
            WHERE userId = ?
        `).all(session.userId).map(item => item.difficulty);

        res.json({
            lessonProgress,
            challengeProgress,
            completedScenarios
        });

    } catch (error) {
        console.error("Learning progress error:", error);

        res.status(500).json({
            error: "Could not load learning progress."
        });
    }
});


// MITRE ATT&CK techniques - Nadine

app.get("/api/attack/techniques", async (req, res) => {
    try {
        const response = await fetch(
            "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
        );

        if (!response.ok) {
            throw new Error("MITRE data request failed");
        }

        const data = await response.json();

        const requestedLimit = Number(req.query.limit) || 5;
        const limit = Math.min(Math.max(requestedLimit, 1), 10);

        const techniques = data.objects
            .filter((item) =>
                    item.type === "attack-pattern" &&
                    !item.revoked &&
                    !item.deprecated
            )
            .slice(0, limit)
            .map((item) => {
                const reference = item.external_references?.find(
                    ref => ref.source_name === "mitre-attack"
                );
                
                return{
                    name: item.name,
                    description: item.description || "No description available.",
                    id: reference?.external_id || "N/A",
                    url: references?.url || "https://attack.mitre.org/"
                };
            });

        res.json(techniques);

    } catch (error) {
        console.error("MITRE API error:", error.message);

        res.status(502).json({
            error: "Could not load MITRE ATT&CK data."
        });
    }
});

// Latest vulnerabilities from the NIST National Vulnerability Database

app.get("/api/external/vulnerabilities", async (req, res) => {
    try {
        const response = await fetch(
            "https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=10"
        );

        if (!response.ok) {
            throw new Error("NVD data request failed");
        }

        const data = await response.json();

        const vulnerabilities = (data.vulnerabilities || []).map((entry) => {
            const cve = entry.cve;

            const description = cve.descriptions?.find(
                (item) => item.lang === "en")?.value ||
                "No description available.";

            return {
                id: cve.id,
                description,
                published: cve.published,
                url: `https://nvd.nist.gov/vuln/detail/${cve.id}`
            };
        });

        res.json(vulnerabilities);

    } catch (error) {
        console.error("NVD API error:", error.message);

        res.status(502).json({
            error: "Could not load NIST vulnerability data. Please try again."
        });
    }
});

// Create practice questions using MITRE ATT&CK techniques.
app.get("/api/challenges/generated", async (req, res) => {
    try {
        const response = await fetch(
            "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
        );

        if (!response.ok) {
            throw new Error("MITRE request failed.");
        }

        const data = await response.json();

        const techniques = data.objects
            .filter(item =>
                item.type === "attack-pattern" &&
                !item.revoked &&
                !item.x_mitre_deprecated &&
                item.name &&
                item.external_references?.some(
                    ref => ref.source_name === "mitre-attack"
                )
            )
            .slice(0, 5);

        const scenarios = [
            "A security analyst discovers suspicious activity involving",
            "An organisation wants to defend against",
            "During an investigation, a team identifies possible use of",
            "A security team is reviewing the MITRE ATT&CK technique",
            "A possible attack involving"
        ];

        const questions = techniques.map((technique, index) => {
            const reference = technique.external_references.find(
                item => item.source_name === "mitre-attack"
            );

            const techniqueId = reference.external_id;

            return {
                id: `mitre-${techniqueId}`,
                title: technique.name,
                topic: "MITRE ATT&CK",
                difficulty: "Intermediate",
                scenario: `${scenarios[index]} "${technique.name}". What should the security team do?`,
                question: "Which response is the most appropriate?",
                options: [
                    "Investigate the evidence and follow the organisation's incident response procedures.",
                    "Ignore the alert because the activity is always harmless.",
                    "Disable all security monitoring tools.",
                    "Immediately delete all system logs."
                ],
                answerIndex: 0,
                explanation:
                    `${technique.description?.slice(0, 350) || technique.name} ` +
                    "Investigate the evidence and follow incident response procedures.",
                reference: techniqueId,
                url: `https://attack.mitre.org/techniques/${techniqueId.replace(".", "/")}/`
            };
        });

        res.json(questions);

    } catch (error) {
        console.error("Generated challenge error:", error.message);

        res.status(502).json({
            error: "Could not start challenges from MITRE ATT&CK data."
        });
    }
});

// -------------------------------------------------
// REGISTERING NEW USERS (Updated for personalisation on homepage - Nadine)
// -------------------------------------------------
function isValidUsername(username) {
    return /^[a-zA-Z0-9_]{3,20}$/.test(username);
}

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password, experience } = req.body;

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Username, email and password are required."
            });
        }

        const normalisedUsername = username.trim();
        const normalisedEmail = email.trim().toLowerCase();

        if (!isValidUsername(normalisedUsername)) {
            return res.status(400).json({
                error: "Username must be 3–20 characters and contain only letters, numbers and underscores."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalisedEmail)) {
            return res.status(400).json({
                error: "Please enter a valid email address."
            });
        }

        // Checks the password requirements for users

        const passwordValid =
            password.length >= 8 &&
            password.length <= 72 &&
            /[A-Z]/.test(password) &&
            /[a-z]/.test(password) &&
            /[0-9]/.test(password) &&
            /[^A-Za-z0-9]/.test(password);

        if (!passwordValid) {
            return res.status(400).json({
                error: "Password must be 8–72 characters and include an uppercase letter, lowercase letter, number and special character."
            });
        }

        const allowedExperienceLevels = [
            "Beginner",
            "Intermediate",
            "Advanced"
        ];

        const userExperience = experience || "Beginner";

        if (
            typeof userExperience !== "string" ||
            !allowedExperienceLevels.includes(userExperience)
        ) {
            return res.status(400).json({
                error: "Please select a valid experience level."
            });
        }

        // Check whether email already exists
        const existingEmail = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(normalisedEmail);

        if (existingEmail) {
            return res.status(409).json({
                error: "An account with this email already exists."
            });
        }

        // This will check whether username already exists, 2 users cannot have the same usernames
        const existingUsername = db.prepare(
            "SELECT id FROM users WHERE username = ? COLLATE NOCASE"
        ).get(normalisedUsername);

        if (existingUsername) {
            return res.status(409).json({
                error: "This username is already taken. Please choose another."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = db.prepare(`
            INSERT INTO users (username, email, password, experience, xp)
            VALUES (?, ?, ?, ?, 0)
        `).run(
            normalisedUsername,
            normalisedEmail,
            passwordHash,
            userExperience
        );

        createSession(result.lastInsertRowid, res);

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: result.lastInsertRowid,
                username: normalisedUsername,
                email: normalisedEmail,
                experience: userExperience,
                xp: 0,
                needsUsernameSetup: false
            }
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            error: "Could not create account."
        });
    }
});

// LOGIN EXISTING USER (UPDATED)

app.post("/api/login", async (req, res) => {
    try {
        // Users can log in with either username or email

        const identifier = req.body.identifier || req.body.email;
        const { password } = req.body;

        if (
            typeof identifier !== "string" ||
            typeof password !== "string" ||
            !identifier.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Username or email and password are required."
            });
        }

        const normalisedIdentifier = identifier.trim();

        const user = db.prepare(`
            SELECT *
            FROM users
            WHERE email = ? COLLATE NOCASE
            OR username = ? COLLATE NOCASE
        `).get(
            normalisedIdentifier.toLowerCase(),
            normalisedIdentifier
        );

        if (!user) {
            return res.status(401).json({
                error: "Invalid username/email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Invalid username/email or password."
            });
        }

        createSession(user.id, res);

        res.json({
            message: "Login successful!",
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                experience: user.experience,
                xp: user.xp,
                needsUsernameSetup: !user.username
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            error: "Login failed."
        });
    }
});



// --------------------------------------------------
// Forgot and reset pssword
// --------------------------------------------------

// For local development, reset links are printed in the terminal.
// Izba has implemented Resend for live deployment

app.post("/api/forgot-password", (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                error: "Please enter your email address."
            });
        }

        const normalisedEmail = email.trim().toLowerCase();

        const message =
            "If an account exists with that email, a password reset link has been generated.";

        const user = db.prepare(`
            SELECT id
            FROM users
            WHERE email = ?
        `).get(normalisedEmail);

        if (user) {
            const resetToken = crypto.randomBytes(32).toString("hex");

            // Only store the hash of the token in the database.
            const tokenHash = crypto
                .createHash("sha256")
                .update(resetToken)
                .digest("hex");

            // The reset link expires after 15 minutes.
            const expiresAt = new Date(
                Date.now() + 15 * 60 * 1000
            ).toISOString();

            // Remove any previous reset link for this account
            db.prepare(
                "DELETE FROM password_reset_tokens WHERE userId = ?"
            ).run(user.id);

            db.prepare(`
                INSERT INTO password_reset_tokens
                (userId, tokenHash, expiresAt)
                VALUES (?, ?, ?)
            `).run(user.id, tokenHash, expiresAt);

            const resetLink =
                `http://localhost:5173/reset-password?token=${resetToken}`;

            // Local development only: copy this link into your browser.

            console.log("\nCyberQuest password reset link:");
            console.log(resetLink);
            console.log("This link expires in 15 minutes.\n");
        }

        res.json({ message });

    } catch (error) {
        console.error("Forgot password error:", error);

        res.status(500).json({
            error: "Could not process your password reset request."
        });
    }
});

// Set a new password using a valid reset link.

app.post("/api/reset-password", async (req, res) => {
    try {
        const { token, password } = req.body;

        if (
            typeof token !== "string" ||
            typeof password !== "string" ||
            !token ||
            !password
        ) {
            return res.status(400).json({
                error: "Reset token and new password are required."
            });
        }

        if (!isValidPassword(password)) {
            return res.status(400).json({
                error: "Password must be 8–72 characters and include an uppercase letter, lowercase letter, number and special character."
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const resetRecord = db.prepare(`
            SELECT id, userId, expiresAt, usedAt
            FROM password_reset_tokens
            WHERE tokenHash = ?
        `).get(tokenHash);

        if (
            !resetRecord ||
            resetRecord.usedAt ||
            Date.parse(resetRecord.expiresAt) <= Date.now()
        ) {
            return res.status(400).json({
                error: "This password reset link is invalid or has expired. Please request another one."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const updatePassword = db.transaction(() => {
            db.prepare(
                "UPDATE users SET password = ? WHERE id = ?"
            ).run(passwordHash, resetRecord.userId);

            // Mark this token as used.
            db.prepare(`
                UPDATE password_reset_tokens
                SET usedAt = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(resetRecord.id);

            // Invalidate any other reset links for this user.
            db.prepare(`
                DELETE FROM password_reset_tokens
                WHERE userId = ? AND id != ?
            `).run(resetRecord.userId, resetRecord.id);
        });

        updatePassword();

        // Sign out this user's existing sessions.
        for (const [sessionToken, session] of sessions.entries()) {
            if (session.userId === resetRecord.userId) {
                sessions.delete(sessionToken);
            }
        }

        res.json({
            message: "Your password has been reset successfully. Please log in with your new password."
        });

    } catch (error) {
        console.error("Reset password error:", error);

        res.status(500).json({
            error: "Could not reset your password."
        });
    }
});

// --------------------------------------------------
// Check current users and username setup
// --------------------------------------------------

app.get("/api/me", (req, res) => {
    const session = getSession(req);

    if (!session) {
        return res.status(401).json({
            error: "Not logged in."
        });
    }

    const user = db.prepare(`
        SELECT id, username, email, experience, xp
        FROM users
        WHERE id = ?
    `).get(session.userId);

    if (!user) {
        return res.status(401).json({
            error: "User not found."
        });
    }

    res.json({
        user: {
            ...user,
            needsUsernameSetup: !user.username
        }
    });
});

// --------------------------------------------------
// SET USERNAME FOR EXISTING USERS (When existing test users login again, they will have to create a new username - Nadine)
// --------------------------------------------------

app.post("/api/set-username", (req, res) => {
    try {
        const session = getSession(req);

        if (!session) {
            return res.status(401).json({
                error: "Please log in first."
            });
        }

        const { username } = req.body;

        if (
            typeof username !== "string" ||
            !isValidUsername(username.trim())
        ) {
            return res.status(400).json({
                error: "Username must be 3–20 characters and contain only letters, numbers and underscores."
            });
        }

        const normalisedUsername = username.trim();
        const existingUsername = db.prepare(`
            SELECT id
            FROM users
            WHERE username = ? COLLATE NOCASE
            AND id != ?
        `).get(normalisedUsername, session.userId);

        if (existingUsername) {
            return res.status(409).json({
                error: "This username is already taken. Please choose another."
            });
        }

        db.prepare(`
            UPDATE users
            SET username = ?
            WHERE id = ?
        `).run(normalisedUsername, session.userId);

        res.json({
            message: "Username set successfully!",
            username: normalisedUsername
        });

    } catch (error) {
        console.error("Username setup error:", error);

        res.status(500).json({
            error: "Could not save your username."
        });
    }
});

// --------------------------------------------------
// Logout
// --------------------------------------------------
app.post("/api/logout", (req, res) => {
    const token =
    req.cookies?.cyberquest_session;
        if (token) {
            sessions.delete(token);
        }

    res.clearCookie("cyberquest_session", {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/"
    });

    res.json({
        message: "Logged out successfully."
    });
});

// --------------------------------------------------
// [Daniel] Lesson content
// --------------------------------------------------
app.get("/api/lessons/content", async (req, res) => {
    const lessonContent = [];

    try {
        for (let i=0; i < lessons.length; i++) {
            const response = await fetch(lessons[i].resource);

            if (!response.ok) {
                throw new Error("Lesson API request failure");
            }

            const data = await response.json();

            lessonContent.push({"title" : lessons[i].title, "content" : data.extract});
        }

        res.json(lessonContent);

    } catch (error) {
        console.error("Lesson fetch error", error.message);

        res.status(502).json({
            error: "Could not load lesson data. Please try again."
        });
    }
});

// --------------------------------------------------
//Start the server only when running the backend directly - for unit testing
// --------------------------------------------------

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`API running at http://localhost:${PORT}`);
    });
}

// Export the app so it can be tested with Jest and Supertest
module.exports = app;