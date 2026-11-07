#Requires -Version 5.1
# Run only on your own Windows session. Never share this output in chat.
$ErrorActionPreference="Stop"
$secrets=Join-Path (Join-Path $env:LOCALAPPDATA "YSAI") "local-secrets.clixml"
if (-not (Test-Path $secrets)) { throw "No local YSAI identity has been initialized. Run Start-YSAI.ps1 first." }
$stored=Import-Clixml -Path $secrets
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($stored.OwnerToken)
try {
  $token=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  if ($token.Length -lt 32) { throw "The local owner token is invalid." }
  Write-Host "Copy this token ONLY into the local YSAI Desktop Connection form:"
  Write-Output $token
  Write-Warning "Keep it private. This is a temporary high-privilege local recovery credential, not Google or phone sign-in."
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
