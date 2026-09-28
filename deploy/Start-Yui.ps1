param([Parameter(Mandatory=$true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
$mutex = [Threading.Mutex]::new($false, 'Local\ApexYuiNativeSupervisor')
if (-not $mutex.WaitOne(0)) { exit 0 }
try {
    $config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
    $secure = ConvertTo-SecureString $config.ProtectedApiKey
    $env:APEX_INFERENCE_API_KEY = [Net.NetworkCredential]::new('', $secure).Password
    $env:APEX_MIND_MODEL_FILE = $config.ModelFile
    $env:APEX_MIND_TOKENIZER_DIR = $config.TokenizerDirectory
    $env:APEX_MIND_PORT = '8741'
    $env:PYTHONUNBUFFERED = '1'
    $env:LLAMA_API_KEY = $env:APEX_INFERENCE_API_KEY
    $env:APEX_YUI_STATE = $config.StateDirectory
    if ($config.ProtectedCoreEnvironment) {
        $coreEnv = [Net.NetworkCredential]::new('', (ConvertTo-SecureString $config.ProtectedCoreEnvironment)).Password | ConvertFrom-Json
        $env:APEX_YUI_CORE_TOKEN = $coreEnv.APEX_OWNER_BOOTSTRAP_TOKEN
        # Start the existing owned database stack in WSL; containers have restart policies.
        $null = & wsl.exe -d Ubuntu -- true
    }
    Set-Location -LiteralPath $config.RuntimeDirectory
    $log = Join-Path $config.StateDirectory 'yui.log'
    $children = @{}
    $opened = $false
    while ($true) {
        if ((Test-Path -LiteralPath $log) -and (Get-Item -LiteralPath $log).Length -gt 10MB) {
            Move-Item -LiteralPath $log -Destination ($log + '.previous') -Force
        }
        $services = @('yui','dashboard','voice')
        if ($config.SpeechPython) { $services = @('speech') + $services }
        if ($config.ProtectedCoreEnvironment) { $services = @('wsl') + $services + @('core') }
        foreach ($service in $services) {
            if (-not $children[$service] -or $children[$service].HasExited) {
                if ($service -eq 'yui' -and $config.LlamaExecutable) {
                    $exe = $config.LlamaExecutable
                    $args = "-m `"$($config.ReasoningModel)`" --host 127.0.0.1 --port 8741 --alias yui-apex-mind-gen2 -c 8192 -np 1 -ngl 99 -ctk q8_0 -ctv q8_0 -fa on --jinja --no-webui"
                } elseif ($service -eq 'speech') {
                    $exe = $config.SpeechPython
                    $args = '-u speech.py'
                } elseif ($service -eq 'wsl') {
                    $exe = Join-Path $env:SystemRoot 'System32\wsl.exe'
                    $args = '-d Ubuntu --exec sleep infinity'
                } elseif ($service -eq 'voice' -or $service -eq 'core') {
                    $exe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
                    $scriptName = if ($service -eq 'core') { 'Start-YuiCore.ps1' } else { 'Yui-Voice.ps1' }
                    $voiceScript = Join-Path $config.StateDirectory $scriptName
                    $args = "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$voiceScript`" -ConfigPath `"$ConfigPath`""
                } else {
                    $exe = $config.Python
                    $args = if ($service -eq 'yui') { '-u -m apex_mind.api_server' } else { '-u dashboard.py' }
                }
                $children[$service] = Start-Process -FilePath $exe -ArgumentList $args -WorkingDirectory $config.RuntimeDirectory -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $config.StateDirectory "$service-output.log") -RedirectStandardError (Join-Path $config.StateDirectory "$service-error.log")
                Add-Content -LiteralPath $log -Value "$(Get-Date -Format o) Started $service"
            }
        }
        if (-not $opened) {
            try {
                $headers = @{Authorization="Bearer $env:APEX_INFERENCE_API_KEY"}
                $null = Invoke-RestMethod 'http://127.0.0.1:8742/api/status' -Headers $headers -TimeoutSec 2
                Start-Process "http://127.0.0.1:8742/#key=$([Uri]::EscapeDataString($env:APEX_INFERENCE_API_KEY))"
                $opened = $true
            } catch { }
        }
        Start-Sleep -Seconds 15
    }
} finally {
    if ($children) { foreach ($child in $children.Values) { if (-not $child.HasExited) { Stop-Process -Id $child.Id -ErrorAction SilentlyContinue } } }
    $env:APEX_INFERENCE_API_KEY = $null
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
