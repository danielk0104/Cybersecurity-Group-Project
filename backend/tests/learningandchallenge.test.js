//This tests the backend's progress-saving rules
const request = require("supertest");
const app = require("../index");
const db = require("../database");

describe("CyberQuest Learning and Challenge API", () => {
    let agent;
    let userId;

    // Set up a logged-in user before each test
    beforeEach(async () => {
        db.prepare("DELETE FROM user_scenario_completions").run();
        db.prepare("DELETE FROM user_lesson_completions").run();
        db.prepare("DELETE FROM user_lesson_quiz_progress").run();
        db.prepare("DELETE FROM user_challenge_answers").run();
        db.prepare("DELETE FROM user_progress").run();
        db.prepare("DELETE FROM password_reset_tokens").run();
        db.prepare("DELETE FROM users").run();

        agent = request.agent(app);

        const response = await agent.post("/api/register").send({
            username: "learninguser",
            email: "learning@example.com",
            password: "Password123!",
            experience: "Beginner"
        });

        expect(response.status).toBe(201);

        userId = response.body.user.id;
    });

    // Close the database after all tests have finished
    afterAll(() => {
        db.close();
    });

    // Add a test quiz directly to the database
    const createQuiz = () => {
        const questions = Array.from({ length: 5 }, () => ({
            question: "Test question?",
            options: ["Correct", "Wrong", "Wrong", "Wrong"],
            answerIndex: 0,
            explanation: "Test explanation."
        }));

        db.prepare(`
            INSERT INTO user_lesson_quiz_progress
            (userId, lessonId, questions, selectedAnswers,
             checkedAnswers, score, completed, passed)
            VALUES (?, ?, ?, '{}', '{}', 0, 0, 0)
        `).run(userId, 1, JSON.stringify(questions));
    };

    // Submit answers for the test quiz
    const submitQuizAnswers = async (score) => {
        const selectedAnswers = {};
        const checkedAnswers = {};

        for (let i = 0; i < 5; i++) {
            selectedAnswers[i] = i < score ? 0 : 1;
            checkedAnswers[i] = true;
        }

        return agent
            .put("/api/lessons/1/quiz/progress")
            .send({ selectedAnswers, checkedAnswers });
    };

    it("should return 404 when no quiz exists", async () => {
        const response = await agent.post("/api/lessons/1/quiz/complete");

        expect(response.status).toBe(404);
    });

    it("should reject a quiz with unanswered questions", async () => {
        createQuiz();

        const response = await agent.post("/api/lessons/1/quiz/complete");

        expect(response.status).toBe(400);
    });

    it("should fail a quiz when fewer than five answers are correct", async () => {
        createQuiz();
        await submitQuizAnswers(4);

        const response = await agent.post("/api/lessons/1/quiz/complete");

        expect(response.status).toBe(200);
        expect(response.body.score).toBe(4);
        expect(response.body.passed).toBe(false);
    });

    it("should pass a quiz with five correct answers", async () => {
        createQuiz();
        await submitQuizAnswers(5);

        const response = await agent.post("/api/lessons/1/quiz/complete");

        expect(response.status).toBe(200);
        expect(response.body.score).toBe(5);
        expect(response.body.passed).toBe(true);
    });

    it("should prevent lesson completion if the quiz was not passed", async () => {
        createQuiz();
        await submitQuizAnswers(4);
        await agent.post("/api/lessons/1/quiz/complete");

        const response = await agent.post("/api/lessons/1/complete");

        expect(response.status).toBe(403);
    });

    it("should complete a lesson and award XP after passing the quiz", async () => {
        createQuiz();
        await submitQuizAnswers(5);
        await agent.post("/api/lessons/1/quiz/complete");

        const response = await agent.post("/api/lessons/1/complete");

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Lesson completed successfully!");
        expect(response.body.xpAwarded).toBe(100);
        expect(response.body.xp).toBe(100);
    });

    it("should reject a scenario if not all threats are identified", async () => {
        const response = await agent
            .post("/api/scenarios/Beginner/complete")
            .send({ found: ["sender", "urgency"] });

        expect(response.status).toBe(400);
    });

    it("should save a scenario when all four threats are identified", async () => {
        const response = await agent
            .post("/api/scenarios/Beginner/complete")
            .send({
                found: ["sender", "urgency", "password", "link"]
            });

        expect(response.status).toBe(200);
        expect(response.body.scenarioComplete).toBe(true);
    });

    it("should record a correct challenge answer", async () => {
        const challenge = db.prepare(`
            SELECT id, correctAnswer
            FROM challenges
            WHERE status = 'approved'
            LIMIT 1
        `).get();

        expect(challenge).toBeDefined();

        const response = await agent
            .post(`/api/challenges/${challenge.id}/answer`)
            .send({ answerIndex: challenge.correctAnswer });

        expect(response.status).toBe(200);
        expect(response.body.correct).toBe(true);
        expect(response.body.xpAwarded).toBeGreaterThanOrEqual(50);
    });

    it("should return the user's learning progress", async () => {
        const response = await agent.get("/api/learning-progress");

        expect(response.status).toBe(200);
        expect(response.body.lessonProgress).toBeDefined();
        expect(response.body.challengeProgress).toBeDefined();
        expect(response.body.completedScenarios).toEqual([]);
    });
});