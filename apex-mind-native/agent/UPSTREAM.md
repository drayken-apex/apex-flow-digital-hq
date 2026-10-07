# Hermes source pin — Yui evaluation

## Immutable source reference

- Upstream repository: `NousResearch/hermes-agent`
- Release tag: `v2026.9.24`
- Verified commit: `f97608f178d1ffeca59860195ab7da295f7c8e5f`
- Commit title/date: `chore: release v0.21.5 (2026.9.24)`, 2026-09-24
- License: MIT, copyright Nous Research 2025; see repository-root `THIRD_PARTY_NOTICES.md`.

The tag's contents and commit metadata were read from public GitHub source at the immutable SHA above. The tag is not assumed to move; locally re-check its peeled commit before any future re-sync.

## Exact source adopted in this slice

- `apex-mind-native/agent/hermes_types.py` is an unmodified copy of upstream `agent/transports/types.py` at `f97608f178d1ffeca59860195ab7da295f7c8e5f`. It supplies Hermes' normalized response, usage, and tool-call data contract. The complete upstream agent loop is not copied or claimed.
- `apex-mind-native/agent/yui_hermes_adapter.py` is Apex-owned. It bypasses Hermes CLI initialization and keeps all model requests fixed to `http://127.0.0.1:8741/v1`.

## Current source-review boundary

The upstream `run_agent.py` path loads Hermes dotenv files before agent construction and imports CLI recovery, provider, session/memory, terminal, browser, and other tool lifecycle modules. `agent.agent_init` resolves Hermes provider configuration and builds broad tool, memory, session, and runtime state. Those paths cross Yui's authority boundaries and are not instantiated here.

The adapter is one stateless chat-completions turn, not the full Hermes `AIAgent` loop. It has no provider discovery, credential loading, memory store, MCP client, tool executor, scheduler, browser, shell, or filesystem mutation. Responses requesting any tool call are rejected. Core READ/DRAFT tools remain unavailable until Core scope and approval gates are verified.

## Verification state

- Five local Python `unittest` contract cases pass: fixed loopback URL/model, Yui prompt insertion, no streaming/tools, rejected remote endpoints, disabled tool calls, and honest local-inference failure without fallback.
- This does not prove upstream pytest, a full Hermes import closure, real llama.cpp compatibility, Windows startup, Core MCP integration, business isolation, voice input, or Jarvis parity.
- The repository's existing Python CI harness lives in PR #5 and is not yet part of the approved base branch. Until that runner is merged, the adapter contract test is available locally but is not executed by the current base workflow.

**Status: minimal source-backed adapter slice implemented / upstream suite and runtime compatibility unverified.** Do not describe Hermes/Yui as a complete or parity-equivalent runtime.
