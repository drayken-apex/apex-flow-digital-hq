// Owner-initiated bootstrapping of versioned, non-secret engineering knowledge.
// This seeds *general YSAI operation knowledge*, not the owner's private
// business files and not a model's fixed weights. Run after DB migrations.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { remember } from "../src/yui/runtime.js";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const approvedFiles = [
  "docs/YUI_BACKLOG.md",
  "docs/YUI_DEVELOPER.md",
  "docs/YSAI_DESKTOP_LOCAL_SETUP.md",
  "docs/PROVIDER_ABSTRACTIONS.md",
  "docs/YSAI_INTELLIGENCE.md",
  "docs/YSAI_PLATFORM_ARCHITECTURE.md",
];
const maxFileBytes = 45_000;
const maxChunk = 1800;

function chunks(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  const output: string[] = [];
  for (let pos = 0; pos < clean.length; pos += maxChunk) output.push(clean.slice(pos, pos + maxChunk));
  return output;
}
async function main() {
  let inserted = 0;
  for (const relative of approvedFiles) {
    const bytes = await readFile(path.resolve(repo, relative));
    if (bytes.length > maxFileBytes) throw new Error("Refused oversized knowledge source: " + relative);
    const text = bytes.toString("utf8");
    if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) throw new Error("Secret-like key content in " + relative);
    const pieces = chunks(text);
    for (const [i, piece] of pieces.entries()) {
      const result = await remember({
        kind: "code_knowledge",
        subject: "YSAI engineering source: " + relative + " section " + (i + 1),
        content: piece,
        source: "repo-doc:" + relative,
        confidence: 0.95,
        importance: 0.65,
      });
      if (result.stored) inserted++;
    }
    console.log(JSON.stringify({ file: relative, chunks: pieces.length }));
  }
  console.log(JSON.stringify({ seeded: inserted, sourceFiles: approvedFiles.length }));
}
void main().catch((e) => {
  console.error("Knowledge seeding failed: " + (e instanceof Error ? e.message : String(e)));
  process.exitCode = 1;
});
