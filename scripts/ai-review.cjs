const { execSync } = require("child_process");
const { Octokit } = require("@octokit/rest");
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

const [owner, repo] = process.env.GITHUB_REPOSITORY.split("/");
const pull_number = Number(process.env.PR_NUMBER);

function getDiff() {
  return execSync(
    `git diff --unified=0 ${process.env.BASE_SHA} ${process.env.HEAD_SHA}`,
    { encoding: "utf8", maxBuffer: 1024 * 1024 * 10 }
  );
}

async function reviewCode(diff) {
  const prompt = `
You are a senior software engineer reviewing a GitHub pull request.

Review only the changed code from this git diff.

Focus on:
- Security vulnerabilities
- Bugs
- Performance issues
- Missing error handling
- Edge cases
- Code readability
- Missing tests

For each issue, provide:
1. Severity: Critical / High / Medium / Low
2. File or area
3. Problem
4. Why it matters
5. Suggested fix

Important rules:
- Do not invent issues.
- Do not comment on unchanged code.
- Do not comment on formatting unless it affects readability.
- If no major issues exist, say: "No major issues found."

Git diff:
${diff}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text || "No review generated.";
}

async function postComment(review) {
  await octokit.issues.createComment({
    owner,
    repo,
    issue_number: pull_number,
    body: `## 🤖 Gemini AI Code Review\n\n${review}`,
  });
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Add it in GitHub Actions secrets.");
  }

  const diff = getDiff();

  if (!diff.trim()) {
    console.log("No code changes found.");
    return;
  }

  const review = await reviewCode(diff);
  await postComment(review);

  console.log("Gemini review posted successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});