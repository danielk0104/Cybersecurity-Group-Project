
const Database = require("better-sqlite3");
const path = require("path");

// The database file inside the backend folder - Nadine
const db = new Database(path.join(__dirname, "cyberquest.db"));

// Table to store cybersecurity vulnerabilities - Nadine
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

console.log("CyberQuest database is ready!");

module.exports = db;
