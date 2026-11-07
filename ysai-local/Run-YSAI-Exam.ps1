#Requires -Version 5.1
# Tests a real installed local Ollama model against the YSAI evaluation suite.
# No paid inference API, no remote keys, no production data modifications.
[CmdletBinding()]
param(
  [string]$Model = "",
  [string]$InferenceUrl = "http://127.0.0.1:11434/v1"
)
$ErrorActionPreference="Stop"
$root=(Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$core=Join-Path $root "apex-core"
if(-not (Test-Path (Join-Path $core "scripts/ysai-exam.ts"))) { throw "Install the full YSAI Local Core package first." }
if(-not (Get-Command "node" -ErrorAction SilentlyContinue)) {throw "Node.js is required to run the exam."}
$uri=[Uri]$InferenceUrl
if($uri.Scheme -ne "http" -or $uri.Host -notin @("localhost","127.0.0.1","::1")) {
  throw "YSAI local exams do not send private prompts to remote AI services."
}
if(-not $Model) {
  if(-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    throw "No model was specified and Ollama could not be found. Run with -Model and a local inference server."
  }
  $names=@((& ollama list 2>$null | Select-Object -Skip 1) |
    ForEach-Object {($_ -split '\s+')[0]} |
    Where-Object {$_ -and $_ -notmatch '(?i):cloud$|-cloud$'})
  if(-not $names -or $names.Count -eq 0) {
    throw "No installed local model was found. Use 'ollama list' to see available models."
  }
  foreach($preferred in @("qwen3.5:4b","qwen2.5-coder:7b","qwen3:4b")) {
    if($names -contains $preferred) { $Model=$preferred;break }
  }
  if(-not $Model) { $Model=$names[0] }
}
$env:APEX_ENV="development"
$env:APEX_ALLOW_LOVABLE_GATEWAY="false"
$env:APEX_INFERENCE_ALLOW_REMOTE_FALLBACK="false"
$env:APEX_INFERENCE_URL=$InferenceUrl.TrimEnd("/")
$env:APEX_INFERENCE_MODEL=$Model
$env:APEX_INFERENCE_API_KEY=""
$env:LOVABLE_API_KEY=""
$env:YSAI_EXAM_REPORT=("ysai-exam-"+($Model -replace '[^A-Za-z0-9_-]','-')+".json")
if(-not (Test-Path (Join-Path $core "node_modules"))) {
  Push-Location $core
  try { & npm ci --no-audit --no-fund; if($LASTEXITCODE -ne 0){throw "Core dependency installation failed"} }
  finally { Pop-Location }
}
if(Get-Command docker -ErrorAction SilentlyContinue) {
  & docker info *> $null
  if($LASTEXITCODE -eq 0) {
    & docker image inspect node:22-alpine *> $null
    if($LASTEXITCODE -ne 0) {
      Write-Host "Preparing sandbox for coding exam."
      & docker pull node:22-alpine
    }
  }
}
Write-Host "Examining the installed model: $Model"
Push-Location $core
try {
  & npm run exam
  if($LASTEXITCODE -ne 0) {throw "YSAI model exam encountered an error. See report for details."}
  Write-Host "Exam report saved to $core\reports\$($env:YSAI_EXAM_REPORT)"
} finally { Pop-Location }
