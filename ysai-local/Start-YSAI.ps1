#Requires -Version 5.1
<#
  YSAI developer workstation bootstrap (Windows).
  Requires: Windows, Node.js 20+, Docker Desktop, existing Ollama or other
  compatible local model server. No paid AI keys, no production migrations.
  Secrets are protected with Windows DPAPI for the signed-in account.
  Does NOT configure Google OAuth or SMS without a genuine identity provider.
#>
[CmdletBinding()]
param(
  [string]$OwnerEmail = "drayken@apexflowsolutions.org",
  [string]$Model = "",
  [string]$InferenceUrl = "http://127.0.0.1:11434/v1",
  [switch]$DatabaseOnly,
  [switch]$SkipModelDownload,
  [switch]$SelfTest
)
$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Core = Join-Path $Root "apex-core"
$DataHome = Join-Path $env:LOCALAPPDATA "YSAI"
$SecretsPath = Join-Path $DataHome "local-secrets.clixml"
$Compose = Join-Path $PSScriptRoot "compose.yml"
function Require-Command([string]$CommandName) {
  if (-not (Get-Command $CommandName -ErrorAction SilentlyContinue)) {
    throw "$CommandName is required. Install it, then rerun this script."
  }
}
function New-Token {
  $bytes = New-Object byte[] 48
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
}
function Reveal([SecureString]$Value) {
  $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
if ($env:OS -ne "Windows_NT") { throw "This setup is for Windows only." }
if ($SelfTest) {
  foreach ($p in @(
    (Join-Path $Core "package.json"),
    (Join-Path $PSScriptRoot "compose.yml"),
    (Join-Path $Core "sql/006_ysai_platform.sql"),
    (Join-Path $Core "sql/007_ysas_app_catalog.sql"),
    (Join-Path $Core "sql/008_ysai_conversations.sql"),
    (Join-Path $Core "sql/009_ysai_mail_identity.sql"),
    (Join-Path $Core "sql/010_ysai_owner_vault.sql"),
    (Join-Path $Core "sql/011_ysai_owner_trusted_devices.sql"),
    (Join-Path $Core "sql/012_ysai_profiles_agent_runs.sql")
  )) { if (-not (Test-Path $p)) { throw "Missing YSAI local dependency: $p" } }
  Write-Host "YSAI local installer structure verified."
  return
}
Require-Command "docker"
Require-Command "node"
Require-Command "npm"
& docker info *> $null
if($LASTEXITCODE -ne 0) { throw "Docker Desktop is not running; start Docker Desktop and rerun." }
$major=[int](& node -p "process.versions.node.split('.')[0]")
if ($major -lt 20) {throw "Node.js 20 or newer is required."}
New-Item -ItemType Directory -Path $DataHome -Force | Out-Null
if (Test-Path $SecretsPath) {
  $stored=Import-Clixml -Path $SecretsPath
  if ($null -eq $stored.DbPassword -or $null -eq $stored.OwnerToken) {throw "Local secret store is invalid."}
} else {
  $stored=[pscustomobject]@{
    DbPassword=(ConvertTo-SecureString (New-Token) -AsPlainText -Force)
    OwnerToken=(ConvertTo-SecureString (New-Token) -AsPlainText -Force)
    Created=[DateTime]::UtcNow.ToString('o')
  }
  $stored | Export-Clixml -Path $SecretsPath
  Write-Host "Generated local owner/database secrets protected with Windows DPAPI."
}
$env:YSAI_LOCAL_DB_PASSWORD=Reveal $stored.DbPassword
$env:DATABASE_URL="postgresql://ysai:$($env:YSAI_LOCAL_DB_PASSWORD)@127.0.0.1:55432/ysai_local"
$env:APEX_DB_SSL="disable"
$env:APEX_ENV="development"
$env:APEX_CORE_PORT="8787"
$env:APEX_CORE_HOST="127.0.0.1"
$env:APEX_OWNER_EMAIL=$OwnerEmail
$env:APEX_OWNER_BOOTSTRAP_TOKEN=Reveal $stored.OwnerToken
$env:APEX_ALLOW_LOVABLE_GATEWAY="false"
$env:APEX_INFERENCE_ALLOW_REMOTE_FALLBACK="false"
$env:APEX_INFERENCE_API_KEY=""
$env:LOVABLE_API_KEY=""
$env:PERPLEXITY_API_KEY=""
$env:YSAI_SEARXNG_URL=""
# Only locally hosted inference is allowed through this no-key startup path.
# A remote HTTPS provider requires separate explicit privacy and billing review.
try { $inference=[Uri]$InferenceUrl }
catch { throw "Invalid inference URL." }
if ($inference.Scheme -ne "http" -or $inference.Host -notin @("localhost","127.0.0.1","::1") -or
    $inference.UserInfo -or $inference.Query -or $inference.Fragment) {
  throw "This startup accepts only local HTTP inference (Ollama/LM Studio)."
}
$env:APEX_INFERENCE_URL=$InferenceUrl.TrimEnd('/')
$env:APEX_INFERENCE_MODEL=$Model
# Do not register an extracted ZIP as a development Git repository.
if (Test-Path (Join-Path $Root ".git")) {
  $env:APEX_PROJECT_PATH=$Root
} else { $env:APEX_PROJECT_PATH="" }
$env:APEX_PROJECT_SLUG="ysai-local"
$env:APEX_PROJECT_NAME="YSAI Local Workspace"
$env:APEX_PROJECT_BRANCH="ysai/unified-runtime-integration"
if (-not $env:APEX_INFERENCE_MODEL -and $inference.Port -eq 11434) {
  $ollama=Get-Command ollama -ErrorAction SilentlyContinue
  if ($ollama) {
    $available=(& ollama list 2>$null | Select-Object -Skip 1 | Where-Object { $_.Trim() })
    $localNames=@($available | ForEach-Object { ($_ -split '\s+')[0] } |
      Where-Object { $_ -and $_ -notmatch '(?i)(:cloud$|-cloud$)' })
    $preferred=@("qwen3.5:4b","qwen2.5-coder:7b","qwen3:4b")
    foreach($candidate in $preferred) {
      if($localNames -contains $candidate) { $env:APEX_INFERENCE_MODEL=$candidate;break }
    }
    if(-not $env:APEX_INFERENCE_MODEL -and $localNames.Count -gt 0) {
      $env:APEX_INFERENCE_MODEL=$localNames[0]
    }
    if(-not $env:APEX_INFERENCE_MODEL -and -not $SkipModelDownload -and -not $DatabaseOnly) {
      Write-Host "No local model found. Downloading Qwen 3.5 4B for offline inference (~3.3 GB)."
      & ollama pull qwen3.5:4b
      if($LASTEXITCODE -eq 0) { $env:APEX_INFERENCE_MODEL="qwen3.5:4b" }
      else { Write-Warning "Model download failed. YSAI will still start without chat." }
    }
  }
}
if(-not $env:APEX_INFERENCE_MODEL) {
  $env:APEX_INFERENCE_URL=""
} else {
  Write-Host "Using local inference: $($env:APEX_INFERENCE_MODEL) at $($env:APEX_INFERENCE_URL)"
}
Write-Host "Starting local PostgreSQL at 127.0.0.1:55432 (separate from Apex production)."
& docker compose -f $Compose up -d
if ($LASTEXITCODE -ne 0) { throw "Local PostgreSQL failed to start. Check Docker Desktop." }
# Docker initdb SQL files run only on the first creation of a data volume.
# Apply idempotent new identity migrations to EXISTING local volumes too.
$ready=$false
for($m=0;$m -lt 25;$m++) {
  & docker compose -f $Compose exec -T ysai-local-postgres pg_isready -U ysai -d ysai_local *> $null
  if($LASTEXITCODE -eq 0){$ready=$true;break}
  Start-Sleep -Milliseconds 600
}
if(-not $ready){throw "Local database is not ready for identity migrations."}
foreach($migration in @("009-mail-identity.sql","010-owner-vault.sql","011-owner-trusted-devices.sql","012-profiles-agent-runs.sql")) {
  & docker compose -f $Compose exec -T ysai-local-postgres psql -U ysai -d ysai_local -v ON_ERROR_STOP=1 -f "/docker-entrypoint-initdb.d/$migration"
  if($LASTEXITCODE -ne 0){throw "Local identity migration failed: $migration"}
}
Write-Host "Local identity and trusted-device migrations are current."

if ($DatabaseOnly) {
  Write-Host "Local database is running. Core not started due to -DatabaseOnly."
  exit 0
}
if (-not $env:APEX_INFERENCE_MODEL) {
  Write-Warning "No local Ollama model was detected. YSAI database/Core can run, but chat will fail until a compatible model is installed."
  Write-Host "Run 'ollama list' to check installed models. Then rerun using -Model <your-model-tag>."
}
Write-Host "Installing Apex Core Node dependencies if necessary."
Push-Location $Core
try {
  if (-not (Test-Path (Join-Path $Core "node_modules"))) {
    & npm ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {throw "npm ci failed"}
  }
} finally { Pop-Location }
$probe=$null
try { $probe=Invoke-RestMethod -Uri "http://127.0.0.1:8787/health" -TimeoutSec 3 } catch {}
if ($probe) {
  if($probe.service -ne "apex-core-api") {
    throw "Port 8787 is occupied by another service. Refusing to send your owner credential to it."
  }
  Write-Warning "An existing Apex Core is already running on port 8787. Local instance was not replaced."
} else {
  # The Core child process inherits environment variables only in this session.
  # Do not place the bootstrap owner token on any command line or in Git.
  Start-Process -FilePath "cmd.exe" -WorkingDirectory $Core -ArgumentList @("/k","npm start") | Out-Null
  Write-Host "Started an Apex Core terminal with YSAI local settings."
}
$health=$null
for($i=0;$i -lt 20;$i++) {
  try { $health=Invoke-RestMethod -Uri "http://127.0.0.1:8787/health" -TimeoutSec 3
    if($health.service -eq "apex-core-api" -and $health.database.ok -eq $true) {break}
  } catch {}
  Start-Sleep -Milliseconds 900
}
if(-not $health -or $health.service -ne "apex-core-api" -or $health.database.ok -ne $true) {
  Write-Warning "Core and database health not yet verified. Inspect the Core terminal for errors."
} else {
  Write-Host "YSAI Core database health: PASS"
}
Write-Host ""
Write-Host "Next: open YSAI Desktop -> Settings & Sign-in."
Write-Host "Core URL: http://127.0.0.1:8787"
Write-Host "Owner account email: $OwnerEmail"
Write-Host "Your phone number will be registered only after actual identity-provider verification."
Write-Host "Your owner recovery token is stored in Windows DPAPI at:"
Write-Host $SecretsPath
Write-Host "For manual owner authentication use the separate local-token viewer, not chat or GitHub."
Write-Host "Google and SMS sign-in remain disabled until real provider verification is configured."
