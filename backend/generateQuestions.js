/*
 * CyberQuest question generator
 *
 * Pipeline: load a source -> normalise -> generate -> validate
 *           -> store as "pending" -> human review -> approve
 *
 * Sources:
 *   basics  plain-English cybersecurity terms from basics.json        (Beginner)
 *   cvss    recent CVEs from the NIST NVD: "what severity is this score?" (Beginner)
 *   attack  MITRE ATT&CK: "which tactic does this technique belong to?"   (Intermediate)
 *
 * Run from the backend folder (next to database.js and index.js):
 *
 *   node generateQuestions.js --generate --count 5                   all sources
 *   node generateQuestions.js --generate --count 5 --source basics   one source: basics | cvss | attack
 *   node generateQuestions.js --review                               list pending questions, answer ticked
 *   node generateQuestions.js --approve 12,13,14                     make those questions live
 *   node generateQuestions.js --reject 15,16                         keep a record, never serve them
 *   node generateQuestions.js --reject-generator llm,template-describe   retire older generators
 *
 * --count is per generator (basics has two, so --count 5 gives up to 10 basics questions).
 */

const fs = require("fs");
const path = require("path");

const ATTACK_URL =
    "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json";
const ATTACK_CACHE = path.join(__dirname, "data", "enterprise-attack.json");
const BASICS_FILE = path.join(__dirname, "basics.json");
const NVD_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0";

// Loaded lazily so the pure functions below can be tested without a database.
let db;
function getDb() {
    if (!db) db = require("./database");
    return db;
}

/* ---------- Database: add the columns we need (safe to run repeatedly) ---------- */

function ensureColumns() {
    const database = getDb();
    const existing = database
        .prepare("PRAGMA table_info(challenges)")
        .all()
        .map((column) => column.name);

    const wanted = {
        source: "TEXT",
        sourceId: "TEXT",
        generator: "TEXT",
        // Existing questions automatically count as approved.
        status: "TEXT DEFAULT 'approved'"
    };

    for (const [name, type] of Object.entries(wanted)) {
        if (!existing.includes(name)) {
            database.exec(`ALTER TABLE challenges ADD COLUMN ${name} ${type}`);
            console.log(`Added column: ${name}`);
        }
    }
}

/* ---------- Shared helpers ---------- */

function cleanText(text) {
    return text
        .replace(/\(Citation:[^)]*\)/g, "")          // remove citation markers
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")      // markdown links -> link text
        .replace(/<\/?code>/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function firstSentences(text, count) {
    return text.split(/(?<=[.!?])\s+/).slice(0, count).join(" ");
}

function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Options are shuffled so the correct answer is not always in the same place.
// Pass `ordered` to keep a fixed order instead (used for Low/Medium/High/Critical).
function buildQuestion({
    title, source, sourceId, topic, generator,
    scenario, question, correct, distractors, ordered, explanation, difficulty
}) {
    const options = ordered || shuffle([correct, ...distractors]);
    return {
        title,
        scenario,
        question,
        options,
        correctAnswer: options.indexOf(correct),
        explanation,
        difficulty,
        topic: topic || source,
        source,
        sourceId,
        generator
    };
}

/* ---------- Source 1: basics.json (plain-English terms) ---------- */

const BASICS_SOURCE = "CyberQuest basics";

function loadBasics() {
    const terms = JSON.parse(fs.readFileSync(BASICS_FILE, "utf8"));
    return { items: terms.map((entry) => ({ ...entry, sourceId: entry.term })) };
}

// Same category first, so the wrong answers are believable; other categories fill any gap.
function pickOthers(item, all) {
    const others = all.filter((other) => other.term !== item.term);
    const sameCategory = shuffle(others.filter((o) => o.category === item.category));
    const otherCategories = shuffle(others.filter((o) => o.category !== item.category));
    return [...sameCategory, ...otherCategories].slice(0, 3);
}

// "Which term matches this description?"
function termQuestion(item, all) {
    // Skip if the description gives the answer away.
    if (item.definition.toLowerCase().includes(item.term.toLowerCase())) return null;

    return buildQuestion({
        title: "Name the term", // the title is shown in the card header, so it must not reveal the answer
        source: BASICS_SOURCE,
        sourceId: item.sourceId,
        topic: item.category,
        generator: "basics-term",
        scenario: item.definition,
        question: "Which term matches this description?",
        correct: item.term,
        distractors: pickOthers(item, all).map((other) => other.term),
        explanation: `${item.term}: ${item.definition}`,
        difficulty: "Beginner"
    });
}

// "What does this term mean?"
function meaningQuestion(item, all) {
    return buildQuestion({
        title: item.term,
        source: BASICS_SOURCE,
        sourceId: item.sourceId,
        topic: item.category,
        generator: "basics-meaning",
        scenario: `You come across the term "${item.term}" in a security guide.`,
        question: "What does it mean?",
        correct: item.definition,
        distractors: pickOthers(item, all).map((other) => other.definition),
        explanation: `${item.term}: ${item.definition}`,
        difficulty: "Beginner"
    });
}

/* ---------- Source 2: NIST NVD (CVSS severity) ---------- */

const CVSS_LEVELS = ["Low", "Medium", "High", "Critical"];

function cvssSeverity(score) {
    if (score >= 9.0) return "Critical";
    if (score >= 7.0) return "High";
    if (score >= 4.0) return "Medium";
    if (score >= 0.1) return "Low";
    return "None";
}

function normaliseCves(data) {
    return (data.vulnerabilities || [])
        .map(({ cve }) => {
            const metric = cve.metrics?.cvssMetricV31?.[0] || cve.metrics?.cvssMetricV30?.[0];
            const score = metric?.cvssData?.baseScore;
            if (typeof score !== "number") return null;
            return { sourceId: cve.id, score };
        })
        .filter(Boolean);
}

// Fetches CVEs published in the last 30 days (one request, well inside NVD's rate limit).
async function loadRecentCves() {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    const format = (date) => date.toISOString().replace("Z", "");

    const url =
        `${NVD_URL}?pubStartDate=${format(start)}&pubEndDate=${format(end)}&resultsPerPage=100`;

    console.log("Fetching recent CVEs from the NIST NVD...");
    const response = await fetch(url);
    if (!response.ok) throw new Error(`NVD request failed (${response.status})`);

    return { items: normaliseCves(await response.json()) };
}

function cvssQuestion(cve) {
    const correct = cvssSeverity(cve.score);
    if (correct === "None") return null;

    const score = cve.score.toFixed(1);

    return buildQuestion({
        title: cve.sourceId,
        source: "NIST NVD",
        sourceId: cve.sourceId,
        topic: "Vulnerabilities",
        generator: "cvss-severity",
        scenario: `A vulnerability, ${cve.sourceId}, has a CVSS base score of ${score} out of 10.`,
        question: "What severity rating does this score give it?",
        correct,
        ordered: CVSS_LEVELS,
        explanation:
            `CVSS scores of 0.1-3.9 are Low, 4.0-6.9 are Medium, 7.0-8.9 are High and ` +
            `9.0-10.0 are Critical, so ${score} is ${correct}.`,
        difficulty: "Beginner"
    });
}

/* ---------- Source 3: MITRE ATT&CK (tactic questions) ---------- */

async function loadAttack() {
    let data;

    if (fs.existsSync(ATTACK_CACHE)) {
        data = JSON.parse(fs.readFileSync(ATTACK_CACHE, "utf8"));
    } else {
        console.log("Downloading MITRE ATT&CK data (cached after the first run)...");
        const response = await fetch(ATTACK_URL);
        if (!response.ok) throw new Error("MITRE data request failed");

        const text = await response.text();
        fs.mkdirSync(path.dirname(ATTACK_CACHE), { recursive: true });
        fs.writeFileSync(ATTACK_CACHE, text);
        data = JSON.parse(text);
    }

    const { tactics, techniques } = normaliseAttack(data);
    return { tactics, items: techniques.map((t) => ({ ...t, sourceId: t.id })) };
}

function normaliseAttack(data) {
    // Tactic names come from the data itself, so nothing is hardcoded.
    const tactics = {};
    for (const object of data.objects) {
        if (object.type === "x-mitre-tactic" && !object.revoked && !object.x_mitre_deprecated) {
            tactics[object.x_mitre_shortname] = object.name;
        }
    }

    const techniques = data.objects
        .filter(
            (object) =>
                object.type === "attack-pattern" &&
                !object.revoked &&
                !object.x_mitre_deprecated &&
                !object.x_mitre_is_subtechnique
        )
        .map((object) => {
            const ref = object.external_references?.find(
                (item) => item.source_name === "mitre-attack"
            );
            if (!ref || !object.name) return null;

            return {
                id: ref.external_id,
                name: object.name,
                description: cleanText(object.description || ""),
                tactics: (object.kill_chain_phases || [])
                    .filter((phase) => phase.kill_chain_name === "mitre-attack")
                    .map((phase) => phase.phase_name)
            };
        })
        .filter(Boolean);

    return { tactics, techniques };
}

// Only techniques with exactly one tactic are used, so there is a single correct answer.
function tacticQuestion(technique, tacticNames) {
    if (technique.tactics.length !== 1) return null;

    const correct = tacticNames[technique.tactics[0]];
    if (!correct) return null;

    const wrongTactics = Object.entries(tacticNames)
        .filter(([shortName]) => !technique.tactics.includes(shortName))
        .map(([, name]) => name);

    // Only add the description if it is short enough to read easily.
    const detail = firstSentences(technique.description, 1);
    const explanation =
        `${technique.name} (${technique.id}) is part of the ${correct} tactic.` +
        (detail && detail.length <= 250 ? ` ${detail}` : "");

    return buildQuestion({
        title: technique.name,
        source: "MITRE ATT&CK",
        sourceId: technique.id,
        generator: "attack-tactic",
        scenario: `In MITRE ATT&CK, "${technique.name}" is a technique that attackers use.`,
        question: "Which tactic (attacker goal) does it belong to?",
        correct,
        distractors: shuffle(wrongTactics).slice(0, 3),
        explanation,
        difficulty: "Intermediate"
    });
}

/* ---------- Source registry ---------- */

const SOURCES = {
    basics: {
        load: async () => loadBasics(),
        generators: (context) => [
            { name: "basics-term", make: (item) => termQuestion(item, context.items) },
            { name: "basics-meaning", make: (item) => meaningQuestion(item, context.items) }
        ]
    },
    cvss: {
        load: loadRecentCves,
        generators: () => [{ name: "cvss-severity", make: (item) => cvssQuestion(item) }]
    },
    attack: {
        load: loadAttack,
        generators: (context) => [
            { name: "attack-tactic", make: (item) => tacticQuestion(item, context.tactics) }
        ]
    }
};

/* ---------- Automatic validation before anything is stored ---------- */

function validate(q) {
    const errors = [];

    if (!q.scenario || !q.question || !q.explanation) errors.push("missing text");

    if (!Array.isArray(q.options) || q.options.length !== 4) {
        errors.push("needs exactly 4 options");
    } else {
        const unique = new Set(q.options.map((o) => String(o).trim().toLowerCase()));
        if (unique.size !== 4) errors.push("duplicate options");
        if (q.options.some((o) => !String(o).trim())) errors.push("empty option");
    }

    if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer > 3) {
        errors.push("correctAnswer out of range");
    }

    return errors;
}

/* ---------- Generate, review, approve ---------- */

async function generate(count, onlySource) {
    const keys = onlySource ? [onlySource] : Object.keys(SOURCES);

    if (keys.some((key) => !SOURCES[key])) {
        console.error(`Unknown source. Choose from: ${Object.keys(SOURCES).join(", ")}`);
        return;
    }

    const database = getDb();
    const exists = database.prepare(
        "SELECT 1 FROM challenges WHERE sourceId = ? AND generator = ?"
    );
    const insert = database.prepare(`
        INSERT INTO challenges
        (title, scenario, question, options, correctAnswer, explanation,
         difficulty, topic, source, sourceId, generator, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `);

    for (const key of keys) {
        let context;
        try {
            context = await SOURCES[key].load();
        } catch (error) {
            console.warn(`Could not load "${key}": ${error.message}`);
            continue;
        }

        console.log(`Loaded ${context.items.length} item(s) from "${key}".`);

        for (const generator of SOURCES[key].generators(context)) {
            let added = 0;

            for (const item of shuffle(context.items)) {
                if (added >= count) break;
                // Questions that already exist (even rejected ones) are not regenerated.
                if (exists.get(item.sourceId, generator.name)) continue;

                const question = generator.make(item);
                if (!question) continue;

                const errors = validate(question);
                if (errors.length) {
                    console.warn(`  rejected ${item.sourceId} (${generator.name}): ${errors.join(", ")}`);
                    continue;
                }

                insert.run(
                    question.title,
                    question.scenario,
                    question.question,
                    JSON.stringify(question.options),
                    question.correctAnswer,
                    question.explanation,
                    question.difficulty,
                    question.topic,
                    question.source,
                    question.sourceId,
                    question.generator
                );
                added++;
            }

            console.log(`${generator.name}: added ${added} pending question(s)`);
        }
    }

    console.log("Now run:  node generateQuestions.js --review");
}

function review() {
    const rows = getDb()
        .prepare("SELECT * FROM challenges WHERE status = 'pending' ORDER BY id")
        .all();

    if (!rows.length) {
        console.log("No pending questions.");
        return;
    }

    for (const row of rows) {
        console.log(`\n#${row.id} [${row.generator}] ${row.source}: ${row.sourceId} (${row.difficulty})`);
        console.log(row.scenario);
        console.log(row.question);
        JSON.parse(row.options).forEach((option, i) => {
            const mark = i === row.correctAnswer ? "✔" : " ";
            console.log(`  ${mark} ${String.fromCharCode(65 + i)}. ${option}`);
        });
        console.log(`  Why: ${row.explanation}`);
    }

    console.log(`\n${rows.length} pending. Use --approve 1,2,3 or --reject 4,5`);
}

function setStatus(idList, status) {
    const ids = String(idList || "")
        .split(",")
        .map(Number)
        .filter(Number.isInteger);

    if (!ids.length) {
        console.error("Give a comma-separated list of ids, e.g. --approve 12,13");
        return;
    }

    const placeholders = ids.map(() => "?").join(",");
    const result = getDb()
        .prepare(`UPDATE challenges SET status = ? WHERE id IN (${placeholders}) AND status = 'pending'`)
        .run(status, ...ids);

    console.log(`${result.changes} question(s) marked ${status}.`);
}

// Retires every question (pending or already approved) made by the named generators.
function rejectGenerators(nameList) {
    const names = String(nameList || "")
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);

    if (!names.length) {
        console.error("Give generator names, e.g. --reject-generator llm,template-describe");
        return;
    }

    const placeholders = names.map(() => "?").join(",");
    const result = getDb()
        .prepare(`UPDATE challenges SET status = 'rejected' WHERE generator IN (${placeholders}) AND status != 'rejected'`)
        .run(...names);

    console.log(`${result.changes} question(s) from ${names.join(", ")} marked rejected.`);
}

/* ---------- Command line ---------- */

async function main() {
    const args = process.argv.slice(2);
    const has = (name) => args.includes(`--${name}`);
    const value = (name) => {
        const i = args.indexOf(`--${name}`);
        return i !== -1 ? args[i + 1] : undefined;
    };

    ensureColumns();

    if (has("generate")) return generate(Number(value("count")) || 5, value("source"));
    if (has("review")) return review();
    if (has("approve")) return setStatus(value("approve"), "approved");
    if (has("reject")) return setStatus(value("reject"), "rejected");
    if (has("reject-generator")) return rejectGenerators(value("reject-generator"));

    console.log("Usage: see the comment at the top of generateQuestions.js");
}

module.exports = {
    main, cleanText, buildQuestion, validate,
    termQuestion, meaningQuestion,
    cvssSeverity, normaliseCves, cvssQuestion,
    normaliseAttack, tacticQuestion
};

if (require.main === module) {
    main().catch((error) => {
        console.error(error);
        process.exit(1);
    });
}
