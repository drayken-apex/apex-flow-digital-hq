param([Parameter(Mandatory=$true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$key = [Net.NetworkCredential]::new('', (ConvertTo-SecureString $config.ProtectedApiKey)).Password
$headers = @{Authorization="Bearer $key"}
Add-Type -AssemblyName System.Speech
$speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$speaker.SelectVoice('Microsoft Zira Desktop')
$speaker.Rate = 1
$recognizer = $null
function Set-VoiceStatus([string]$status) {
    @{status=$status;updated=[DateTimeOffset]::UtcNow.ToUnixTimeSeconds()} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $config.StateDirectory 'voice-status.json') -Encoding UTF8
}
try {
    while ($true) {
        try {
            $state = Invoke-RestMethod 'http://127.0.0.1:8742/api/status' -Headers $headers -TimeoutSec 5
            if (-not $state.preferences.voice) {
                Set-VoiceStatus 'off'
                if ($recognizer) { $recognizer.Dispose(); $recognizer=$null }
                Start-Sleep -Seconds 2
                continue
            }
            if (-not $recognizer) {
                $recognizer = [System.Speech.Recognition.SpeechRecognitionEngine]::new([Globalization.CultureInfo]::GetCultureInfo('en-US'))
                $recognizer.SetInputToDefaultAudioDevice()
            }
            $recognizer.UnloadAllGrammars()
            $wake = [System.Speech.Recognition.GrammarBuilder]::new('hey yui')
            $recognizer.LoadGrammar([System.Speech.Recognition.Grammar]::new($wake))
            Set-VoiceStatus 'Listening for Hey Yui'
            $heard = $recognizer.Recognize([TimeSpan]::FromSeconds(2))
            if (-not $heard -or $heard.Confidence -lt 0.65) { continue }
            # Recheck the toggle after recognition, before opening dictation.
            $state = Invoke-RestMethod 'http://127.0.0.1:8742/api/status' -Headers $headers -TimeoutSec 5
            if (-not $state.preferences.voice) { continue }
            $speaker.Speak("I'm listening.")
            Set-VoiceStatus 'Listening for your request'
            $recognizer.UnloadAllGrammars()
            $recognizer.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
            $command = $recognizer.Recognize([TimeSpan]::FromSeconds(12))
            if (-not $command) { continue }
            $body = @{text=$command.Text;mode=$state.preferences.mode} | ConvertTo-Json
            Set-VoiceStatus 'Processing your request'
            $response = Invoke-RestMethod 'http://127.0.0.1:8742/api/chat' -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 130
            $speaker.Speak([string]$response.answer)
        } catch {
            Set-VoiceStatus 'Voice unavailable: check your microphone and Windows speech settings'
            # No audio or transcript is written to process logs.
            if ($recognizer) { $recognizer.Dispose(); $recognizer=$null }
            Start-Sleep -Seconds 5
        }
    }
} finally {
    if ($recognizer) { $recognizer.Dispose() }
    $speaker.Dispose()
}
