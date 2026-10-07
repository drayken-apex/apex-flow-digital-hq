import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("self_hosted_auth_rehearsal", ROOT / "scripts" / "self_hosted_auth_rehearsal.py")
rehearsal = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(rehearsal)

class RehearsalSafetyTests(unittest.TestCase):
    def base_env(self, directory):
        return {
            "AUTH_REHEARSAL_DB_PORT": "55432",
            "AUTH_REHEARSAL_BACKUP_DIR": str(directory),
            "AUTH_REHEARSAL_DATABASE_URL": "postgres://postgres:test-only-password@127.0.0.1:55432/postgres",
            "AUTH_REHEARSAL_RESTORE_DATABASE_URL": "postgres://postgres:test-only-password@127.0.0.1:55432/postgres",
            "AUTH_REHEARSAL_EXPORT_CONFIRM": "export-auth-rehearsal-only",
            "AUTH_REHEARSAL_RESTORE_CONFIRM": "restore-auth-rehearsal-only",
            "PATH": "",
        }

    def test_remote_host_and_wrong_port_are_rejected(self):
        env = self.base_env(Path(tempfile.gettempdir()))
        env["AUTH_REHEARSAL_DATABASE_URL"] = "postgres://postgres:secret@db.example.test:5432/postgres"
        with self.assertRaisesRegex(ValueError, "loopback"):
            rehearsal._connection("AUTH_REHEARSAL_DATABASE_URL", env)
        env["AUTH_REHEARSAL_DATABASE_URL"] = "postgres://postgres:secret@127.0.0.1:5432/postgres"
        with self.assertRaisesRegex(ValueError, "loopback"):
            rehearsal._connection("AUTH_REHEARSAL_DATABASE_URL", env)

    def test_export_requires_explicit_confirmation_and_does_not_log_password(self):
        with tempfile.TemporaryDirectory() as temp:
            env = self.base_env(Path(temp))
            env["AUTH_REHEARSAL_EXPORT_CONFIRM"] = ""
            with self.assertRaisesRegex(ValueError, "confirmation"):
                rehearsal.export_rehearsal("rehearsal.dump", env)
            env["AUTH_REHEARSAL_EXPORT_CONFIRM"] = "export-auth-rehearsal-only"
            def run(command, *, stdout, check, env):
                self.assertNotIn("test-only-password", command)
                self.assertEqual(env["PGPASSWORD"], "test-only-password")
                stdout.write(b"fixture dump")
            with patch.object(rehearsal.subprocess, "run", side_effect=run):
                result = rehearsal.export_rehearsal("rehearsal.dump", env)
            self.assertEqual(result.read_bytes(), b"fixture dump")
            self.assertTrue(result.is_file())

    def test_export_refuses_overwrite_and_repository_backup_dir(self):
        with tempfile.TemporaryDirectory() as temp:
            env = self.base_env(Path(temp))
            dest = Path(temp) / "exists.dump"
            dest.write_bytes(b"keep")
            with patch.object(rehearsal.subprocess, "run") as run:
                with self.assertRaises(FileExistsError):
                    rehearsal.export_rehearsal("exists.dump", env)
                run.assert_not_called()
            env["AUTH_REHEARSAL_BACKUP_DIR"] = str(ROOT / "var" / "backup")
            with self.assertRaisesRegex(ValueError, "outside the repository"):
                rehearsal._backup_path("safe.dump", env)

    def test_restore_requires_confirmation_and_only_targets_local_rehearsal(self):
        with tempfile.TemporaryDirectory() as temp:
            env = self.base_env(Path(temp))
            backup = Path(temp) / "rehearsal.dump"
            backup.write_bytes(b"fixture dump")
            env["AUTH_REHEARSAL_RESTORE_CONFIRM"] = ""
            with patch.object(rehearsal.subprocess, "run") as run:
                with self.assertRaisesRegex(ValueError, "confirmation"):
                    rehearsal.restore_rehearsal("rehearsal.dump", env)
                run.assert_not_called()
            env["AUTH_REHEARSAL_RESTORE_CONFIRM"] = "restore-auth-rehearsal-only"
            env["AUTH_REHEARSAL_RESTORE_DATABASE_URL"] = "postgres://postgres:secret@203.0.113.8:5432/postgres"
            with patch.object(rehearsal.subprocess, "run") as run:
                with self.assertRaisesRegex(ValueError, "loopback"):
                    rehearsal.restore_rehearsal("rehearsal.dump", env)
                run.assert_not_called()

if __name__ == "__main__":
    unittest.main()
