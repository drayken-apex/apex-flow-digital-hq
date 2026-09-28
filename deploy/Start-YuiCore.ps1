param([Parameter(Mandatory=$true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$decoded = [Net.NetworkCredential]::new('', (ConvertTo-SecureString $config.ProtectedCoreEnvironment)).Password | ConvertFrom-Json
foreach ($entry in $decoded.PSObject.Properties) { [Environment]::SetEnvironmentVariable($entry.Name, [string]$entry.Value, 'Process') }
$env:APEX_INFERENCE_API_KEY = [Net.NetworkCredential]::new('', (ConvertTo-SecureString $config.ProtectedApiKey)).Password
$env:APEX_INFERENCE_URL = 'http://127.0.0.1:8741/v1'
$env:APEX_INFERENCE_MODEL = 'yui-apex-mind-gen2'
$env:APEX_ALLOW_LOVABLE_GATEWAY = 'false'
$env:APEX_CORE_HOST = '127.0.0.1'
$env:APEX_DB_SSL = 'disable'
if ($env:DATABASE_URL) {
    $databaseUri = [UriBuilder]::new($env:DATABASE_URL)
    if ($databaseUri.Host -in @('localhost', '127.0.0.1')) {
        $linuxIp = ((& wsl.exe -d Ubuntu -- hostname -I).Trim() -split '\s+')[0]
        if ($linuxIp -notmatch '^\d+\.\d+\.\d+\.\d+$') { throw 'Could not identify the local WSL database address' }
        $databaseUri.Host = $linuxIp
        $env:DATABASE_URL = $databaseUri.Uri.AbsoluteUri
    }
}
$env:APEX_PROJECT_PATH = $config.CoreRepository
$env:APEX_PROJECT_SLUG = 'apex-owned-local'
$env:APEX_PROJECT_BRANCH = 'fix/owned-stack-production'
Set-Location -LiteralPath (Join-Path $config.CoreRepository 'apex-core')
& $config.Node --import tsx src/index.ts
exit $LASTEXITCODE
