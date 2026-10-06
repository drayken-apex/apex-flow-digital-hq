# Hermes source pin — Yui evaluation

## Immutable source reference

- Upstream repository: `NousResearch/hermes-agent`
- Release tag: `v2026.9.24`
- Verified commit: `f97608f178d1ffeca59860195ab7da295f7c8e5f`
- Commit title/date: `chore: release v0.21.5 (2026.9.24)`, 2026-09-24
- License: MIT, copyright Nous Research 2025; see repository-root `THIRD_PARTY_NOTICES.md`.

The tag's contents and commit metadata were read from the public GitHub source at the immutable SHA above. This is a provenance record, not an assertion that Hermes has been integrated or tested in Yui.

## Current source-review boundary

Files read at the pinned SHA: root `LICENSE`, `run_agent.py`, `agent/agent_init.py` (the returned content was truncated), `agent/turn_facade.py`, `agent/chat_completion_helpers.py`, `pyproject.toml`, and `scripts/run_tests.sh`.

The upstream `run_agent.py` path loads Hermes dotenv files before agent construction and imports Hermes CLI recovery, provider, session/memory, terminal, browser, and other tool lifecycle modules. `agent.agent_init` also resolves Hermes provider configuration and builds broad tool, memory, session, and runtime state. The Yui port plan does not permit treating these surfaces as trusted by default. No executable upstream module is copied by this metadata-only change; the reviewed dependency closure is incomplete, and no local clone, upstream test run, or Yui runtime check is claimed.

## Port boundaries to preserve

- Apex Core/Yui remains the source of identity, business scope, policy, memory authority, permissions, approvals, audit, and durable work.
- The Yui adapter must pin every primary and auxiliary model request to local llama.cpp at `127.0.0.1:8741`; no provider picker, cloud fallback, Nous Portal, or Hermes credential store.
- Hermes memory/session recall, independent cron, gateway, external MCP catalog, skills write/install, delegation, shell, file-write, browser, and computer tools stay disabled unless their separate approved gate is implemented and proven.
- Retain only the agent-loop/tool-coordination pieces explicitly marked ADAPT/ADOPT in `HERMES_PORT_PLAN`; preserve the upstream MIT license header on each copied source file.

## Review status

**PARTIALLY REVIEWED / NOT VENDORED.** The pin and license are verified. Exact module inventory, transitive source/dependency closure, attribution placement in source, upstream tests, local-model compatibility, and Yui wrapper tests remain unverified. Do not treat this page or PR as an operational Hermes vendor snapshot.