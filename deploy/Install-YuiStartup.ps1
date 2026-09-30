param(
    [Parameter(Mandatory=$true)][string]$Python,
    [Parameter(Mandatory=$true)][string]$ModelFile,
    [Parameter(Mandatory=$true)][string]$TokenizerDirectory,
    [switch]$NoStart,
    [string]$StateDirectory = 'C:\Apex\YuiRuntime'
)
$ErrorActionPreference = 'Stop'
foreach ($path in @($Python, $ModelFile, $TokenizerDirectory)) {
    if (-not (Test-Path -LiteralPath $path)) { throw "Required runtime path does not exist: $path" }
}
$repo = Split-Path -Parent $PSScriptRoot
$state = $StateDirectory
New-Item -ItemType Directory -Path $state -Force | Out-Null
$runtime = Join-Path $state 'runtime'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\apex_mind') -Destination $runtime -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\dashboard') -Destination $runtime -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\dashboard.py') -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\personal.py') -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\computer.py') -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\learning.py') -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $repo 'apex-mind-native\speech.py') -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Yui-Voice.ps1') -Destination $state -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Start-YuiCore.ps1') -Destination $state -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Open-Yui.ps1') -Destination $state -Force
$launcher = Join-Path $state 'Start-Yui.ps1'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Start-Yui.ps1') -Destination $launcher -Force
$configPath = Join-Path $state 'config.json'
if (Test-Path -LiteralPath $configPath) {
    $existing = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
    $protectedKey = $existing.ProtectedApiKey
} else {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $protectedKey = ConvertFrom-SecureString (ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force)
}
$settings = [ordered]@{
    Python = (Resolve-Path -LiteralPath $Python).Path
    ModelFile = (Resolve-Path -LiteralPath $ModelFile).Path
    TokenizerDirectory = (Resolve-Path -LiteralPath $TokenizerDirectory).Path
    RuntimeDirectory = $runtime
    StateDirectory = $state
    ProtectedApiKey = $protectedKey
}
if ($existing) {
    foreach ($property in $existing.PSObject.Properties) {
        if (-not $settings.Contains($property.Name)) { $settings[$property.Name] = $property.Value }
    }
}
$settings | ConvertTo-Json | Set-Content -LiteralPath $configPath
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$arguments = "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launcher`" -ConfigPath `"$configPath`""
$runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
New-Item -Path $runKey -Force | Out-Null
New-ItemProperty -Path $runKey -Name 'ApexYui' -Value "`"$powershell`" $arguments" -PropertyType String -Force | Out-Null
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Open Yui.lnk'))
$shortcut.TargetPath = $powershell
$openScript = Join-Path $state 'Open-Yui.ps1'
$shortcut.Arguments = "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$openScript`" -ConfigPath `"$configPath`""
$shortcut.WorkingDirectory = $state
$shortcut.Description = 'Open your private local Yui dashboard'
$shortcut.Save()
if (-not $NoStart) { Start-Process -FilePath $powershell -ArgumentList $arguments -WindowStyle Hidden }
Write-Output "Yui installed for automatic startup at Windows sign-in. State: $state"
