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

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});