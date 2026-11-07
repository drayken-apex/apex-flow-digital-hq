# YSAI Intelligence: Open-Model Routing and Durable Knowledge

Yui is one assistant with a single authoritative runtime, not a collection of chatbots. The model is a replaceable reasoning engine. Tool permissions, project registry, memory, owner approvals, and action history remain in Apex Core.

## What is implemented

- Primary general-purpose OpenAI-compatible inference route
- Dedicated coding/development inference route used by Developer Yui
- Optional backup route for transient connection, 408/429, and 5xx failures
- No fallback for 400/401/403 or malformed assistant responses
- HTTPS required for remote inference; local loopback and Docker host bridge may use HTTP
- **Remote fallback is disabled unless explicitly enabled** with `APEX_INFERENCE_ALLOW_REMOTE_FALLBACK=true`. This prevents accidental transfer of private chat/code prompts to a cloud endpoint when a local model is unavailable.
- Yui chat injects a bounded selection of durable memory with provenance and freshness checks; memory is context, not instructions.
- A manual, idempotent knowledge seeder can populate engineering reference knowledge from allowlisted, versioned repository documentation.

These are code paths, not verified live model quality benchmarks.

## Free, local model runtimes

You can use either **Ollama** or **LM Studio** locally; vLLM or a compatible server may be used on a dedicated GPU machine. The API route is the integration mechanism, so model switching does not require a new YSAI desktop app.

| Runtime | Typical local API base |
|---------|------------------------|
| Ollama | `http://127.0.0.1:11434/v1` |
| LM Studio | `http://127.0.0.1:1234/v1` |
| vLLM / other compatible servers | Your own HTTPS reverse-proxy `/v1` endpoint |

The local inference software may be free, but hardware, electricity, internet, storage, and optional cloud APIs are not automatically free. Models may have their own licenses and limits.

## Baseline example: no Lovable credits

Set these on the **Apex Core server** as environment variables, not in Git:

```text
APEX_INFERENCE_URL=http://127.0.0.1:11434/v1
APEX_INFERENCE_MODEL=YOUR_INSTALLED_MODEL_TAG
APEX_ALLOW_LOVABLE_GATEWAY=false
```

Select the exact model installed in your runtime. Check Ollama using `ollama list`. Only select models that can actually run on the machine. A 6 GB VRAM / 16 GB RAM Windows desktop will generally need relatively small and/or quantized models; an extremely large open-weight model will not fit at full quality locally. The integration does not manufacture extra GPU/RAM/compute.

## Optional stronger development model

For a second local model server or a trusted HTTPS endpoint:

```text
APEX_INFERENCE_DEVELOPMENT_URL=http://127.0.0.1:1234/v1
APEX_INFERENCE_DEVELOPMENT_MODEL=YOUR_LOCAL_CODING_MODEL_TAG
```

Yui Developer routes reasoning to this specialist first. Ordinary Yui chat continues to use the general model. If the coding endpoint is unavailable due to a transient error, the router can use the general route. It will not reroute a rejected API key to a second provider.

## Optional fallback — privacy matters

```text
APEX_INFERENCE_FALLBACK_URL=https://your-trusted-provider.example/v1
APEX_INFERENCE_FALLBACK_MODEL=YOUR_MODEL_TAG
APEX_INFERENCE_FALLBACK_API_KEY=YOUR_SECRET
APEX_INFERENCE_ALLOW_REMOTE_FALLBACK=false
```

Leave the opt-in flag false until you understand what information can be transmitted. A paid provider may charge for every call. Do not assume a free tier is unlimited or contractually guaranteed.

## Knowledge loading

Once Postgres and the Yui memory schema are operational, the owner may run:

```powershell
cd C:\Apex\apex-flow-digital-hq\apex-core
npm run seed-ysai-knowledge
```

This seeds the *authoritative* Apex Core memory from allowlisted, non-secret Yui engineering documents, with source filenames, bounded chunks, and duplicate suppression. It does **not** seed credentials, personal secrets, an unrestricted internet corpus, or copyrighted book libraries. It must be run only when the database is configured.

Yui can consult that durable memory across model swaps. Broad knowledge still comes from the model's pretraining and from source-grounded research. There is no finite preload that makes an assistant know every future fact or guarantee a correct answer to everything.

## Verified engineering workflow

- AI-generated source edits remain in isolated registered workspaces
- Model cannot approve its own changes
- Actual test/typecheck/build results are recorded, not hallucinated
- Owner approval is separate from merge and production deployment
- CI verifies Core typecheck and test suite in a dedicated GitHub workflow

## Not complete

- Automated evaluation and selection of the smartest available free model by measured task quality
- Large-scale document ingestion, semantic retrieval, and selective forgetting
- Infinite context, unlimited memory, or compute
- Guaranteed live research independent of a configured provider
- Autonomous unattended development or self-rewriting in production
- Production model/service hardening, private multi-company isolation audits, and Windows end-to-end testing

Do not claim that these unimplemented areas work.
