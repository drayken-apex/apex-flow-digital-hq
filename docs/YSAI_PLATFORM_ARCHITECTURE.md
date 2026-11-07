# YSAI · Independent Intelligence Platform
## Company identity, interface, architecture, and research basis

**YSAI (Yui Super Artificial Intelligence)** is the operating platform/company identity. **Yui** is the assistant. **Apex AI** is only one business-specific integration; neither Apex branding nor its client data is the default identity of YSAI. Other worlds can include the owner's Personal workspace, Caenavis Holdings Group, and authorized companies.

### Interface design

Use dark titanium, electric blue, controlled metallic gold, fine network/hexagonal geometry, physically restrained glass panels, and legible typography. Animation must have meaning. The left sidebar provides:

- Core: Command Center, Chat, Neural Brain, Memory, Knowledge Vault, Research Lab
- Autonomy: Agent Studio, Agent Fleet, Development, Tasks
- Control: Website Review, Models & Compute, Voice & Presence, System Health
- Administration: Workspaces, Users & Access, Settings & Sign-in

In the center, show a **workspace-scoped brain graph**, not a generic animated image pretending to show model neurons. Nodes are actual saved brains, agent definitions and knowledge sources; edges are actual parent/route relationships. Include pan/zoom, graph filtering, source provenance, navigation to connected notes and accessibility/reduced-motion settings as later upgrades.

The desktop now implements a lightweight Canvas visualization of real workspace records with progressive orbital movement. It is **not** a measured neural activation visualizer. Do not create synthetic metrics such as '99.8% uptime' without live telemetry.

### Research: real-life Jarvis/HUD systems

A representative desktop Jarvis implementation uses assistant states (idle, listening, processing, speaking, error) to drive animation colors and speed, plus low-FPS/compact modes to avoid interference with speech. This is more useful than permanently spinning decorative rings:
https://github.com/hasibjaan/jarvis

Other open-source desktop Jarvis systems demonstrate audio-reactive HUDs, wake-word/STT/TTS separation, app control, multimodel backends and system tray modes, but repository claims are **not independent performance benchmarks**:
https://github.com/thefhiter/jarvis
https://github.com/fsferdows/Jarvis

Adopt these principles: separate GUI rendering from inference and device execution; run work on a background service; use state-driven animations; keep audio latency and accessibility in mind; provide a full command center **and** optional compact overlay. No unrestricted OS command execution or silent financial/external actions.

### Research: Obsidian/Claude connected memory

Obsidian graph view represents linked notes as nodes/edges, and backlinks connect material bidirectionally:
https://obsidian.md/help/plugins/graph
https://obsidian.md/help/plugins/backlinks

Examples of Claude + Obsidian second-brain workflows:
https://www.youtube.com/watch?v=DgiSnCrarMQ
https://www.youtube.com/watch?v=22iy2mDFiF8

Anthropic's Nov 6, 2026 agent-memory research distinguishes raw transcripts, durable memory notes, higher-level linked representations, and selectively injected context. It describes memory reorganization between interactions, not a magical infinite-context LLM:
https://www.anthropic.com/research/components-of-agent-memory

YSAI should combine:
1. Evidence/event history, retaining when and how a fact was learned.
2. User- and company-scoped durable notes with provenance.
3. Knowledge pages connected via entities, tags and backlinks.
4. Retrieval constrained by the user's verified workspace and permissions.
5. Periodic deduplication, contradiction detection, staleness checks and owner-approved correction.
6. Links to the actual source and 'unverified' flags rather than confident invented facts.

No provider or model automatically knows everything. Training cutoff, factual errors and access restrictions remain; web research and retrieved files supplement but do not expand model weights on their own:
https://help.openai.com/en/articles/6639781-do-the-openai-api-models-have-knowledge-of-current-events
https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy

### Current implemented platform objects

The YSAI schema is in `apex-core/sql/006_ysai_platform.sql` (migration must be applied):
- `ysai_workspaces` — Personal, Business, Portfolio, Research, each with an owning user
- `ysai_brains` — named logical model routes; creation does not train a new model
- `ysai_agents` — agent definitions in draft/paused state; creation does not start a worker
- `ysai_knowledge` — provenance-preserving owner text, URL references, or fetched public HTTPS page text
- `ysai_access` — owner-assigned membership, agent management, brain management, knowledge read/write permissions

An independent `/ysai` API manages these objects through verified identities. The desktop has corresponding panels. Scoped `/ysai/chat` reads only the selected workspace's accessible knowledge and disables unscoped global tool execution to prevent cross-world leakage.

**Important:** The site snapshot fetcher reads a single bounded public HTTPS page as text. It refuses local/private networks, IP URLs, untrusted redirects, authenticated sites, large/unsupported responses and dynamic JavaScript. It is not complete live-browser control or full-website crawling. It does not claim the AI has retrained itself.

### Owner and sign-in

A verified owner can assign viewer, member, operator or workspace-admin roles and explicit resource permissions. A workspace admin does not become YSAI platform owner. The desktop includes Google OAuth PKCE and phone OTP flows through the existing GoTrue-compatible identity provider, both **disabled until configured**:

- `APEX_GOOGLE_SIGNIN_ENABLED=true` requires a working Google OAuth project, consent configuration, callback allowlist and trusted GoTrue issuer.
- `APEX_PHONE_SIGNIN_ENABLED=true` requires a working SMS service, E.164 numbers, real OTP validation, rate limits, provider quotas and potential SMS charges.

OAuth/OTP configuration must be tested on Windows before claiming completed sign-in. Desktop bearer tokens remain in main-process memory, not `connection.json`. Never send owner credentials or SMS codes to a model.

### Near-term engineering priorities

1. Verify Windows installer and native OAuth callback on the actual host.
2. Apply and verify migration 006 in a nonproduction database.
3. Integrate the existing secure owner role system across new YSAI routes.
4. Add audited agent execution queues, bounded tools, sandbox and explicit approval gates.
5. Build a richer brain editor with manual backlinks, tags, embeddings optional, import/export and refreshable web sources.
6. Add real speech input/wake-word, compact HUD and computer-use permissions.
7. Expand provider evaluation and model routing with measured accuracy/latency/cost; avoid claims of a universally best or infinite free AI.
8. Gradually replace Lovable dependencies, separately from the live Apex deployment.

**Never conflate a design concept, a committed feature, a passing CI check, and a live/verified capability.**
