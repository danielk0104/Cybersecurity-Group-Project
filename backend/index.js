const express = require("express");
const cors = require("cors");
const db = require("./database");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
//Will edit later, this should be for the learning hub - Nadine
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
    res.status(500).json({ error: "Could not load challenges" });
  }
});

// Check a submitted answer
app.post("/api/challenges/:id/answer", (req, res) => {
  const id = Number(req.params.id);
  const { answerIndex } = req.body;

  if (!Number.isInteger(id) || id < 1 ||
      !Number.isInteger(answerIndex) || answerIndex < 0) {
    return res.status(400).json({ error: "Invalid challenge ID or answer" });
  }

  const challenge = db.prepare(`
    SELECT correctAnswer, explanation, options
    FROM challenges
    WHERE id = ?
  `).get(id);

  if (!challenge) {
    return res.status(404).json({ error: "Challenge not found" });
  }

  if (answerIndex >= JSON.parse(challenge.options).length) {
    return res.status(400).json({ error: "Answer option does not exist" });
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
          )?.url || "https://attack.mitre.org/",
      }));

    res.json(techniques);
  } catch (error) {
    console.error("MITRE API error:", error.message);
    res.status(502).json({ error: "Could not load MITRE ATT&CK data." });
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
        url: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
      };
    });

    res.json(vulnerabilities);
  } catch (error) {
    console.error("NVD API error:", error.message);
    res.status(502).json({
      error: "Could not load NIST vulnerability data. Please try again.",
    });
  }
});


app.get("/api/challenges/generated", async (req, res) => {
  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
    );

    if (!response.ok) throw new Error("MITRE request failed");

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
        `A possible "${technique.name}" technique has been detected. What should the analyst do?`,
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
          "Immediately delete all system logs.",
        ],
        answerIndex: 0,
        explanation:
          `${technique.description?.slice(0, 350) || technique.name} ` +
          "Investigate the evidence and follow incident response procedures.",
        reference: ref.external_id,
        url: `https://attack.mitre.org/techniques/${ref.external_id.replace(".", "/")}/`,
      };
    });

    res.json(questions);
  } catch (error) {
    console.error("Generated challenges error:", error.message);
    res.status(502).json({
      error: "Could not generate challenges from MITRE ATT&CK data.",
    });
  }
});


app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});