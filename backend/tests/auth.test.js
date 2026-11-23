
const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../index");
const db = require("../database");

describe("CyberQuest Registration API", () => {

    // Clear test users before each test
    beforeEach(() => {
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
                email: "test@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe("Account created successfully!");
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.experience).toBe("Beginner");
    });

    it("should reject registration with an invalid email", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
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
                email: "test@example.com",
                password: "weak",
                experience: "Beginner"
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toContain("Password must be");
    });

    it("should reject duplicate email addresses", async () => {
        const user = {
            email: "test@example.com",
            password: "Password123!",
            experience: "Beginner"
        };

        await request(app)
            .post("/api/register")
            .send(user);

        const response = await request(app)
            .post("/api/register")
            .send(user);

        expect(response.status).toBe(409);
        expect(response.body.error).toBe("An account with this email already exists.");
    });

    it("should store passwords as hashes instead of plain text", async () => {
        await request(app)
            .post("/api/register")
            .send({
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


    it("should log in with the correct password", async () => {
        await request(app)
            .post("/api/register")
            .send({
                email: "login@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/login")
            .send({
                email: "login@example.com",
                password: "Password123!"
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Login successful!");
        expect(response.body.user.email).toBe("login@example.com");
    });

    it("should reject an incorrect password", async () => {
        await request(app)
            .post("/api/register")
            .send({
                email: "login@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const response = await request(app)
            .post("/api/login")
            .send({
                email: "login@example.com",
                password: "WrongPassword123!"
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe("Invalid email or password.");
    });

    it("should reject login for an account that does not exist", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                email: "unknown@example.com",
                password: "Password123!"
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe("Invalid email or password.");
    });

    it("should reject login when email or password is missing", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                email: "login@example.com"
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Email and password are required.");
    });

    it("should return the current user when logged in", async () => {
        await request(app)
            .post("/api/register")
            .send({
                email: "session@example.com",
                password: "Password123!",
                experience: "Intermediate"
            });

        const agent = request.agent(app);

        await agent
            .post("/api/login")
            .send({
                email: "session@example.com",
                password: "Password123!"
            });

        const response = await agent.get("/api/me");

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe("session@example.com");
        expect(response.body.user.experience).toBe("Intermediate");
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
                email: "logout@example.com",
                password: "Password123!",
                experience: "Beginner"
            });

        const agent = request.agent(app);

        await agent
            .post("/api/login")
            .send({
                email: "logout@example.com",
                password: "Password123!"
            });

        const logoutResponse = await agent.post("/api/logout");

        expect(logoutResponse.status).toBe(200);
        expect(logoutResponse.body.message).toBe("Logged out successfully.");

        const response = await agent.get("/api/me");

        expect(response.status).toBe(401);
    });

});
