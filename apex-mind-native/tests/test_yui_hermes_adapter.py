import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "agent"))
from yui_hermes_adapter import InferenceUnavailable, ToolCallsDisabled, YuiHermesAdapter
from hermes_types import NormalizedResponse


class YuiHermesAdapterTests(unittest.TestCase):
    def test_local_model_contract_and_yui_persona(self):
        captured = {}

        def transport(url, body, timeout):
            captured.update(url=url, body=body, timeout=timeout)
            return {
                "choices": [{"message": {"content": "Grounded answer", "tool_calls": []}, "finish_reason": "stop"}],
                "usage": {"prompt_tokens": 4, "completion_tokens": 2, "total_tokens": 6},
            }

        result = YuiHermesAdapter("yui-local", transport=transport).complete([{"role": "user", "content": "hello"}])
        self.assertIsInstance(result, NormalizedResponse)
        self.assertEqual(captured["url"], "http://127.0.0.1:8741/v1/chat/completions")
        self.assertEqual(captured["body"]["model"], "yui-local")
        self.assertFalse(captured["body"]["stream"])
        self.assertNotIn("tools", captured["body"])
        self.assertIn("You are Yui", captured["body"]["messages"][0]["content"])
        self.assertEqual(result.content, "Grounded answer")
        self.assertEqual(result.usage.total_tokens, 6)

    def test_rejects_nonlocal_or_moved_endpoint_before_call(self):
        called = []
        with self.assertRaises(ValueError):
            YuiHermesAdapter(
                "yui-local",
                endpoint="https://api.example.test/v1",
                transport=lambda *args: called.append(args),
            )
        self.assertEqual(called, [])

    def test_tool_calls_fail_closed_without_dispatch(self):
        adapter = YuiHermesAdapter(
            "yui-local",
            transport=lambda *args: {
                "choices": [{"message": {"content": None, "tool_calls": [{"function": {"name": "shell"}}]}}]
            },
        )
        with self.assertRaises(ToolCallsDisabled):
            adapter.complete([{"role": "user", "content": "run a command"}])

    def test_unreachable_local_model_has_no_fallback(self):
        adapter = YuiHermesAdapter(
            "yui-local",
            transport=lambda *args: (_ for _ in ()).throw(OSError("connection refused")),
        )
        with self.assertRaisesRegex(InferenceUnavailable, "no fallback was attempted"):
            adapter.complete([{"role": "user", "content": "hello"}])

    def test_rejects_hermes_or_unknown_tool_roles(self):
        adapter = YuiHermesAdapter("yui-local", transport=lambda *args: {})
        with self.assertRaises(ValueError):
            adapter.complete([{"role": "tool", "content": "data"}])


if __name__ == "__main__":
    unittest.main()
