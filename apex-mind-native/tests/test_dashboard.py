import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

os.environ.setdefault("APEX_YUI_STATE", tempfile.gettempdir())
os.environ.setdefault("APEX_INFERENCE_API_KEY", "test-only-key-" + "x" * 32)
import dashboard


class ComputerTools(unittest.TestCase):
    def test_calculator_decimal_and_invalid_inputs(self):
        self.assertEqual(dashboard.calculate({"a": "0.1", "b": "0.2", "operation": "add"}), {"result": "0.3"})
        for a, b, operation in [("1", "0", "divide"), ("NaN", "1", "add"), ("1e999999", "1", "add"), ("__import__('os')", "1", "add")]:
            self.assertIn("error", dashboard.calculate({"a": a, "b": b, "operation": operation}))

    def test_context_keeps_complete_recent_messages(self):
        recent = "Important requirement " * 100
        messages = dashboard.conversation_messages([("user", "old" * 4000), ("assistant", recent)], "continue", "personal")
        self.assertEqual(messages[1]["content"], recent)
        self.assertEqual(len(messages), 3)
        self.assertIn("specific authorization", messages[0]["content"])

    def test_business_page_count_is_not_presented_as_total(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)), patch.object(dashboard, "core_request", return_value={"rows": [{}], "count": 1}):
            answer = dashboard.explicit_action("Business status", "business")
            self.assertIn("Connected", answer)
            self.assertNotIn("1 prospects", answer)

    def test_only_explicit_commands_launch_apps(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)), patch.object(Path, "is_file", return_value=True), patch.object(dashboard.subprocess, "Popen") as launch:
            for phrase in ("Open Opera GX", "can you open operah gx", "Hey Yui, open opera gx"):
                self.assertIn("launch request for opera gx", dashboard.explicit_action(phrase, "personal"))
            self.assertEqual(launch.call_count, 3)
            self.assertIsNone(dashboard.explicit_action("Explain how to open opera gx", "personal"))
            self.assertIn("don't have", dashboard.explicit_action("open file:///C:/Windows/cmd.exe", "personal"))
            self.assertEqual(launch.call_count, 3)

    def test_no_credential_urls_and_separate_history(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)), patch.object(dashboard.os, "startfile") as launch:
            with self.assertRaises(ValueError):
                dashboard.explicit_action("open https://user:password@example.com", "personal")
            launch.assert_not_called()
            with dashboard.database() as db:
                db.execute("insert into messages(mode,role,content,created) values('personal','user','private',0)")
                self.assertEqual(db.execute("select count(*) from messages where mode='business'").fetchone()[0], 0)

    def test_notes_stay_in_selected_context(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)):
            dashboard.explicit_action("Remember: personal test note", "personal")
            self.assertIn("personal test note", dashboard.explicit_action("Show my notes", "personal"))
            self.assertNotIn("personal test note", dashboard.explicit_action("Show my notes", "business"))

    def test_direct_commands_preserve_url_case_and_reject_shell_injection(self):
        with patch.object(dashboard.os, "startfile") as launch, patch.object(dashboard.subprocess, "run") as run:
            dashboard.personal.execute("Hey Yui, could you please open https://example.com/MyPage", {})
            launch.assert_called_once_with("https://example.com/MyPage")
            self.assertIsNone(dashboard.personal.execute("set screen timeout to 5 minutes; shutdown /s", {}))
            with self.assertRaises(ValueError):
                dashboard.personal.execute("set screen timeout to 0 minutes", {})
            run.assert_not_called()

    def test_launch_failures_do_not_record_success(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)), patch.object(dashboard.personal, "app_path", return_value=Path("fake.exe")), patch.object(dashboard.subprocess, "Popen", side_effect=OSError("failed")):
            with self.assertRaises(OSError): dashboard.explicit_action("Open notepad", "personal")
            with dashboard.database() as db:
                self.assertEqual(db.execute("select count(*) from actions").fetchone()[0], 0)
