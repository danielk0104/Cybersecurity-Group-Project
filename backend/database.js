const Database = require("better-sqlite3");
const path = require("path");

// Keeps unit testing separate from the main database - Nadine
const dbName =
    process.env.NODE_ENV === "test"
        ? "cyberquest.test.db"
        : "cyberquest.db";

const db = new Database(path.join(__dirname, dbName));  

// SQLite doesn't enable foreign keys by default
db.pragma("foreign_keys = ON");

// Main tables
db.exec(`
    CREATE TABLE IF NOT EXISTS vulnerabilities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cveId TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        vendorProject TEXT,
        product TEXT,
        vulnerabilityName TEXT,
        dateAdded TEXT,
        shortDescription TEXT,
        requiredAction TEXT,
        dateDue TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS challenges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        scenario TEXT NOT NULL,
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        correctAnswer INTEGER NOT NULL,
        explanation TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        topic TEXT NOT NULL,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);


// Columns used by the question generator and the approval workflow
const challengeColumns = db.prepare("PRAGMA table_info(challenges)").all();

const addChallengeColumn = (name, definition) => {
    if (!challengeColumns.some((column) => column.name === name)) {
        db.exec(`ALTER TABLE challenges ADD COLUMN ${name} ${definition}`);
    }
};

addChallengeColumn("source", "TEXT");
addChallengeColumn("sourceId", "TEXT");
addChallengeColumn("generator", "TEXT");
addChallengeColumn("status", "TEXT DEFAULT 'approved'");


// Add sample challenges only when the table is empty
const challengeCount = db
    .prepare("SELECT COUNT(*) AS count FROM challenges")
    .get().count;

if (challengeCount === 0) {
    const insertChallenge = db.prepare(`
        INSERT INTO challenges
        (title, scenario, question, options, correctAnswer,
         explanation, difficulty, topic)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const sampleChallenges = [
        {
            title: "The Suspicious Email",
            scenario: "An employee receives an email claiming their account will be closed unless they click a link immediately.",
            question: "What should the employee do first?",
            options: [
                "Click the link immediately",
                "Reply with their password",
                "Verify the email through an official channel",
                "Forward it to all colleagues"
            ],
            correctAnswer: 2,
            explanation: "Urgent messages demanding action may be phishing. Verify the sender through an official channel.",
            difficulty: "Beginner",
            topic: "Phishing"
        },
        {
            title: "The Reused Password",
            scenario: "A team member uses the same password for their gaming account and work account.",
            question: "What is the biggest risk?",
            options: [
                "Their computer becomes slower",
                "A breach of one account could expose the other",
                "Their screen resolution changes",
                "Their internet connection stops"
            ],
            correctAnswer: 1,
            explanation: "Password reuse allows attackers to try stolen credentials on other services.",
            difficulty: "Beginner",
            topic: "Password Security"
        },
        {
            title: "The Unknown USB",
            scenario: "Someone finds an unlabelled USB drive in the office car park.",
            question: "What is the safest response?",
            options: [
                "Plug it into a work computer",
                "Open every file on it",
                "Give it to the appropriate IT or security team",
                "Take it home and test it"
            ],
            correctAnswer: 2,
            explanation: "Unknown USB devices may contain malicious software. Report the device to the security team.",
            difficulty: "Beginner",
            topic: "Malware"
        }
    ];

    const seedChallenges = db.transaction((challenges) => {
        for (const challenge of challenges) {
            insertChallenge.run(
                challenge.title,
                challenge.scenario,
                challenge.question,
                JSON.stringify(challenge.options),
                challenge.correctAnswer,
                challenge.explanation,
                challenge.difficulty,
                challenge.topic
            );
        }
    });

    seedChallenges(sampleChallenges);
}

// The user accounts table for login and registration - Nadine
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        experience TEXT,
        xp INTEGER NOT NULL DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// Add username and XP columns to existing user databases if they do not exist
const userColumns = db.prepare("PRAGMA table_info(users)").all();

if (!userColumns.some((column) => column.name === "username")) {
    db.exec("ALTER TABLE users ADD COLUMN username TEXT");
}

if (!userColumns.some((column) => column.name === "xp")) {
    db.exec("ALTER TABLE users ADD COLUMN xp INTEGER NOT NULL DEFAULT 0");
}

// Ensure usernames are unique, ignoring differences in capitalisation
db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username
    ON users(username COLLATE NOCASE)
`);

// Table to store password reset tokens - Nadine
db.exec(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        tokenHash TEXT UNIQUE NOT NULL,
        expiresAt TEXT NOT NULL,
        usedAt TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

db.exec(`
    CREATE INDEX IF NOT EXISTS idx_password_reset_token_hash
    ON password_reset_tokens(tokenHash)
`);

// Table to track each user's lesson and challenge progress - Nadine
db.exec(`
    CREATE TABLE IF NOT EXISTS user_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        difficulty TEXT NOT NULL,
        lessonCompleted INTEGER DEFAULT 0,
        challengeCompleted INTEGER DEFAULT 0,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(userId, difficulty),
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// This will track which individual lessons each user has completed
db.exec(`
    CREATE TABLE IF NOT EXISTS user_lesson_completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        lessonId TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        completedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(userId, lessonId),
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// This will track which interactive scenarios each user has completed
db.exec(`
    CREATE TABLE IF NOT EXISTS user_scenario_completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        difficulty TEXT NOT NULL,
        completedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(userId, difficulty),
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// This is to track which challenge question each user has answered correctly - Nadine
db.exec(`
    CREATE TABLE IF NOT EXISTS user_challenge_answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        challengeId TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        isCorrect INTEGER DEFAULT 0,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(userId, challengeId),
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// This will save each user's Gemini lesson quiz progress so that the challenge pages open up - Nadine
db.exec(`
    CREATE TABLE IF NOT EXISTS user_lesson_quiz_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        lessonId INTEGER NOT NULL,
        questions TEXT NOT NULL,
        selectedAnswers TEXT DEFAULT '{}',
        checkedAnswers TEXT DEFAULT '{}',
        score INTEGER DEFAULT 0,
        completed INTEGER DEFAULT 0,
        passed INTEGER DEFAULT 0,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(userId, lessonId),
        FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

console.log("CyberQuest database is ready!");

module.exports = db;
