# Yui: installed state and next work

Updated September 27, 2026 (America/Chicago).

## Owner priorities

Improve reasoning and useful task completion first, then personal/business assistance and Builder. Use owned local services, no Ollama and no paid inference credits. The owner is handling the public site. Every Yui self-update requires the owner's specific authorization for that update. Existing work in other Apex checkouts must be preserved.

## Installed locally

- Physical deployment: `C:\Apex\YuiRuntime`. Avoid the Codex app's virtualized LocalAppData directory for shared runtime files.
- Authenticated local model on 127.0.0.1:8741; dashboard on 127.0.0.1:8742; Core on 127.0.0.1:8787.
- Qwen3-4B-Instruct-2507 Q4_K_M through llama.cpp b11223 CUDA 12.4. Context 8192, one slot, GPU layers 99, q8 KV cache. No paid inference or Ollama.
- Original 82M custom Yui checkpoint is preserved. It failed three basic reasoning probes; the new model is selected by config fields LlamaExecutable and ReasoningModel.
- Private config stores Windows DPAPI-encrypted credentials. Do not commit config, database, logs, models, tokens or decoded environment values.
- HKCU Run launches supervisor at Windows sign-in. Sign-in startup is configured, but reboot behavior has not been tested. This is not a before-login service.
- Supervisor restarts model, dashboard, offline Windows voice worker, Core and a WSL keepalive. Existing Supabase runs under Ubuntu's Docker daemon. Core resolves the current WSL IP at launch.
- Existing local business DB was backed up before Core migrations 000–007. Leads, prospects and projects endpoints now respond. Public-site synchronization and Autopilot execution remain unverified.
- Conversation history is local SQLite, separated by personal/business mode. Up to 24 recent messages within a 10,000-character budget are used without truncating individual messages. Older history remains in SQLite but is not automatically retrieved.
- Calculator calls are bounded and use Decimal without eval or shell execution. Exact calculator output appears independently beside model prose.
- Explicit app/settings/site commands bypass the model. Builder commands currently create change records only. No autonomous editing, deployment or self-update has been added to the dashboard.

## Validation and limitations

- Raw new-model invoice arithmetic: correct ($75), about 0.88 s. Python max function: correct, about 3.63 s. Troubleshooting response was relevant but cut at the test's 200-token limit.
- A synthetic function-call probe correctly selected a calculator and supplied 17 and 23.
- Dashboard arithmetic used tools, but one explanation incorrectly inserted a minus sign. Exact calculator evidence is now shown because fluent text is not proof of correctness.
- GPU usage observed at 4924 / 6144 MiB, including other GPU consumers. Performance may vary with other apps.
- Six native tests and thirty Core tests passed; Core typecheck passed. These are focused checks, not a broad intelligence benchmark or proof of ChatGPT parity.
- Voice remains Windows Zira. Kokoro files and a separate environment have been downloaded but are not wired into the worker. Microphone/wake behavior needs an end-to-end user test.
- The prior virtualized dashboard SQLite history is preserved at its original location; it has not been merged into the physical runtime history.
- Model is 4B parameters. Do not claim frontier-model intelligence or unattended reliable programming.

## Next implementation priorities

1. Build a repeatable evaluation set for reasoning, code fixes, remembering requirements, honest failures and correct tool use.
2. Connect repository inspection to dashboard chat with strict path/secret boundaries, bounded tool output and source citations. Audit Windows case/path handling first.
3. Connect Builder planning, isolated edits, tests and review to the native dashboard. Preserve explicit owner-only approval for self-updates; do not let the model approve itself.
4. Add retrievable task notes and continuation records so Yui can resume work beyond its context window. Keep personal/business data separated.
5. Integrate downloaded Kokoro for a warmer original voice, then test wake recognition, interruptions and playback. Do not claim to reproduce an actor's exact voice.
6. Test sign-in startup, failures, shutdown/restart and history migration. Keep PC on for local availability.

## Model provenance

- Qwen upstream, Apache 2.0: https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507
- Quantization: lmstudio-community/Qwen3-4B-Instruct-2507-GGUF, revision `4edb920b6f14e3b9284d4502a6485103d72cde05`, Q4_K_M, SHA256 `8cdb57cbb880d313736a9bc4e3d3d2485f145b5e19cf33783746e753e82641fc`.
- llama.cpp, MIT: https://github.com/ggml-org/llama.cpp/releases/tag/b11223
- CUDA executable archive SHA256 `469c7fe904021e825369a4567ead94a4bf08784d319947512c0242dbea0c3aca`; runtime archive SHA256 `8c79a9b226de4b3cacfd1f83d24f962d0773be79f1e7b75c6af4ded7e32ae1d6`.
- Kokoro wrapper: https://github.com/thewh1teagle/kokoro-onnx (MIT); upstream weights https://huggingface.co/hexgrad/Kokoro-82M (Apache 2.0). Review transitive notices before redistribution.
- Avatar asset: `apex-mind-native/dashboard/yui-avatar.png`, generated with the built-in image tool and approved by the owner. Prompt described a friendly anime fairy inspired by Yui: long dark hair, brown eyes, gentle smile, modest white dress, translucent wings, full-body floating pose, cel shading, transparent background, no text or logos.

No proprietary ChatGPT source code or weights were copied. This integration is original project code using separately licensed open models and runtimes.

## Personal computer update

See YUI-PERSONAL.md for the installed command set and verification. The dashboard now has app/folder/settings controls, live computer status, separate persistent notes, quick-action buttons and an Open Yui desktop shortcut. Kokoro is now integrated on port 8743 with a float-input compatibility adapter; the worker uses it with Windows speech fallback. Nine native tests passed. Live Opera launch acceptance, app inventory, metrics, authenticated synthesis and unauthorized-request rejection were verified. The worker reports listening for Hey Yui, but real microphone-to-speaker and reboot tests remain pending. This supersedes the earlier note that Kokoro was only downloaded.
