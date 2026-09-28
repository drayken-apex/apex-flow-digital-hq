"""Private CPU speech synthesis; model stays loaded between requests."""
import hmac
import io
import json
import os
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
from kokoro_onnx import Kokoro
import soundfile
import numpy as np
import onnxruntime as ort

KEY = os.environ["APEX_INFERENCE_API_KEY"]
root = Path(os.environ["APEX_YUI_STATE"]) / "speech-model"
os.environ["ONNX_PROVIDER"] = "CPUExecutionProvider"
options = ort.SessionOptions()
options.intra_op_num_threads = 2
options.inter_op_num_threads = 1
session = ort.InferenceSession(str(root / "kokoro-v1.0.onnx"), sess_options=options, providers=["CPUExecutionProvider"])
model = Kokoro.from_session(session, str(root / "voices-v1.0.bin"))


class CompatibleSession:
    """kokoro-onnx 0.4.7 sends integer speed to newer float-input exports."""
    def __init__(self, session): self.session = session
    def get_inputs(self): return self.session.get_inputs()
    def run(self, outputs, inputs):
        inputs = dict(inputs)
        speed = next((item for item in self.get_inputs() if item.name == "speed"), None)
        if speed and speed.type == "tensor(float)":
            inputs["speed"] = np.asarray(inputs["speed"], dtype=np.float32)
        return self.session.run(outputs, inputs)


model.sess = CompatibleSession(model.sess)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_): pass

    def do_POST(self):
        self.connection.settimeout(10)
        if not hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + KEY):
            self.send_error(401)
            return
        if self.path != "/speak" or self.headers.get("Origin"):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 10000: raise ValueError()
            text = json.loads(self.rfile.read(length)).get("text")
            if not isinstance(text, str) or not 0 < len(text) <= 1000: raise ValueError()
            samples, rate = model.create(text, voice="af_heart", speed=1.0, lang="en-us")
            stream = io.BytesIO()
            soundfile.write(stream, samples, rate, format="WAV", subtype="PCM_16")
            data = stream.getvalue()
            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
        except (ValueError, TypeError):
            self.send_error(400, "Use 1-1000 characters")
        except Exception:
            self.send_error(503, "Local speech synthesis unavailable")


HTTPServer(("127.0.0.1", 8743), Handler).serve_forever()
