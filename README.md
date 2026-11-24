# Cybersecurity-Group-Project
A gamified cybersecurity quiz app to help people 'buy in' to cybersecurity best practises.

## Setup (React)
If you're setting this up for the first time, type `npm install` into the terminal to install the dependencies. Then type `npm run dev` to start up the web app.

## Setup (database)
To set up the database, open a separate terminal to the one running the React app and type `npm install`. Then type `node index.js` to run it.

## Enable Scripting
Use this command to enable scripting: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process`

## Adding quiz questions

Quiz questions can be generated from MITRE ATT&CK, the NIST NVD and `basics.json`.
Generated questions are saved as **pending** and only appear in the app once approved.

Run these from the `backend` folder. You need an internet connection for the `cvss` and `attack` sources.

## Steps

1. Generate questions:
   ```bash
   node generateQuestions.js --generate --count 5
   ```
   Use `--source basics`, `--source cvss` or `--source attack` for one source only.
   `--count` is per generator.

2. Review them. The correct answer is marked with a tick:
   ```bash
   node generateQuestions.js --review
   ```
   Check each question for accuracy and wording before approving.

3. Approve or reject by id:
   ```bash
   node generateQuestions.js --approve 12,13,14
   node generateQuestions.js --reject 15,16
   ```

4. Approved questions appear in the app straight away. No restart is needed.

### Notes

- To add static terms, add an entry to `basics.json` with a `term`, `definition` and `category`.
- The MITRE ATT&CK download is cached in `data/`. Delete `data/enterprise-attack.json` to refresh it.
- Questions that already exist are not regenerated, even if they were rejected.
- To retire a generator, run `node generateQuestions.js --reject-generator <name>`.
  Don't do this for questions users have already answered, otherwise it will break the logic
- reviewing questions is all in terminal, can add a UI for this if theres time