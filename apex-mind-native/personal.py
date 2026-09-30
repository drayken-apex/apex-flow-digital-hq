"""Explicit local user commands. Never execute generated code or shell strings."""
import os
import json
from pathlib import Path
import re
import subprocess
import winreg
from urllib.parse import urlsplit, quote_plus

APPS = {"opera gx": "opera.exe", "chrome": "chrome.exe", "edge": "msedge.exe",
        "notepad": "notepad.exe", "calculator": "calc.exe", "paint": "mspaint.exe",
        "task manager": "Taskmgr.exe", "file explorer": "explorer.exe",
        "visual studio code": "code.exe", "snipping tool": "SnippingTool.exe"}
ALIASES = {"opera": "opera gx", "operah gx": "opera gx", "opera gx browser": "opera gx",
           "operetta": "opera gx", "operetta gx": "opera gx", "operate gx": "opera gx", "opera g x": "opera gx",
           "browser": "opera gx", "explorer": "file explorer", "vs code": "visual studio code"}
SETTINGS = {"settings": "", "sound settings": "sound", "display settings": "display",
            "bluetooth settings": "bluetooth", "network settings": "network-status",
            "wifi settings": "network-wifi", "microphone settings": "privacy-microphone",
            "startup settings": "startupapps", "storage settings": "storagesense",
            "windows update": "windowsupdate", "power settings": "powersleep"}
FOLDERS = {"documents": "Personal", "desktop": "Desktop", "downloads": "{374DE290-123F-4565-9164-39C4925E467B}", "pictures": "My Pictures"}


def normalize(text):
    text = text.strip()
    text = re.sub(r"^(?:hey\s+)?yui[,\s]+", "", text, flags=re.I)
    text = re.sub(r"^(?:can|could|would) you\s+", "", text, flags=re.I)
    text = re.sub(r"^please\s+", "", text, flags=re.I)
    return re.sub(r"[, ]+please[.!]?$", "", text, flags=re.I).strip()


def app_path(name):
    executable = APPS[name]
    if name == "opera gx":
        candidate = Path(os.environ["LOCALAPPDATA"]) / "Programs/Opera GX/opera.exe"
        if candidate.is_file(): return candidate
    for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        for view in (winreg.KEY_WOW64_64KEY, winreg.KEY_WOW64_32KEY):
            try:
                with winreg.OpenKey(hive, r"Software\Microsoft\Windows\CurrentVersion\App Paths" + "\\" + executable, 0, winreg.KEY_READ | view) as key:
                    candidate = Path(os.path.expandvars(winreg.QueryValueEx(key, "")[0].strip('"')))
                    if candidate.is_file() and candidate.suffix.lower() == ".exe": return candidate
            except OSError: pass
    candidate = Path(os.environ.get("SystemRoot", r"C:\Windows")) / (executable if name == "file explorer" else "System32/" + executable)
    return candidate if candidate.is_file() else None


def folder_path(name):
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders") as key:
        folder = Path(os.path.expandvars(winreg.QueryValueEx(key, FOLDERS[name])[0]))
    if not folder.is_dir(): raise ValueError(f"Your {name} folder is not available.")
    return folder


def open_url(target):
    url = urlsplit(target)
    if (url.scheme not in ("http", "https") or not url.hostname or url.username or url.password
            or len(target) > 2048 or any(ord(c) < 33 for c in target)):
        raise ValueError("Use an HTTP or HTTPS address without spaces or embedded credentials.")
    os.startfile(target)
    return "Requested your browser to open " + target


def computer_request(action, value=None):
    executable = Path(os.environ.get("APEX_YUI_COMPUTER_PYTHON", r"C:\Apex\YuiRuntime\computer-venv\Scripts\python.exe"))
    if not executable.is_file(): raise ValueError("The local computer reader is not installed.")
    if action not in ("screen", "inventory", "volume", "mute", "unmute", "audio-status"):
        raise ValueError("Unsupported computer operation")
    args = [str(executable), str(Path(__file__).with_name("computer.py")), action]
    if value is not None: args.append(str(value))
    result = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", timeout=75, creationflags=0x08000000)
    try: payload = json.loads(result.stdout)
    except ValueError: raise ValueError("The computer reader did not return a valid result.") from None
    if not payload.get("ok"): raise ValueError("Computer tool failed: " + payload.get("error", "unknown error"))
    return payload["data"]


def execute(text, metrics):
    command = normalize(text)
    lowered = command.lower().rstrip(".!")
    if lowered in ("open my website", "open at my website", "open the website", "open apex website", "open my website in opera gx", "open apex"):
        browser = app_path("opera gx")
        if not browser: raise ValueError("Opera GX was not found; the website was not opened.")
        subprocess.Popen([str(browser), "https://www.apexflowsolutions.org"], creationflags=0x08000000)
        return "Sent https://www.apexflowsolutions.org to Opera GX."
    if lowered == "open builder":
        return "Apex Developer is available in this chat. Say 'Apex Developer: <what you want built or fixed>' or 'Apex Developer status'."
    if lowered in ("mute", "mute audio", "mute my computer", "unmute", "unmute audio", "unmute my computer", "audio status") or re.fullmatch(r"(?:set |turn )?(?:the |my )?volume (?:to )?\d+\s*(?:percent|%)?", lowered):
        number = re.search(r"\d+", lowered)
        value = int(number[0]) if number else None
        if value is not None and not 0 <= value <= 100: raise ValueError("Choose a volume from 0 to 100 percent.")
        action = "volume" if number else "audio-status" if lowered == "audio status" else "unmute" if lowered.startswith("unmute") else "mute"
        data = computer_request(action, value)
        return f"Windows confirms volume {data['volume']}%; sound is {'muted' if data['muted'] else 'unmuted'}."
    if lowered in ("what is running", "what's running", "list running apps", "computer inventory"):
        data = computer_request("inventory")
        return "Open windows:\n" + "\n".join(w["title"] for w in data["windows"]) + "\n\nLargest processes:\n" + "\n".join(f"{p['name']}: {p['ram_mb']} MB" for p in data["largest_processes"])
    if lowered in ("computer help", "personal help", "what can you do on my computer"):
        return ("Try: Open Opera GX; Open Downloads; Open sound settings; Computer status; "
                "List apps; Search the web for <topic>; Keep computer awake; "
                  "Set screen timeout to 10 minutes; Set volume to 42 percent; Mute audio; "
                  "Look at my screen; What is running; Learning status; "
                  "Apex Developer: <what you want built or fixed>; Remember: <note>; Show my notes. "
                "App launches report that Windows accepted the launch, not that a window was visually verified. "
                "Self-updates still require your specific authorization.")
    if lowered in ("computer status", "system status", "how is my computer doing"):
        if not metrics.get("updated"): return "Computer metrics are still starting. Try again shortly."
        return (f"CPU: {metrics.get('cpu_percent', 'unavailable')}%. RAM: {metrics.get('ram_percent', 'unavailable')}%. "
                f"GPU: {metrics.get('gpu_used_mb', 'unavailable')} / {metrics.get('gpu_total_mb', 'unavailable')} MB. "
                f"Free disk: {metrics.get('disk_free', 0) / 1024**3:.1f} GB. "
                f"Yui: {metrics.get('yui', {}).get('status', 'unknown')}.")
    if lowered in ("list apps", "what apps can you open"):
        return "Available app commands: " + ", ".join(name for name in APPS if app_path(name)) + "."
    match = re.fullmatch(r"(?:open|launch|start)\s+(.+)", command, re.I)
    if match:
        target = match[1]
        name = target.lower().rstrip(".!")
        if name.startswith("the "): name = name[4:]
        if name.startswith("my "): name = name[3:]
        if name.endswith(" folder"): name = name[:-7]
        name = ALIASES.get(name, name)
        if name in APPS:
            path = app_path(name)
            if not path: raise ValueError(f"{name} is not installed in a recognized location.")
            subprocess.Popen([str(path)], creationflags=0x08000000)
            return f"Sent the launch request for {name} to Windows."
        if name in FOLDERS:
            os.startfile(str(folder_path(name)))
            return f"Requested your {name} folder."
        if name in SETTINGS:
            os.startfile("ms-settings:" + SETTINGS[name])
            return f"Requested Windows {name}."
        if target.lower().startswith(("http://", "https://")):
            return open_url(target)
        if name not in ("apex", "builder"):
            return "I don't have an installed-app command for that yet. Say 'List apps' or use 'Open https://...' for a website."
    match = re.fullmatch(r"search (?:the )?web for\s+(.+)", command, re.I)
    if match:
        return open_url("https://www.google.com/search?q=" + quote_plus(match[1]))
    match = re.fullmatch(r"set screen timeout to (\d+) minutes?", lowered)
    if match:
        minutes = int(match[1])
        if not 1 <= minutes <= 120: raise ValueError("Choose a screen timeout of 1–120 minutes.")
        subprocess.run(["powercfg", "/change", "monitor-timeout-ac", str(minutes)], capture_output=True, check=True, timeout=10, creationflags=0x08000000)
        return f"Set screen timeout to {minutes} minutes while plugged in. This does not put the PC to sleep."
    return None
