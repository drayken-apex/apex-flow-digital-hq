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
                self.assertEqual(dashboard.explicit_action(phrase, "personal"), "Opened Opera GX.")
            self.assertEqual(launch.call_count, 3)
            self.assertIsNone(dashboard.explicit_action("Explain how to open opera gx", "personal"))
            self.assertIsNone(dashboard.explicit_action("open file:///C:/Windows/cmd.exe", "personal"))
            self.assertEqual(launch.call_count, 3)

    def test_no_credential_urls_and_separate_history(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(dashboard, "STATE", Path(temp)), patch.object(dashboard.os, "startfile") as launch:
            with self.assertRaises(ValueError):
                dashboard.explicit_action("open https://user:password@example.com", "personal")
            launch.assert_not_called()
            with dashboard.database() as db:
                db.execute("insert into messages(mode,role,content,created) values('personal','user','private',0)")
                self.assertEqual(db.execute("select count(*) from messages where mode='business'").fetchone()[0], 0)
