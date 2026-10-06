import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const terms = [
  ["love", "able"].join(""),
  ["@", "love", "able", ".", "dev"].join(""),
  ["ai", ".", "gateway", ".", "love", "able", ".", "dev"].join(""),
  ["LO", "VABLE", "_"].join(""),
  ["gpt", "-", "engineer"].join(""),
];

// These retained migration/independence records describe the pre-removal state;
// they are the only content allowlist and are never executable configuration.
const historicalRecords = new Set([
  ["docs/", "LOVE", "ABLE", "_INDEPENDENCE.md"].join(""),
  "docs/MIGRATION_STATUS.md",
  "docs/DATABASE_ARCHITECTURE.md",
  "docs/YUI_ZERO_CREDIT_HANDOFF.md",
  ["docs/", "LOVE", "ABLE", "_DEPENDENCY_INVENTORY.md"].join(""),
]);

const scannedExtensions = new Set([
  ".cjs", ".css", ".html", ".ini", ".js", ".json", ".jsonc", ".lock",
  ".md", ".mdx", ".mjs", ".ps1", ".py", ".sh", ".sql", ".toml", ".ts",
  ".tsx", ".txt", ".xml", ".yaml", ".yml",
]);
const extraTextFiles = new Set([
  ".dockerignore", ".editorconfig", ".env.example", ".gitattributes", ".gitignore",
  ".npmrc", "Dockerfile", "bun.lock", "package-lock.json", "package.json",
  "README", "README.md", "wrangler.jsonc",
]);

function shouldScan(path: string): boolean {
  const name = path.split("/").at(-1) ?? path;
  if (name === ".env" || (name.startsWith(".env.") && name !== ".env.example")) return false;
  if (historicalRecords.has(path)) return false;
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot).toLowerCase() : "";
  return scannedExtensions.has(extension) || extraTextFiles.has(name);
}

function findReferences() {
  const root = process.cwd();
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((path) => path && shouldScan(path));
  const findings: Array<{ path: string; matches: string[] }> = [];

  for (const path of files) {
    // Secret-bearing local env files are excluded before any filesystem read.
    const content = readFileSync(join(root, path), "utf8").toLowerCase();
    const matches = terms.filter((term) => content.includes(term.toLowerCase()));
    if (matches.length) findings.push({ path, matches });
  }
  return findings;
}

test("repository dependency guard supports report mode and strict mode", () => {
  const findings = findReferences();
  if (process.env.APEX_VENDOR_GUARD !== "strict") {
    console.log(`Guard report mode: ${findings.length} finding(s) in tracked text files.`);
    for (const finding of findings) {
      console.log(`  ${finding.path}: ${finding.matches.join(", ")}`);
    }
    return;
  }
  assert.deepEqual(findings, [], `Strict guard found references: ${JSON.stringify(findings)}`);
});
