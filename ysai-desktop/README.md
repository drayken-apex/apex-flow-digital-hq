# YSAI Desktop — unified Apex Core client

This is the **Windows desktop client for the existing Yui runtime**, not another AI server or forked memory system. Its source is in `ysai-desktop/` on the isolated `ysai/unified-runtime-integration` branch.

## Current functionality

- Native Electron desktop window (not a browser tab)
- Yui chat via existing authenticated `POST /yui/chat`
- Development agent via `POST /yui/developer/chat`
- Real change records via `GET /yui/changes`
- Scoped memory viewer via `GET /yui/memory`
- Server health/provider diagnostics
- Text-to-speech using system speech synthesis when available
- Restricted, authenticated API bridge; Electron Node integration disabled, context isolation and sandbox enabled
- Owner credential remains in the Electron main process memory and is **never saved to disk**. The API endpoint itself is saved.

## Run locally on Windows

1. Obtain this GitHub branch, or download it as a ZIP from GitHub. On Windows with Git installed:
   `git clone --branch ysai/unified-runtime-integration https://github.com/drayken-apex/apex-flow-digital-hq.git`
2. Ensure Node.js 20 or newer is installed.
3. Double-click `ysai-desktop/OPEN-YSAI-DESKTOP.cmd`.
4. Set the existing Apex Core URL (default `http://127.0.0.1:8787`, only if running locally) and paste your existing owner bearer credential.
5. Click **Connect and verify**, which checks authenticated `/yui/system`. Never post your token in chat.

For a native installer, a GitHub Actions workflow is included at `.github/workflows/ysai-desktop-windows.yml`. If the workflow completes successfully, download the `YSAI-Windows-Installer` artifact from Actions. The Windows installer is not signed; Windows SmartScreen might show an unrecognized publisher warning. **A completed workflow run has not yet been verified.**

## Backend requirement (important)

The app connects to the **existing Apex Core** API. It does not start that server or invent model outputs. Starting Apex Core still requires working Postgres, migrated schemas, authentication, and configured inference. The Core is launched via `cd apex-core && npm install && npm start` once these dependencies are correctly configured. To use Developer, the owner must register the local repository in the existing project registry, and Builder can only edit in authorized isolated workspaces.

Do **not** copy a production `.env` or secrets into the desktop package. There is a tracked root `.env` on GitHub main which requires independent security review (issue #24).

## Security boundaries

- HTTPS for remote Core connections; HTTP only on localhost / 127.0.0.1 / ::1
- Main-process request whitelist and manual redirect refusal prevent forwarding bearer credentials to arbitrary endpoints
- All server-side identity, project, and approval checks remain authoritative
- No arbitrary local shell access, destructive action, silent deployment, or background autonomous runner
- Voice output is not wake-word activation; YSAI desktop is not yet a fully implemented AI OS

## Remaining work

- Real Windows GUI smoke test
- Verified Windows installer build and code signing
- Secure full owner login in place of bootstrap token
- Always-on background orchestration, wake-word/STT, desktop automation
- Registered project linkage and safe integration of the separate local Yui sources
- Fully isolated personal and multi-company domains
- End-to-end validation of provider health, Builder workflows, rollback, and recovery

**Do not label these as complete until verified.**


## YSAI Standalone Platform UI (integration branch)

The latest desktop is branded **YSAI**, not Apex. Apex is an optional workspace, alongside Personal, Portfolio/Caenavis and future business or research workspaces. New navigation:

- Command Center, Yui Chat, Neural Brain, Memory, Knowledge Vault, Research Lab
- Agent Studio, Agent Fleet, Development, Tasks
- Website Review, Models & Compute, Voice & Presence, System Health
- Workspaces, Users & Access, Settings & Sign-in

The moving neural graph is a **visualization of actual workspace records**, not a simulated neural network performance display. It respects reduced-motion preferences.

### Database initialization

After Postgres and prior Apex Core migrations are configured, apply
`apex-core/sql/006_ysai_platform.sql` to the **target development/staging database**
before trying the new management functions. The desktop installer **does not**
apply database migrations or modify your live website automatically.

YSAI API routes live at `/ysai/*`. An owner can create workspaces, create/delete brain model routes and draft agents, save owner-supplied knowledge, read a bounded public HTTPS website snapshot, and assign workspace permissions. Creating an agent does not start continuous autonomous execution. Reading an individual website does not crawl all its pages or analyze logins, JavaScript, images or paywalls.

Chat in the selected workspace uses `POST /ysai/chat`, retrieves bounded sources from that world only and disables globally unscoped tools. Switching workspaces clears the current conversation context. This separation is a first-stage boundary and must be security-audited before production or broad user access.

### Starter knowledge (included with installer)

The `starter-knowledge.json` file includes 10 original source-linked guides for YSAI architecture, software development, models, research, security, memory and UI. Open **Knowledge Vault** and choose **Import starter knowledge** to copy them into the chosen workspace once migrations are configured. Already-imported titles are skipped. This is retrieved reference material and does **not** retrain the model or make it know everything.

### Google and phone authentication

Google sign-in uses the configured GoTrue-compatible provider through an external-browser OAuth PKCE flow. Phone uses the provider's SMS OTP implementation and may incur SMS fees. Both are **disabled by default**, even if buttons exist.

Configure the Core server:

```text
APEX_AUTH_URL=https://your-trusted-gotrue-issuer.example
APEX_AUTH_PUBLISHABLE_KEY=your_public_client_key
APEX_GOOGLE_SIGNIN_ENABLED=false
APEX_PHONE_SIGNIN_ENABLED=false
```

Enable Google only after Google OAuth and the identity provider's localhost callback allowlist are correctly configured. Enable phone only after a trusted SMS sender, quotas and rate limits are configured. For self-hosted identity, configure an equivalent GoTrue provider. The verified Core identity, not the Google display name or submitted phone number, decides whether a user is the owner. A workspace admin is not the platform owner.

The OAuth callback and actual SMS delivery **have not been verified on your Windows PC**, and features should not be reported as fully operational until live end-to-end testing passes. No credential is saved to the desktop's `connection.json`. Do not publish tokens or SMS codes.

### Documentation

See `docs/YSAI_PLATFORM_ARCHITECTURE.md` and `docs/YSAI_INTELLIGENCE.md` for reviewed design sources, the intelligence model and explicit remaining work.
