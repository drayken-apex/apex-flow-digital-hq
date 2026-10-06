import importlib.util
import http.client
import threading
import unittest

if importlib.util.find_spec("torch") is None:
    raise unittest.SkipTest(
        "API route tests require the optional PyTorch runtime; this runner does not provide it."
    )

from apex_mind import api_server as api


class HttpGuards(unittest.TestCase):
    def test_completion_guards(self):
        api.API_KEY = "test-key-" + "x" * 32
        original = api.completion_payload
        api.completion_payload = lambda body: {"choices": []}
        server = api.ThreadingHTTPServer(("127.0.0.1", 0), api.Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        def request(headers=None, body="{}"):
            conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=5)
            try:
                conn.request("POST", "/v1/chat/completions", body, headers or {})
                response = conn.getresponse()
                response.read()
                return response.status
            finally:
                conn.close()

        headers = {"Authorization": "Bearer " + api.API_KEY}
        try:
            self.assertEqual(request(), 401)
            self.assertEqual(request(headers), 200)
            self.assertEqual(request({**headers, "Content-Length": "1048577"}), 413)
            api.INFERENCE_LOCK.acquire()
            try:
                self.assertEqual(request(headers), 503)
            finally:
                api.INFERENCE_LOCK.release()
            self.assertEqual(request(headers), 200)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()
            api.completion_payload = original
