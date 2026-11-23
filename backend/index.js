
const express = require("express");

const cors = require("cors");

const bcrypt = require("bcrypt");

const cookieParser = require("cookie-parser");

const db = require("./database");

const app = express();

const PORT = 5000;

//Creates HTTP-only session cookies, temporary sessions, cleared when backend restarts

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(express.json());

app.use(cookieParser());

const crypto = require("crypto");

// Temporary in-memory sessions for local development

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

    const cookies = (req.headers.cookie || "").split(";");

    const sessionCookie = cookies
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith("cyberquest_session="));

    if (!sessionCookie) return null;

    const token = sessionCookie.split("=")[1];

    const session = sessions.get(token);

    if (!session || session.expires < Date.now()) {
        sessions.delete(token);
        return null;
    }

    return session;
}


const lessons = [

    {
        id: 1,
        title: "Phishing",
        difficulty: "Beginner",
        description:
            "Learn how to identify suspicious emails, links and messages."
    },

    {
        id: 2,
        title: "Password Security",
        difficulty: "Beginner",
        description:
            "Learn how to create strong passwords and use multi-factor authentication."
    },

    {
        id: 3,
        title: "Malware",
        difficulty: "Intermediate",
        description:
            "Understand malicious software and how to protect your devices."
    }

];

// Our first API endpoint

app.get("/api/health", (req, res) => {

    res.json({
        status: "success",
        message: "Cybersecurity API is running!"
    });

});

app.get("/api/lessons", (req, res) => {

    res.json(lessons);

});

// Get all challenges without revealing the answers

app.get("/api/challenges", (req, res) => {

    try {

        const challenges = db.prepare(`
            SELECT id, title, scenario, question, options, difficulty, topic
            FROM challenges
            ORDER BY id
        `).all();

        res.json(challenges.map((challenge) => ({
            ...challenge,
            options: JSON.parse(challenge.options)
        })));

    } catch (error) {

        console.error(error);

        res.status(500).json({
            error: "Could not load challenges"
        });

    }

});

// Check a submitted answer

app.post("/api/challenges/:id/answer", (req, res) => {

    const id = Number(req.params.id);

    const { answerIndex } = req.body;

    if (
        !Number.isInteger(id) ||
        id < 1 ||
        !Number.isInteger(answerIndex) ||
        answerIndex < 0
    ) {

        return res.status(400).json({
            error: "Invalid challenge ID or answer"
        });

    }

    const challenge = db.prepare(`
        SELECT correctAnswer, explanation, options
        FROM challenges
        WHERE id = ?
    `).get(id);

    if (!challenge) {

        return res.status(404).json({
            error: "Challenge not found"
        });

    }

    if (answerIndex >= JSON.parse(challenge.options).length) {

        return res.status(400).json({
            error: "Answer option does not exist"
        });

    }

    res.json({
        correct: answerIndex === challenge.correctAnswer,
        explanation: challenge.explanation
    });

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

        const techniques = data.objects
            .filter(
                (item) =>
                    item.type === "attack-pattern" &&
                    !item.revoked &&
                    !item.deprecated
            )
            .slice(0, Math.min(Number(req.query.limit) || 5, 10))
            .map((item) => ({

                name: item.name,

                description: item.description || "No description available.",

                id:
                    item.external_references?.find(
                        (ref) => ref.source_name === "mitre-attack"
                    )?.external_id || "N/A",

                url:
                    item.external_references?.find(
                        (ref) => ref.source_name === "mitre-attack"
                    )?.url || "https://attack.mitre.org/"

            }));

        res.json(techniques);

    } catch (error) {

        console.error("MITRE API error:", error.message);

        res.status(502).json({
            error: "Could not load MITRE ATT&CK data."
        });

    }

});

// Recent vulnerabilities from the NIST NVD - Nadine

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

            const description =
                cve.descriptions?.find((item) => item.lang === "en")?.value ||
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


app.get("/api/challenges/generated", async (req, res) => {

    try {

        const response = await fetch(
            "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
        );

        if (!response.ok) {
            throw new Error("MITRE request failed");
        }

        const data = await response.json();

        const techniques = data.objects
            .filter(
                (item) =>
                    item.type === "attack-pattern" &&
                    !item.revoked &&
                    !item.x_mitre_deprecated &&
                    item.name &&
                    item.external_references?.some(
                        (ref) => ref.source_name === "mitre-attack"
                    )
            )
            .slice(0, 10);

        const questions = techniques.slice(0, 5).map((technique, index) => {

            const ref = technique.external_references.find(
                (item) => item.source_name === "mitre-attack"
            );

            const scenarios = [

                `A security analyst discovers suspicious activity involving "${technique.name}". What is the best first step?`,

                `An organisation wants to defend against "${technique.name}". What should its security team do?`,

                `During an investigation, a team identifies possible use of "${technique.name}". What should they do next?`,

                `A security team is reviewing the MITRE ATT&CK technique "${technique.name}". Which action is most appropriate?`,

                `A possible "${technique.name}" technique has been detected. What should the analyst do?`

            ];

            return {

                id: `mitre-${ref.external_id}`,

                title: technique.name,

                topic: "MITRE ATT&CK",

                difficulty: "Intermediate",

                scenario: scenarios[index],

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

                reference: ref.external_id,

                url: `https://attack.mitre.org/techniques/${ref.external_id.replace(".", "/")}/`

            };

        });

        res.json(questions);

    } catch (error) {

        console.error("Generated challenges error:", error.message);

        res.status(502).json({
            error: "Could not generate challenges from MITRE ATT&CK data."
        });

    }

});



  // REGISTER NEW USER

app.post("/api/register", async (req, res) => {
    try {
        const { email, password, experience } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Email and password are required."
            });
        }

        const normalisedEmail = email.trim().toLowerCase();

        // Check basic email format
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalisedEmail)) {
            return res.status(400).json({
                error: "Please enter a valid email address."
            });
        }

        // Check password requirements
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

        // Check that the selected experience level is valid - Nadine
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

        const existingUser = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(normalisedEmail);

        if (existingUser) {
            return res.status(409).json({
                error: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = db.prepare(`
            INSERT INTO users (email, password, experience)
            VALUES (?, ?, ?)
        `).run(
            normalisedEmail,
            passwordHash,
            userExperience
        );

        createSession(result.lastInsertRowid, res);

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: result.lastInsertRowid,
                email: normalisedEmail,
                experience: userExperience
            }
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            error: "Could not create account."
        });
    }
});


// LOGIN EXISTING USER

app.post("/api/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {

            return res.status(400).json({
                error: "Email and password are required."
            });

        }

        const normalisedEmail = email.trim().toLowerCase();

        const user = db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(normalisedEmail);

        if (!user) {

            return res.status(401).json({
                error: "Invalid email or password."
            });

        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {

            return res.status(401).json({
                error: "Invalid email or password."
            });

        }

        createSession(user.id, res);

        res.json({

            message: "Login successful!",

            user: {
                id: user.id,
                email: user.email,
                experience: user.experience
            }

        });

    } catch (error) {

        console.error("Login error:", error);

        res.status(500).json({
            error: "Login failed."
        });

    }

});


/* FORGOT PASSWORD
   For local development, the reset link is printed in the backend terminal.
   No email service is required for this demonstration.
*/

app.post("/api/forgot-password", (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                error: "Please enter your email address."
            });
        }

        const normalisedEmail = email.trim().toLowerCase();

        // Use the same response whether the account exists or not.
        const message =
            "If an account exists with that email, a password reset link has been generated.";

        const user = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(normalisedEmail);

        if (user) {
            // Generate a random, single-use reset token.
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

            // Remove old reset tokens for this user.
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


/* RESET PASSWORD */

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

        // Apply the same password rules as registration.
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

        // Hash the submitted token before looking it up.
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

        // Hash the new password before updating the account.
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


// CHECK CURRENT USER

app.get("/api/me", (req, res) => {

    const session = getSession(req);

    if (!session) {

        return res.status(401).json({
            error: "Not logged in."
        });

    }

    const user = db.prepare(`
        SELECT id, email, experience
        FROM users
        WHERE id = ?
    `).get(session.userId);

    if (!user) {

        return res.status(401).json({
            error: "User not found."
        });

    }

    res.json({ user });

});


// LOGOUT

app.post("/api/logout", (req, res) => {

    const session = getSession(req);

    if (session) {

        const token = (req.headers.cookie || "")
            .split(";")
            .map(cookie => cookie.trim())
            .find(cookie => cookie.startsWith("cyberquest_session="))
            ?.split("=")[1];

        if (token) sessions.delete(token);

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

//Start the server only when running the backend directly - for unit testing
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`API running at http://localhost:${PORT}`);
    });
}

// Export the app so it can be tested with Jest and Supertest
module.exports = app;
