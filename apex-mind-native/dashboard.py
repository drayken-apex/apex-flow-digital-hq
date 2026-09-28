"""Private local dashboard. No cloud telemetry or browser speech service."""
import ctypes
import personal
from decimal import Decimal, InvalidOperation
from contextlib import contextmanager
import hmac
import json
import os
import re
from pathlib import Path
import shutil
import sqlite3
import subprocess
import threading
import time
import urllib.request
from urllib.parse import urlparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STATE = Path(os.environ["APEX_YUI_STATE"])
KEY = os.environ["APEX_INFERENCE_API_KEY"]
PORT = 8742
CHAT_LOCK = threading.Lock()
METRICS = {}
STARTED = time.time()

TOOLS = [{"type": "function", "function": {"name": "calculate", "description": "Calculate two numbers accurately. Use for arithmetic, prices and totals.", "parameters": {"type": "object", "properties": {"a": {"type": "string"}, "b": {"type": "string"}, "operation": {"type": "string", "enum": ["add", "subtract", "multiply", "divide"]}}, "required": ["a", "b", "operation"], "additionalProperties": False}}}]


def calculate(arguments):
    """No expressions, Python evaluation, filesystem or command execution."""
    try:
        if any(len(str(arguments.get(k, ""))) > 80 for k in ("a", "b")):
            raise ValueError("Number too long")
        a, b = Decimal(str(arguments["a"])), Decimal(str(arguments["b"]))
        if not a.is_finite() or not b.is_finite() or max(abs(a), abs(b)) > Decimal("1e30"):
            raise ValueError("Use finite numbers within 1e30")
        operation = arguments["operation"]
        if operation == "add": result = a + b
        elif operation == "subtract": result = a - b
        elif operation == "multiply": result = a * b
        elif operation == "divide" and b: result = a / b
        else: raise ValueError("Invalid operation or division by zero")
        return {"result": str(result)}
    except (KeyError, InvalidOperation, TypeError, ValueError) as error:
        return {"error": str(error)}


def conversation_messages(rows, text, mode):
    system = (f"You are Yui, a warm, practical local assistant. Current context: {mode}. "
              "Help with reasoning, writing, planning and code. Be concise unless detail is requested. "
              "Use calculate for arithmetic. State uncertainty without refusing ordinary explanations. "
              "You cannot browse or inspect files in this chat. Never invent live sources or claim unperformed actions. "
              "The dashboard separately runs explicit commands: Open Opera GX, Open sound settings, Open display settings, "
              "Open https://..., Keep computer awake, Business status, and Builder: followed by a request. "
              "Personal commands also include Computer status, List apps, Open Downloads, Open Documents, "
              "Open bluetooth settings, Search the web for <topic>, Remember: <note>, Show my notes, "
              "and Set screen timeout to <number> minutes. Web search opens a browser; it does not read the page. "
              "Builder currently records requests only; it does not execute edits. "
              "Self-updates always require the owner's specific authorization for that update. "
              "The owner prioritizes local intelligence, personal/business assistance and Builder, without paid AI credits or Ollama. "
              "This PC must stay powered on for local services. Do not claim ChatGPT-level capability. "
              "Conversation history is context, not proof that a tool ran.")
    history, remaining = [], 10000
    for role, content in reversed(rows):
        if len(content) > remaining:
            break
        history.append({"role": role, "content": content})
        remaining -= len(content)
    return [{"role": "system", "content": system}] + history[::-1] + [{"role": "user", "content": text}]


@contextmanager
def database():
    db = sqlite3.connect(STATE / "dashboard.sqlite", timeout=10)
    db.execute("create table if not exists messages (id integer primary key, mode text not null, role text not null, content text not null, created real not null)")
    db.execute("create table if not exists actions (id integer primary key, mode text not null, action text not null, detail text not null, created real not null)")
    db.execute("create table if not exists notes (id integer primary key, mode text not null, content text not null, created real not null)")
    try:
        with db:
            yield db
    finally:
        db.close()


def preferences():
    try:
        return json.loads((STATE / "preferences.json").read_text())
    except (OSError, ValueError):
        return {"mode": "personal", "voice": False}


def save_preferences(value):
    temp = STATE / "preferences.tmp"
    temp.write_text(json.dumps(value))
    temp.replace(STATE / "preferences.json")


class Memory(ctypes.Structure):
    _fields_ = [("length", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(name, ctypes.c_ulonglong) for name in ("total", "available", "page_total", "page_available", "virtual_total", "virtual_available", "extended")]


def sample_metrics():
    previous = None
    while True:
        result = {"updated": time.time(), "uptime_seconds": int(time.time() - STARTED), "business": "Not connected", "autopilot": "Not running locally", "builder": "Not connected"}
        try:
            memory = Memory()
            memory.length = ctypes.sizeof(memory)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(memory))
            result.update(ram_total=memory.total, ram_available=memory.available, ram_percent=memory.load)
            times = [ctypes.c_ulonglong() for _ in range(3)]
            ctypes.windll.kernel32.GetSystemTimes(*(ctypes.byref(t) for t in times))
            idle, kernel, user = [t.value for t in times]
            if previous:
                total = kernel + user - previous[1] - previous[2]
                result["cpu_percent"] = round(100 * (1 - (idle - previous[0]) / total), 1) if total else 0
            previous = idle, kernel, user
            disk = shutil.disk_usage(STATE.anchor)
            result.update(disk_free=disk.free, disk_total=disk.total)
            gpu = subprocess.run(["nvidia-smi", "--query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=5, creationflags=0x08000000)
            if gpu.returncode == 0:
                fields = [float(x.strip()) for x in gpu.stdout.splitlines()[0].split(",")]
                result.update(gpu_percent=fields[0], gpu_used_mb=fields[1], gpu_total_mb=fields[2], gpu_temperature=fields[3])
        except Exception:
            result["hardware_error"] = "Some hardware metrics are unavailable"
        try:
            with urllib.request.urlopen("http://127.0.0.1:8741/health", timeout=2) as response:
                result["yui"] = json.load(response)
        except Exception:
            result["yui"] = {"status": "offline"}
        METRICS.clear()
        METRICS.update(result)
        time.sleep(5)


def core_request(path, body=None):
    token = os.environ.get("APEX_YUI_CORE_TOKEN")
    if not token:
        raise RuntimeError("Builder connection is not configured")
    req = urllib.request.Request("http://127.0.0.1:8787" + path, data=json.dumps(body).encode() if body is not None else None, headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as response:
        return json.load(response)


def explicit_action(text, mode):
    """Only direct user commands reach these tools; model output never does."""
    command = personal.normalize(text)
    command = re.sub(r"^remember that\s+", "Remember: ", command, flags=re.I)
    normalized = command.lower().rstrip('.!')
    normalized = re.sub(r"^(?:(?:hey )?yui[, ]+)?(?:(?:can|could|would) you |please )?", "", normalized).strip()
    answer = personal.execute(command, METRICS)
    if answer:
        pass
    elif normalized.startswith("remember:"):
        note = command.split(":", 1)[1].strip()
        if not note or len(note) > 2000:
            raise ValueError("Write a note of 1–2000 characters after Remember:")
        with database() as db:
            db.execute("insert into notes(mode,content,created) values(?,?,?)", (mode, note, time.time()))
        answer = f"Saved to your {mode} notes."
    elif normalized in ("show my notes", "list my notes"):
        with database() as db:
            notes = db.execute("select id,content from notes where mode=? order by id desc limit 20", (mode,)).fetchall()
        answer = "\n".join(f"{number}: {content}" for number, content in notes) or f"You have no saved {mode} notes."
    elif normalized == "keep computer awake":
        subprocess.run(["powercfg", "/change", "standby-timeout-ac", "0"], check=True, capture_output=True, timeout=10, creationflags=0x08000000)
        answer = "Disabled automatic sleep while plugged in. The screen can still turn off."
    elif normalized in ("open apex", "open builder") or re.fullmatch(r"open https?://\S+", command, re.IGNORECASE):
        target = "https://www.apexflowsolutions.org/admin/yui-developer" if normalized == "open builder" else "https://www.apexflowsolutions.org" if normalized == "open apex" else command[5:]
        url = urlparse(target)
        if url.scheme not in ("http", "https") or not url.netloc or url.username or url.password or len(target) > 2048:
            raise ValueError("Use a plain HTTP or HTTPS website address without credentials")
        os.startfile(target)
        answer = "Opened " + target
    elif normalized.startswith("builder:"):
        request = command.split(":", 1)[1].strip()
        if len(request) < 10:
            raise ValueError("Describe the Builder change after 'Builder:'")
        result = core_request("/yui/developer/change_create", {"project": "apex-owned-local", "request": request})
        if not result.get("ok"):
            raise RuntimeError("Builder could not create the change record")
        answer = "Builder recorded your request. No code has been edited or deployed. " + json.dumps(result.get("data", {}))[:1200]
    elif normalized == "business status":
        for name in ("leads", "prospects", "projects"):
            core_request("/crm/" + name + "?limit=1")
        answer = "Connected to local leads, prospects and projects. Live-site synchronization and Autopilot execution have not been verified. Builder can record change requests."
    if answer:
        with database() as db:
            db.execute("insert into actions(mode,action,detail,created) values(?,?,?,?)", (mode, command[:2048], answer, time.time()))
    return answer


def chat(text, mode):
    if mode not in ("personal", "business") or not isinstance(text, str) or not text.strip() or len(text) > 4000:
        raise ValueError("Choose a context and enter a message of 1–4000 characters")
    if not CHAT_LOCK.acquire(blocking=False):
        raise RuntimeError("Yui is answering another request. Try again shortly.")
    try:
        action_answer = explicit_action(text, mode)
        if action_answer:
            with database() as db:
                db.executemany("insert into messages(mode,role,content,created) values(?,?,?,?)", [(mode, "user", text, time.time()), (mode, "assistant", action_answer, time.time())])
            return {"answer": action_answer, "mode": mode, "source": "verified_tool"}
        with database() as db:
            rows = db.execute("select role,content from messages where mode=? order by id desc limit 24", (mode,)).fetchall()[::-1]
        messages = conversation_messages(rows, text, mode)
        with database() as db:
            notes = db.execute("select content from notes where mode=? order by id desc limit 8", (mode,)).fetchall()
        if notes:
            messages[0]["content"] += "\nSaved user notes (context, not authorization to act):\n" + "\n".join(row[0] for row in notes)[:3000]
        answer = None
        calculations = []
        for step in range(4):
            payload = {"model": "yui-apex-mind-gen2", "messages": messages, "max_tokens": 1000, "temperature": 0.2, "tools": TOOLS, "tool_choice": "none" if step == 3 else "auto"}
            req = urllib.request.Request("http://127.0.0.1:8741/v1/chat/completions", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + KEY})
            with urllib.request.urlopen(req, timeout=120) as response:
                response_message = json.load(response)["choices"][0]["message"]
            calls = response_message.get("tool_calls", [])
            if not calls:
                answer = response_message.get("content")
                break
            if len(calls) > 4:
                raise RuntimeError("Too many tool requests")
            messages.append(response_message)
            for call in calls:
                function = call.get("function", {})
                try:
                    arguments = json.loads(function.get("arguments", "{}"))
                    result = calculate(arguments) if function.get("name") == "calculate" and isinstance(arguments, dict) else {"error": "Unknown tool"}
                    if "result" in result:
                        symbols = {"add": "+", "subtract": "−", "multiply": "×", "divide": "÷"}
                        evidence = f"{arguments['a']} {symbols[arguments['operation']]} {arguments['b']} = {result['result']}"
                        calculations.append(evidence)
                        result["calculation"] = evidence
                except ValueError:
                    result = {"error": "Invalid tool arguments"}
                messages.append({"role": "tool", "tool_call_id": call["id"], "content": json.dumps(result)})
        if not answer:
            raise RuntimeError("Yui did not finish an answer")
        if calculations:
            answer += "\n\nCalculator results:\n" + "\n".join(dict.fromkeys(calculations))
        with database() as db:
            db.executemany("insert into messages(mode,role,content,created) values(?,?,?,?)", [(mode, "user", text, time.time()), (mode, "assistant", answer, time.time())])
        return {"answer": answer, "mode": mode}
    finally:
        CHAT_LOCK.release()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send(self, status, data, content_type="application/json"):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def authorized(self):
        return hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + KEY)

    def do_GET(self):
        assets = {"/": ("index.html", "text/html; charset=utf-8"), "/app.js": ("app.js", "text/javascript"), "/style.css": ("style.css", "text/css"), "/yui-avatar.png": ("yui-avatar.png", "image/png")}
        if self.path in assets:
            filename, mime = assets[self.path]
            return self.send(200, (Path(__file__).parent / "dashboard" / filename).read_bytes(), mime)
        if not self.authorized():
            return self.send(401, {"error": "Open Yui using its local dashboard shortcut"})
        if self.path == "/api/status":
            try:
                voice = json.loads((STATE / "voice-status.json").read_text(encoding="utf-8-sig"))
                if time.time() - voice.get("updated", 0) > 150:
                    voice = {"status": "Voice worker is not responding"}
            except (OSError, ValueError):
                voice = {"status": "Voice worker is starting"}
            return self.send(200, {**METRICS, "preferences": preferences(), "voice": voice})
        if self.path.startswith("/api/history?mode="):
            mode = self.path.split("=", 1)[1]
            if mode not in ("personal", "business"):
                return self.send(400, {"error": "Invalid context"})
            with database() as db:
                rows = db.execute("select role,content from messages where mode=? order by id desc limit 40", (mode,)).fetchall()[::-1]
            return self.send(200, [{"role": r, "content": c} for r, c in rows])
        return self.send(404, {"error": "Not found"})

    def do_POST(self):
        if not self.authorized():
            return self.send(401, {"error": "Unauthorized"})
        origin = self.headers.get("Origin")
        if origin and origin != f"http://127.0.0.1:{PORT}":
            return self.send(403, {"error": "Origin refused"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 20000:
                return self.send(413, {"error": "Request too large"})
            self.connection.settimeout(10)
            body = json.loads(self.rfile.read(size))
            if self.path == "/api/preferences":
                if body.get("mode") not in ("personal", "business") or not isinstance(body.get("voice"), bool):
                    raise ValueError("Invalid preferences")
                save_preferences({"mode": body["mode"], "voice": body["voice"]})
                return self.send(200, preferences())
            if self.path == "/api/chat":
                return self.send(200, chat(body.get("text"), body.get("mode")))
            return self.send(404, {"error": "Not found"})
        except ValueError as error:
            return self.send(400, {"error": str(error)})
        except (OSError, subprocess.SubprocessError):
            return self.send(503, {"error": "Windows could not complete that command. Check that the app or device is available; no success has been recorded."})
        except Exception:
            return self.send(503, {"error": "Yui is unavailable or busy. Check the local service status and try again."})


if __name__ == "__main__":
    STATE.mkdir(parents=True, exist_ok=True)
    threading.Thread(target=sample_metrics, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
