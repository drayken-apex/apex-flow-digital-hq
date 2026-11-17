# YSAI Local · free API-key-free starter stack for Windows

This continues the **existing** YSAI/Apex Core repository. It does NOT replace the live Apex website, reconfigure your domain, access your mailbox, verify your phone number or train a new language model.

## What it installs/starts
- An **isolated** PostgreSQL 16 database in Docker, exposed only at `127.0.0.1:55432`. It has its own Docker volume and never touches your production database.
- YSAI schema migrations `002`, `006`, `007`, and `008` on the database's first creation (memory, workspaces, YSAS app catalog, conversations).
- The **existing** Apex Core service on Windows port `8787`.
- Uses your local Ollama model if one is available. No OpenAI/Anthropic/Lovable paid AI API key is used.
- Generates cryptographically random database and emergency owner credentials, stored with Windows **DPAPI**, protected for the current signed-in Windows user.

## Install
1. Obtain the development branch **ysai/unified-runtime-integration** (do not overwrite an existing repo or merge it into Apex production).
2. Install and start **Docker Desktop**, **Node.js 20+** and **Ollama** (or a compatible local inference server).
3. From Windows PowerShell in the repository root, run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\ysai-local\Start-YSAI.ps1
```

Using `-ExecutionPolicy Bypass` in this one command affects only this process. Inspect scripts before running them. On a managed PC, follow administrator policies rather than bypassing restrictions.

4. Open the separately built YSAI Desktop Windows installer. Set **Core URL** to `http://127.0.0.1:8787`. Use **Check core connectivity**.
5. For a temporary, locally generated owner credential, run in your own PowerShell:

```powershell
powershell -NoProfile -File .\ysai-local\Show-Owner-Token.ps1
```

Paste the token ONLY into the local YSAI Desktop Connection form; do not share it in GitHub comments, support tickets or chats. This is an emergency bootstrap credential, not verified Google or SMS sign-in. After connecting, create a Personal workspace and use Knowledge Vault to import the provided foundation documents.

## Settings
The owner email defaults to the address you authorized in this project. You can override it using `-OwnerEmail`. No owner phone number is treated as verified merely because it is configured: SMS ownership needs a working identity provider.

To choose a particular already-installed Ollama model:

```powershell
powershell -NoProfile -File .\ysai-local\Start-YSAI.ps1 -Model "your-local-model-tag"
```

For **LM Studio**, enable its OpenAI-compatible local server, choose a loaded model, then run:

```powershell
powershell -NoProfile -File .\\ysai-local\\Start-YSAI.ps1 -InferenceUrl "http://127.0.0.1:1234/v1" -Model "your-loaded-LM-Studio-model"
```

`-InferenceUrl` deliberately accepts loopback HTTP only: no prompts are sent to an unknown external provider.

View actual model names with `ollama list`. Cloud-dependent Ollama tags may require a connection/account; choose an installed local model if you want fully offline, no API key operation.

## Boundaries
- This local database contains YSAI Platform objects only. **Full Developer Builder support** additionally needs its project registry/change migrations and a carefully registered local repository. They are intentionally not applied here until their dependencies and permissions have been separately audited.
- Google OAuth and phone OTP require a real GoTrue-compatible identity provider, Google client configuration, an allowed callback, and an SMS sender (SMS can cost money). The bootstrap path is only a temporary single-owner development mode.
- Mail delivery and a self-hosted YSAI mail provider are not configured by this script. Reliable outbound email requires DNS, IP reputation, anti-abuse and deliverability work.
- Agent execution, GPU/CPU tuning, software installation, and unrestricted file/device control are NOT enabled by this local starter.
- If Docker/Postgres/Ollama/Node are missing, the launcher reports a dependency failure. It does not silently substitute a paid API or cloud brain.
- A successful CI workflow validates the setup script syntax and compose configuration but **does not prove this stack has launched on your Windows PC**.

## Security
Your random credentials live in `%LOCALAPPDATA%\YSAI\local-secrets.clixml`. They are not committed to Git. Protect your Windows account, disk and backups. Do not publish `.env` files or production keys.

To stop ONLY the local YSAI database without deleting its data, run `docker compose -f ysai-local/compose.yml stop`. Never run `down -v` unless you intend to permanently delete the separate YSAI local database.
