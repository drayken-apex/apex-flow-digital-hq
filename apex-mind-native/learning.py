"""Local, source-backed file memory. No model training or external upload."""
import json
import os
from pathlib import Path
import re
import sqlite3
import threading
import time

TEXT_TYPES = {".txt", ".md", ".rst", ".py", ".ts", ".tsx", ".js", ".jsx", ".html", ".css", ".sql", ".ps1"}
SKIP = {"appdata", ".git", ".ssh", ".aws", ".azure", ".codex", "node_modules", ".venv", "venv", "models",
        "windows", "program files", "program files (x86)", "programdata", "dist", "build", "coverage", "__pycache__", "backups", ".cache", ".npm", "site-packages"}
LOCK = threading.Lock()


def safe_file(path):
    name = path.name.lower()
    return (path.suffix.lower() in TEXT_TYPES and not any(part.lower() in SKIP for part in path.parts)
            and not re.search(r"(?:^\.env|secret|credential|password|token|private.?key|recovery.?key)", name))


def redact(text):
    return "\n".join("[credential-like line omitted]" if re.search(r"(?i)(?:api[_ -]?key|access[_ -]?token|secret|password|authorization)\s*[:=]|-----BEGIN.*PRIVATE KEY", line) else line for line in text.splitlines())


def connect(state):
    db = sqlite3.connect(Path(state) / "learning.sqlite", timeout=15)
    db.execute("create virtual table if not exists files using fts5(path UNINDEXED, content)")
    return db


def roots(state):
    config = Path(state) / "learning-roots.json"
    if config.exists(): return [Path(p) for p in json.loads(config.read_text(encoding="utf-8-sig"))]
    result = [Path(p) for p in (r"C:\Apex", r"C:\ai_projects") if Path(p).is_dir()]
    result += [Path(os.environ["USERPROFILE"]) / name for name in ("Documents", "Desktop", "Downloads")]
    return result


def status(state):
    try: return json.loads((Path(state) / "learning-status.json").read_text())
    except (OSError, ValueError): return {"state": "not indexed", "files": 0}


def record_status(state, data):
    temp = Path(state) / "learning-status.tmp"
    temp.write_text(json.dumps(data))
    temp.replace(Path(state) / "learning-status.json")


def refresh(state):
    if not LOCK.acquire(blocking=False): return False
    def run():
        started = time.time()
        count, skipped, examined = 0, 0, 0
        try:
            record_status(state, {"state": "indexing", "files": 0, "started": started})
            candidates = {}
            for root in roots(state):
                if not root.is_dir(): continue
                for folder, dirs, files in os.walk(root, followlinks=False):
                    dirs[:] = [d for d in dirs if d.lower() not in SKIP and not os.path.isjunction(Path(folder) / d)
                               and not (Path(folder) / d).is_symlink() and not str(Path(folder) / d).lower().startswith(str(Path(state)).lower())]
                    for name in files:
                        examined += 1
                        path = Path(folder) / name
                        if safe_file(path) and not path.is_symlink():
                            try:
                                info = path.stat()
                                if 0 < info.st_size <= 300000: candidates[str(path)] = info.st_mtime
                            except OSError: skipped += 1
                    if examined >= 60000 or time.time() - started > 25: break
                if examined >= 60000 or time.time() - started > 25: break
            db = connect(state)
            try:
                with db:
                    db.execute("delete from files")
                    for name, _ in sorted(candidates.items(), key=lambda entry: entry[1], reverse=True)[:2500]:
                        try:
                            content = redact(Path(name).read_text(encoding="utf-8", errors="replace")[:24000])
                            db.execute("insert into files(path,content) values(?,?)", (name, content))
                            count += 1
                        except OSError: skipped += 1
            finally: db.close()
            record_status(state, {"state": "ready", "files": count, "skipped": skipped, "examined": examined,
                                 "updated": time.time(), "bounded": True, "roots": [str(p) for p in roots(state)]})
        except Exception as error:
            record_status(state, {"state": "failed", "files": count, "error": str(error)[:200]})
        finally: LOCK.release()
    threading.Thread(target=run, daemon=True).start()
    return True


def search(state, query):
    stop = {"what", "where", "when", "which", "that", "this", "with", "from", "have", "does", "about", "please", "could", "would", "your", "yui"}
    terms = [word for word in re.findall(r"[\w]{3,}", query.lower()) if word not in stop][:10]
    if not terms: return []
    db = connect(state)
    try:
        rows = db.execute("select path, snippet(files,1,'','', ' … ',48) from files where files match ? order by rank limit 4",
                          (" OR ".join('"' + term + '"' for term in terms),)).fetchall()
        return [{"path": path, "excerpt": excerpt[:700]} for path, excerpt in rows if Path(path).is_file()]
    finally: db.close()


def read_file(name):
    path = Path(name.strip().strip('"'))
    if not path.is_absolute(): raise ValueError("Give the full path of an existing local text or source file.")
    path = path.resolve()
    if not path.is_absolute() or not path.is_file(): raise ValueError("Give the full path of an existing local text or source file.")
    if str(path).startswith("\\\\") or not safe_file(path): raise ValueError("That file type or credential location is excluded from learning.")
    if path.stat().st_size > 300000: raise ValueError("Choose a text file smaller than 300 KB.")
    return {"path": str(path), "content": redact(path.read_text(encoding="utf-8", errors="replace"))[:14000]}
