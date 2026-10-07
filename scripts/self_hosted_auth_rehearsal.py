"""Safe export/restore helpers for the isolated self-hosted Auth rehearsal DB.

This script intentionally never loads .env. It only accepts a loopback PostgreSQL
connection on the dedicated rehearsal port and never prints connection values.
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit

_CONFIRM_EXPORT = "export-auth-rehearsal-only"
_CONFIRM_RESTORE = "restore-auth-rehearsal-only"
_FILENAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*\.dump$")


def _connection(env_name: str, env: dict[str, str] | None = None) -> tuple[list[str], dict[str, str]]:
    variables = os.environ if env is None else env
    value = variables.get(env_name, "")
    try:
        parsed = urlsplit(value)
        port = parsed.port
    except ValueError as exc:
        raise ValueError(f"{env_name} must be a local rehearsal database URL") from exc
    expected_port = int(variables.get("AUTH_REHEARSAL_DB_PORT", "55432"))
    database = parsed.path.removeprefix("/")
    if (
        parsed.scheme not in {"postgres", "postgresql"}
        or parsed.hostname not in {"127.0.0.1", "localhost"}
        or port != expected_port
        or database != "postgres"
        or not parsed.username
        or not parsed.password
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError(f"{env_name} must target the loopback auth-rehearsal database only")
    command_args = [
        "--host", parsed.hostname,
        "--port", str(port),
        "--username", unquote(parsed.username),
        "--dbname", database,
    ]
    child_env = {
        "PATH": variables.get("PATH", ""),
        "PGPASSWORD": unquote(parsed.password),
        "PGSSLMODE": "disable",
    }
    return command_args, child_env


def _backup_path(filename: str, env: dict[str, str] | None = None) -> Path:
    variables = os.environ if env is None else env
    if not _FILENAME.fullmatch(filename):
        raise ValueError("backup name must be a simple .dump filename")
    directory_text = variables.get("AUTH_REHEARSAL_BACKUP_DIR", "")
    if not directory_text:
        raise ValueError("AUTH_REHEARSAL_BACKUP_DIR must point outside the repository")
    directory = Path(directory_text).expanduser().resolve()
    repo_root = Path(__file__).resolve().parents[1]
    if directory == repo_root or repo_root in directory.parents:
        raise ValueError("backup directory must be outside the repository")
    directory.mkdir(parents=True, exist_ok=True)
    return directory / filename


def export_rehearsal(filename: str, env: dict[str, str] | None = None) -> Path:
    variables = os.environ if env is None else env
    if variables.get("AUTH_REHEARSAL_EXPORT_CONFIRM") != _CONFIRM_EXPORT:
        raise ValueError("explicit rehearsal export confirmation is required")
    connection, child_env = _connection("AUTH_REHEARSAL_DATABASE_URL", variables)
    destination = _backup_path(filename, variables)
    if destination.exists():
        raise FileExistsError("backup exists; choose a new filename")
    command = ["pg_dump", *connection, "--format=custom", "--no-owner", "--no-privileges"]
    try:
        with destination.open("xb") as output:
            subprocess.run(command, stdout=output, check=True, env=child_env)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return destination


def restore_rehearsal(filename: str, env: dict[str, str] | None = None) -> None:
    variables = os.environ if env is None else env
    if variables.get("AUTH_REHEARSAL_RESTORE_CONFIRM") != _CONFIRM_RESTORE:
        raise ValueError("explicit destructive rehearsal restore confirmation is required")
    connection, child_env = _connection("AUTH_REHEARSAL_RESTORE_DATABASE_URL", variables)
    backup = _backup_path(filename, variables)
    if not backup.is_file():
        raise FileNotFoundError("rehearsal backup file not found")
    command = [
        "pg_restore", *connection, "--clean", "--if-exists", "--no-owner", "--no-privileges", str(backup)
    ]
    subprocess.run(command, check=True, env=child_env)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    subparsers = parser.add_subparsers(dest="action", required=True)
    export_parser = subparsers.add_parser("export")
    export_parser.add_argument("filename")
    restore_parser = subparsers.add_parser("restore")
    restore_parser.add_argument("filename")
    args = parser.parse_args(argv)
    try:
        if args.action == "export":
            output = export_rehearsal(args.filename)
            print(f"Exported isolated auth rehearsal database to {output}")
        else:
            restore_rehearsal(args.filename)
            print("Restored isolated auth rehearsal database")
        return 0
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        print(f"Rehearsal operation refused or failed: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
