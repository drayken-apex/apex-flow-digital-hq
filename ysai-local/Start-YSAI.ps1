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
  [switch]$DatabaseOnly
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
Require-Command "docker"
Require-Command "node"
Require-Command "npm"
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
$env:APEX_PROJECT_PATH=$Root
$env:APEX_PROJECT_SLUG="ysai-local"
$env:APEX_PROJECT_NAME="YSAI Local Workspace"
$env:APEX_PROJECT_BRANCH="ysai/unified-runtime-integration"
if (-not $env:APEX_INFERENCE_MODEL -and $inference.Port -eq 11434) {
  $ollama=Get-Command ollama -ErrorAction SilentlyContinue
  if ($ollama) {
    $available=(& ollama list 2>$null | Select-Object -Skip 1 | Where-Object { $_.Trim() })
    $localNames=@($available | ForEach-Object { ($_ -split '\s+')[0] } |
      Where-Object { $_ -and $_ -notmatch '(?i)(:cloud$|-cloud$)' })
    if ($localNames.Count -gt 0) { $env:APEX_INFERENCE_MODEL=$localNames[0] }
  }
}
Write-Host "Starting local PostgreSQL at 127.0.0.1:55432 (separate from Apex production)."
& docker compose -f $Compose up -d
if ($LASTEXITCODE -ne 0) { throw "Local PostgreSQL failed to start. Check Docker Desktop." }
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
  Write-Warning "Something is already using port 8787. Existing Core was not replaced."
} else {
  # The Core child process inherits environment variables only in this session.
  # Do not place the bootstrap owner token on any command line or in Git.
  Start-Process -FilePath "cmd.exe" -WorkingDirectory $Core -ArgumentList @("/k","npm start") | Out-Null
  Write-Host "Started an Apex Core terminal with YSAI local settings."
}
Write-Host ""
Write-Host "Next: open YSAI Desktop -> Settings & Sign-in."
Write-Host "Core URL: http://127.0.0.1:8787"
Write-Host "Owner account email: $OwnerEmail"
Write-Host "Your owner recovery token is stored in Windows DPAPI at:"
Write-Host $SecretsPath
Write-Host "For manual owner authentication use the separate local-token viewer, not chat or GitHub."
Write-Host "Google and SMS sign-in remain disabled until real provider verification is configured."
