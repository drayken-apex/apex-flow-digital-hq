# Yui Sovereign Platform Backlog

This is Yui's own work queue for the period after Lovable is gone. It is ordered:
the highest-priority unfinished task is the next one to take. Yui reads this file
with `repo_read_file` and updates it through a normal reviewed change.

Status values: `OPEN`, `IN_PROGRESS`, `BLOCKED`, `DONE`.

| # | Task | Status | Why it matters |
|---|------|--------|----------------|
| 1 | Complete full independent owner identity and authentication (replace the bootstrap owner token with real accounts, sessions, password/passkey login, role resolution, revocation) | OPEN | The bootstrap token is a single shared secret; it must not remain the permanent identity system |
| 2 | Build self-hosted preview environments behind `PreviewProvider` (start an isolated app instance per change, return a URL, tear it down) | OPEN | Reviewing a change visually is currently impossible |
| 3 | Build `BrowserProvider` browser automation (navigate, act, capture console and network errors) | OPEN | Needed for real end-to-end verification of Yui's own changes |
| 4 | Build visual screenshot inspection on top of preview + browser | OPEN | Lets Yui see what she built instead of guessing |
| 5 | Build the deployment and rollback service (build artifact, release record, health gate, one-command rollback) | OPEN | Approval exists; shipping does not |
| 6 | Complete the Apex self-host production cutover (database, auth, storage, mail, frontend traffic off hosted services) | OPEN | Production still runs on hosted infrastructure |
| 7 | Replace hosted inference with a LocalInferenceProvider (llama.cpp / vLLM / Ollama behind `APEX_INFERENCE_URL`) | OPEN | Reasoning must not depend on anyone else's API |
| 8 | Build self-hosted research and search (crawler, index, citation store) behind `SearchProvider` | OPEN | Research currently requires a third-party API |
| 9 | Repair Prospect Finder around verified evidence only (no invented companies, no invented intent) | OPEN | Truthfulness requirement |
| 10 | Repair Prospect Autopilot on top of the repaired finder | OPEN | Currently unreliable |
| 11 | Build the Apex Physical Infrastructure page from real inventory data | OPEN | Deferred feature, must not be simulated |
| 12 | Add self-hosted image generation behind `ImageGenerationProvider` | OPEN | Hardware-dependent, low priority |
| 13 | Add self-hosted video generation behind `VideoGenerationProvider` | OPEN | Hardware-dependent, low priority |
| 14 | Add voice and speech (STT/TTS) behind the speech providers | OPEN | Interface convenience |
| 15 | Keep improving the Yui Developer Console itself (better diff view, task history, richer activity, editor ergonomics) | OPEN | Yui's own tooling compounds |

## Standing rules for every task above

- Work only inside a registered project, on a change record, in an isolated worktree.
- Never claim a capability is working when its provider is unconfigured.
- Never invent results, numbers, sources, or test output.
- Owner approval is required before anything leaves a worktree; approval is not deployment.
- Secrets are never read, logged, or written into the repository.
