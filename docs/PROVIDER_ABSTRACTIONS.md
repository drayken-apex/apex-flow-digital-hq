# Provider abstractions

Defined in `apex-core/src/providers/types.ts`; adapters selected from the
environment in `apex-core/src/providers/index.ts`.

Rule: no route, worker or Yui skill calls a vendor directly. They call these
interfaces, so replacing a provider is an adapter change with no callers to
rewrite. That is what prevents trading Lovable lock-in for a different one.

| Interface | Contract | Adapter today |
| --- | --- | --- |
| DatabaseProvider | `query` / `one` / `health` | Postgres (`pg`) |
| AuthProvider | `verify(token)` | GoTrue-compatible |
| InferenceProvider | `chat(messages, {model, tools})` | OpenAI-compatible endpoint; hosted gateway fallback |
| SearchProvider | `research(question)` → answer + source URLs | Perplexity |
| StorageProvider | `put` / `signedUrl` | none |
| EmbeddingProvider | `embed(texts)` | none |
| MailProvider | `send({to, subject, html, from})` | none |
| ImageGenerationProvider | `generate({prompt, width, height})` | none |
| ImageAnalysisProvider | `analyze({url, question})` | none |
| VideoGenerationProvider | `generate({prompt, seconds})` | none |
| SpeechRecognitionProvider | `transcribe({audio, mimeType})` | none |
| SpeechSynthesisProvider | `speak({text, voice})` | none |
| QueueProvider | `enqueue` / `claim` / `complete` / `fail` | none |

Unconfigured providers are **not** stubbed with fake success. `unconfigured()`
returns an object whose `health()` reports `ok: false` with the missing
contract, and whose methods throw `NotConfiguredError`. A test enforces this.

Each provider also reports `selfHosted`, so `GET /health/providers` answers the
only question that matters at cutover: which parts still belong to someone else.
