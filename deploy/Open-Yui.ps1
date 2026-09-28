param([Parameter(Mandatory=$true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$key = [Net.NetworkCredential]::new('', (ConvertTo-SecureString $config.ProtectedApiKey)).Password
try {
    $null = Invoke-RestMethod 'http://127.0.0.1:8742/api/status' -Headers @{Authorization="Bearer $key"} -TimeoutSec 3
} catch {
    $launcher = Join-Path $config.StateDirectory 'Start-Yui.ps1'
    Start-Process powershell.exe -WindowStyle Hidden -ArgumentList "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launcher`" -ConfigPath `"$ConfigPath`""
    exit
}
Start-Process "http://127.0.0.1:8742/#key=$([Uri]::EscapeDataString($key))"
