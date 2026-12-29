#!/usr/bin/env node
/*
 * Promote a standout submission from the public Open Wall repo
 * (andreyrisukhin/10-year-remake) into _data/remake_picks.yml.
 *
 * Usage:
 *   node bin/promote-remake.mjs <issue-number> --note "Why this remake stood out"
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const issueNum = args[0];
const noteIdx = args.indexOf("--note");
const note = noteIdx >= 0 ? args[noteIdx + 1] || "" : "";
const repo = process.env.REMAKE_REPO || "andreyrisukhin/10-year-remake";

if (!issueNum || !/^\d+$/.test(issueNum)) {
  console.error('Usage: node bin/promote-remake.mjs <issue-number> --note "Why I picked it"');
  process.exit(2);
}

const raw = execFileSync("gh", ["issue", "view", issueNum, "--repo", repo, "--json", "number,title,body,author,url"], { encoding: "utf8" });
const issue = JSON.parse(raw);

function extractSection(body, heading) {
  const re = new RegExp(`###\\s+${heading}\\s*\\r?\\n+([\\s\\S]*?)(?=\\r?\\n###\\s+|$)`, "i");
  const m = (body || "").match(re);
  if (!m) return "";
  const val = m[1].trim();
  return val === "_No response_" ? "" : val;
}

const title = extractSection(issue.body, "Project title") || issue.title;
const originalYear = extractSection(issue.body, "Original year") || "2016";
const category = (extractSection(issue.body, "Category") || "algorithms").toLowerCase();
const thenText = extractSection(issue.body, "Then \\(what the old project was\\)");
const nowText = extractSection(issue.body, "Now \\(how you pushed it 100x further with AI\\)");
const demoUrl = extractSection(issue.body, "Live demo or video URL");
const repoUrl = extractSection(issue.body, "Source repo URL");

function yamlScalar(s) {
  return JSON.stringify(
    String(s || "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

const entry = [
  `  - title: ${yamlScalar(title)}`,
  `    author: ${yamlScalar(issue.author?.name || issue.author?.login || "Builder")}`,
  `    handle: ${yamlScalar(issue.author?.login || "")}`,
  `    author_url: ${yamlScalar(issue.author?.login ? `https://github.com/${issue.author.login}` : "")}`,
  `    original_year: ${yamlScalar(originalYear)}`,
  `    category: ${yamlScalar(category)}`,
  `    then: ${yamlScalar(thenText)}`,
  `    now: ${yamlScalar(nowText)}`,
  `    demo_url: ${yamlScalar(demoUrl)}`,
  `    repo_url: ${yamlScalar(repoUrl)}`,
  `    note: ${yamlScalar(note)}`,
  `    source_issue: ${yamlScalar(issue.url)}`,
].join("\n");

const dataFile = path.join(__dirname, "..", "_data", "remake_picks.yml");
let content = fs.readFileSync(dataFile, "utf8");
if (content.includes("picks: []")) {
  content = content.replace("picks: []", `picks:\n${entry}\n`);
} else {
  content = `${content.trimEnd()}\n\n${entry}\n`;
}
fs.writeFileSync(dataFile, content, "utf8");
console.log(`Promoted issue #${issueNum} (${title}) into _data/remake_picks.yml`);
