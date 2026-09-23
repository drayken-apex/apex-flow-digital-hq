# Yui Developer — repository intelligence platform

Status of this document: it describes what is **built and tested**, and names
what is **not built yet**. Nothing below is aspirational unless it says so.

Yui Developer is a general platform, not an Apex feature. Apex Flow Solutions is
simply the first repository the owner authorises. Every project-specific fact —
where the working copy lives, which commands run it, which paths may be written,
which paths are off limits — is registry data, never code.

## 1. Project / repository registry

Tables (`apex-core/sql/003_developer_registry.sql`, applied to the live
database):

`public.apex_projects`

| field | purpose |
| --- | --- |
| `slug`, `name` | identity |
| `repository_path` | absolute path of the working copy on the machine running the runtime |
| `git_remote`, `default_branch` | git identity |
| `languages`, `frameworks`, `package_manager`, `database_type` | project shape |
| `allowed_write_paths` | repository-relative paths that may ever be written. Empty means nothing is writable |
| `protected_paths` | repository-relative paths refused **even for reading** (secrets, dependency trees) |
| `development_commands`, `test_commands`, `build_commands` | how this project runs, tests and builds |
| `preview_configuration`, `deployment_configuration` | preview/deploy settings, per project |
| `authorization_policy` | highest permission level Yui may reach on this repository |
| `infrastructure_relationships`, `project_knowledge` | what this project runs on, and durable notes |

`public.apex_developer_actions` — one row per developer tool invocation:
project, tool, permission level, arguments, success, evidence grade, failure
reason, actor. A developer action with no audit row did not happen as far as the
platform is concerned. If the audit write itself fails, it is logged as an error
rather than swallowed.

## 2. Repository tools (implemented, read-only)

All registered in the single Yui tool registry, so they carry the same
permission ladder and the same evidence grading as the business tools.

| tool | permission | returns |
| --- | --- | --- |
| `repo_register` | `OWNER_ONLY` | registers/updates an authorised repository |
| `repo_list` | `READ` | every authorised repository |
| `repo_status` | `READ` | branch, HEAD commit, uncommitted files |
| `repo_tree` | `READ` | files and directories, build output excluded |
| `repo_search` | `READ` | file + line + text matches |
| `repo_read_file` | `READ` | whole file, truncation flagged |
| `repo_read_range` | `READ` | a specific line range |
| `repo_find_definition` | `READ` | candidate declarations, graded `OBSERVATION` |

Safety properties, each covered by a test in `apex-core/test/developer.test.ts`:

- Paths are resolved and then re-checked to be inside `repository_path`; `..`
  traversal is refused with `RepoAccessError`.
- `protected_paths` are refused for reading (`.env`, `node_modules`, …).
- Write permission is computed **only** from `allowed_write_paths`. No tool
  currently writes; the check exists so the first write tool cannot be added
  without it.
- There is **no shell access**. `git` is invoked through `execFile` with a fixed
  argument list, a timeout and a buffer cap. The model never supplies a command
  line.
- Search and reads are bounded (file size, match count, tree size) and report
  truncation instead of silently returning a partial answer as complete.
- `repo_find_definition` is syntactic and says so in its own payload, so a
  candidate is never presented as a verified definition.

## 3. API surface

| route | notes |
| --- | --- |
| `GET /projects` | registry list |
| `GET /projects/:slug` | one project, 404 when not registered |
| `POST /projects` | owner account only |
| `GET /yui/developer` | tool catalogue + authorised projects |
| `GET /yui/developer/actions` | audit trail |
| `POST /yui/developer/:tool` | run a tool; `OWNER_ONLY` tools require the owner |

Owner identity comes from `APEX_OWNER_EMAIL` matched against the verified token —
not from a client-supplied claim.

## 4. Registering the first repository

```bash
curl -X POST https://<core-host>/projects \
  -H "Authorization: Bearer <owner token>" -H 'content-type: application/json' \
  -d '{
    "slug": "apex-flow",
    "name": "Apex Flow Solutions",
    "repositoryPath": "/srv/apex/repo",
    "gitRemote": "git@github.com:<org>/apex.git",
    "defaultBranch": "main",
    "languages": ["typescript"],
    "frameworks": ["tanstack-start", "hono"],
    "packageManager": "bun",
    "databaseType": "postgres",
    "allowedWritePaths": ["src", "apex-core/src", "docs"],
    "protectedPaths": [".env", ".env.local", "node_modules", "supabase/.temp"],
    "developmentCommands": ["bun run dev"],
    "testCommands": ["bun test", "npm --prefix apex-core test"],
    "buildCommands": ["bun run build"],
    "authorizationPolicy": "ANALYZE"
  }'
```

The registry is intentionally empty until the owner registers a repository on the
machine that holds the working copy. Until then every repository tool answers
`project_not_registered` with grade `UNKNOWN` — it does not guess a path.

## 5. Not built yet (do not present these as working)

- writing files, creating branches or worktrees
- installing dependencies, running lint / typecheck / tests / builds
- preview startup, browser automation, screenshots, console/network capture
- diff presentation, approval workflow, deployment, rollback
- evaluation harness and regression detection

These are the next increments of the same subsystem. `/yui/builder` answers 501
with status `PLACEHOLDER` until the sandbox runner exists.

## 6. Verification

`cd apex-core && npm test` — 16 tests pass, including the escape-refusal,
protected-path, bounded-search and unknown-tool cases above. `npx tsc --noEmit`
is clean.

## Phase 2 — write, test, build, review

Yui can now prepare code changes and cannot deploy them. The loop:

1. `change_create` / `change_plan` — a persistent change record (`YUI-0001`, ...) holding
   the request, the plan, risk level and every later result.
2. `workspace_create` — a git worktree on a `yui/<change>-<slug>` branch, cut from a
   recorded base commit. The main working tree is never edited.
3. `repo_create_file` / `repo_patch_file` / `repo_write_file` / `repo_move_file` /
   `repo_delete_file` / `repo_restore_file` — hashed edits, refused outside the
   project's allowed write paths, on protected paths, and once a change is approved.
4. `run_dev_command` — only operations the owner configured on the project
   (`install`, `format`, `lint`, `typecheck`, `test`, `test_file`, `build`, `script`),
   only allowlisted executables, no shell, timeouts, captured output, every run stored
   in `apex_change_commands`. An unconfigured operation reports NOT CONFIGURED; it is
   never guessed.
5. `change_diff` — a real git diff computed without touching the git index, plus flags
   for dependency, migration and configuration files.
6. `change_request_approval` → `change_approve` / `change_reject` / `change_revise` /
   `change_discard`. Approval and discard are OWNER_ONLY.

Recovery: `workspace_inspect` reports whether the worktree still exists and the next
safe step, so a restart resumes instead of restarting the work.

Not implemented on purpose: merging to a protected branch, deployment, rollback of a
live service, production database mutation, secret reading, unrestricted shell,
package installation outside a workspace, and Docker control.

### Verification

`npm run verify-developer-loop -- /path/to/repo` runs the whole loop against a real
repository on a self-hosted Postgres and prints PASS / FAIL per step from real results.
Last run: 32 steps, 0 failed, on the Apex repository with a test-only change, including
a change to Yui's own test suite. `npm test` covers the refusals without a database
(29 tests). `sql/000_roles.sql` creates the anon / authenticated / service_role roles so
the same schema files apply to a self-hosted database.
