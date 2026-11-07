# Canonical YSAI local installation forwards to the DPAPI-protected setup.
# This wrapper replaces a previous prototype that wrote credentials into JSON.
# It deliberately does NOT migrate or print existing credentials.
[CmdletBinding()]
param(
  [switch]$SelfTest,
  [string]$OwnerEmail = "drayken@apexflowsolutions.org",
  [string]$OwnerPhone = ""
)
$ErrorActionPreference="Stop"
Set-StrictMode -Version Latest
$root=Split-Path -Parent $PSScriptRoot
$canonical=Join-Path $root "ysai-local\Start-YSAI.ps1"
$legacy=Join-Path (Join-Path $env:LOCALAPPDATA "YSAI\LocalCore") "setup.json"
if(-not (Test-Path $canonical)) {
  throw "The secure local runtime installer was not found. Get the YSAI Local Core package and run START-YSAI.cmd."
}
if($SelfTest) {
  & $canonical -SelfTest
  if($LASTEXITCODE -ne 0) {throw "Canonical local setup self-test failed."}
  Write-Host "Desktop setup delegates to the one protected YSAI installer."
  return
}
if($legacy -and (Test-Path $legacy)) {
  Write-Warning "An older YSAI prototype left setup.json containing local credentials. This file is not used by the new DPAPI setup."
  Write-Warning "Do not share setup.json. Inspect and migrate/remove the old credentials and database only after confirming backups."
  throw "Old prototype local setup detected; refusing to create a competing database or silently rotate owner credentials."
}
if($OwnerPhone) {
  if($OwnerPhone -notmatch '^\+[1-9][0-9]{7,14}$') {
    throw "Use international E.164 format for a future phone identity (e.g. +14155550123)."
  }
  Write-Warning "The entered number is NOT used as authentication until a real SMS provider verifies it."
}
& $canonical -OwnerEmail $OwnerEmail
if($LASTEXITCODE -ne 0) { throw "YSAI local setup failed." }
