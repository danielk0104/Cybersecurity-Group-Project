
const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../index");
const db = require("../database");

describe("CyberQuest Registration API", () => {

    // Clear test users before each test
    beforeEach(() => {
        db.prepare("DELETE FROM user_challenge_answers").run();
        db.prepare("DELETE FROM user_progress").run();
        db.prepare("DELETE FROM password_reset_tokens").run();
        db.prepare("DELETE FROM users").run();
    });

    afterAll(() => {
        db.close();
    });

    it("should register a new user successfully", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "test@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe("Account created successfully!");
        expect(response.body.user.username).toBe("testuser");
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.experience).toBe("Beginner");
        expect(response.body.user.xp).toBe(0);
    });

    it("should reject registration with an invalid email", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "invalid-email",
                password: "Password123!",
                experience: "Beginner"
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Please enter a valid email address.");
    });

    it("should reject registration with a weak password", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "test@example.com",
                password: "weak",
                experience: "Beginner"
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toContain("Password must be");
    });

    it("should reject duplicate email addresses", async () => {
        const user = {
            username: "testuser",
            email: "test@example.com",
            password: "Password123!",
            experience: "Beginner"
        };

        await request(app)
            .post("/api/register")
            .send(user);

        const response = await request(app)
            .post("/api/register")
            .send({
                ...user,
                username: "anotheruser"
            });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe("An account with this email already exists.");
    });

    it("should reject duplicate usernames", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "first@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "second@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        expect(response.status).toBe(409);
    });

    it("should store passwords as hashes instead of plain text", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "test@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const user = db.prepare(
            "SELECT password FROM users WHERE email = ?"
        ).get("test@example.com");

        expect(user.password).not.toBe("Password123!");
        expect(await bcrypt.compare("Password123!", user.password)).toBe(true);
    });

    it("should log in using an email address", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "loginuser",
                email: "login@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/login")
            .send({
                identifier: "login@example.com",
                password: "Password123!"
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Login successful!");
        expect(response.body.user.email).toBe("login@example.com");
    });

    it("should log in using a username", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "loginuser",
                email: "login@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/login")
            .send({
                identifier: "loginuser",
                password: "Password123!"
            });

        expect(response.status).toBe(200);
        expect(response.body.user.username).toBe("loginuser");
    });

    it("should reject an incorrect password", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "loginuser",
                email: "login@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/login")
            .send({
                identifier: "loginuser",
                password: "WrongPassword123!"
            });

        expect(response.status).toBe(401);
    });

    it("should reject login for an account that does not exist", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                identifier: "unknown@example.com",
                password: "Password123!"
            });

        expect(response.status).toBe(401);
    });

    it("should reject login when username/email or password is missing", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                identifier: "loginuser"
            });

        expect(response.status).toBe(400);
    });

    it("should return the current user when logged in", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "sessionuser",
                email: "session@example.com",
                password: "Password123!",
                experience: "Intermediate"
            });

        const agent = request.agent(app);

        await agent
            .post("/api/login")
            .send({
                identifier: "sessionuser",
                password: "Password123!"
            });

        const response = await agent.get("/api/me");

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe("session@example.com");
        expect(response.body.user.username).toBe("sessionuser");
        expect(response.body.user.experience).toBe("Intermediate");
        expect(response.body.user.needsUsernameSetup).toBe(false);
    });

    it("should prompt existing users to set up a username", async () => {
        const hashedPassword = await bcrypt.hash("Password123!", 12);

        db.prepare(`
            INSERT INTO users (email, password, experience, xp)
            VALUES (?, ?, ?, 0)
        `).run("existing@example.com", hashedPassword, "Beginner");

        const agent = request.agent(app);

        const loginResponse = await agent
            .post("/api/login")
            .send({
                identifier: "existing@example.com",
                password: "Password123!"
            });

        expect(loginResponse.status).toBe(200);

        const response = await agent.get("/api/me");

        expect(response.status).toBe(200);
        expect(response.body.user.needsUsernameSetup).toBe(true);
    });

    it("should reject access to the current user endpoint when not logged in", async () => {
        const response = await request(app).get("/api/me");

        expect(response.status).toBe(401);
        expect(response.body.error).toBe("Not logged in.");
    });

    it("should invalidate the session after logout", async () => {
        await request(app)
            .post("/api/register")
            .send({
                username: "logoutuser",
                email: "logout@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const agent = request.agent(app);

        await agent
            .post("/api/login")
            .send({
                identifier: "logoutuser",
                password: "Password123!"
            });

        const logoutResponse = await agent.post("/api/logout");

        expect(logoutResponse.status).toBe(200);
        expect(logoutResponse.body.message).toBe("Logged out successfully.");

        const response = await agent.get("/api/me");

        expect(response.status).toBe(401);
    });

});
