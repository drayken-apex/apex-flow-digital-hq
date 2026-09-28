# Personal Yui

Open the **Open Yui** desktop shortcut. At Windows sign-in, the supervisor starts Yui and opens the dashboard. A full restart/sign-in test is still pending.

## Commands

Type a command, use a dashboard button, or say **Hey Yui**, wait for her response, then speak.

| Task | Example |
| --- | --- |
| Apps | Open Opera GX; Open Notepad; Open Calculator; Open Task Manager |
| Available apps | List apps |
| Folders | Open my Downloads; Open Documents; Open Desktop; Open Pictures |
| Settings | Open sound settings; Open Bluetooth settings; Open microphone settings |
| Other settings | Open network settings; Open WiFi settings; Open startup settings; Open Windows Update |
| Website | Open https://example.com |
| Search | Search the web for Windows audio troubleshooting |
| Computer metrics | Computer status |
| Screen timeout | Set screen timeout to 10 minutes |
| Keep services online | Keep computer awake |
| Save context | Remember: I prefer short answers. Or say “Remember that I prefer short answers.” |
| Recall notes | Show my notes |
| Help | Personal help |

App and setting commands issue specific Windows requests. Launch acceptance does not prove a window was displayed. Unknown apps are reported as unsupported instead of claiming success. Website search opens your browser; Yui does not read the results automatically.

Notes persist in local SQLite and stay separate between personal and business contexts. The eight latest notes, capped at 3000 characters, are supplied to chat. Older notes remain saved; Show my notes displays the latest twenty.

## Voice

Recognition uses Windows offline speech and the default microphone. New replies use Kokoro's `af_heart` voice locally on the CPU; Windows voice is the fallback if synthesis fails. Long replies and code are shortened for speech, with the complete text kept in the dashboard. Generated temporary reply audio is removed after playback. The voice is an original available model voice, not a reproduction of an actor.

The speech engine listens only on 127.0.0.1:8743 and requires the private API key. It rejects browser-origin requests. Recognition is disabled using the dashboard voice switch. Headphones can help keep microphone recognition clear.

## Validation

Nine native tests passed, including URL handling, non-execution of shell-shaped input, action failure reporting, notes isolation and calculator validation. Live dashboard calls listed ten installed app commands, returned real computer metrics, and successfully submitted an Opera GX launch to Windows. The voice worker reported listening for Hey Yui. Kokoro synthesized a valid WAV locally; microphone-to-command-to-speaker behavior still needs a real spoken test.

This version provides the commands above. It does not provide arbitrary desktop vision/clicking, unrestricted shell execution or autonomous self-updating. Each Yui self-update continues to require the owner's specific authorization.

Current hardware has 16 GB RAM and 6 GB VRAM. A live sample reached 94% system RAM usage with other apps open; heavy multitasking can affect response time. Nothing was closed to free memory.
