"""On-demand local computer observations and bounded audio controls.

Runs in the separate computer venv, releases OCR memory after every request.
Screenshots remain in memory. No network inference, arbitrary commands or clicks.
"""
import contextlib
import ctypes
from ctypes import wintypes
import json
import platform
import sys
import time


def windows():
    user = ctypes.windll.user32
    user.GetForegroundWindow.restype = wintypes.HWND
    user.IsWindowVisible.argtypes = [wintypes.HWND]
    user.GetWindowTextLengthW.argtypes = [wintypes.HWND]
    user.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    user.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    active = user.GetForegroundWindow()
    result = []
    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def visit(handle, _):
        if user.IsWindowVisible(handle) and len(result) < 40:
            length = user.GetWindowTextLengthW(handle)
            if length:
                title = ctypes.create_unicode_buffer(min(length + 1, 512))
                user.GetWindowTextW(handle, title, len(title))
                pid = wintypes.DWORD()
                user.GetWindowThreadProcessId(handle, ctypes.byref(pid))
                result.append({"title": title.value, "pid": pid.value, "foreground": handle == active})
        return True
    user.EnumWindows(visit, 0)
    return result


def inventory():
    import psutil
    running = []
    for proc in psutil.process_iter(["pid", "name", "memory_info"]):
        try:
            info = proc.info
            running.append({"pid": info["pid"], "name": info["name"], "ram_mb": round(info["memory_info"].rss / 1024**2)})
        except (psutil.Error, TypeError, AttributeError): pass
    return {"observed_at": time.time(), "os": platform.platform(), "cpu_threads": psutil.cpu_count(),
            "ram_percent": psutil.virtual_memory().percent, "windows": windows(),
            "largest_processes": sorted(running, key=lambda p: p["ram_mb"], reverse=True)[:15]}


def engine():
    from rapidocr import RapidOCR
    return RapidOCR(params={"Global.log_level": "error", "EngineConfig.onnxruntime.intra_op_num_threads": 2,
                            "EngineConfig.onnxruntime.inter_op_num_threads": 1})


def screen():
    import mss
    import numpy as np
    import cv2
    reader = engine()
    displays = []
    with mss.mss() as capture:
        for index, monitor in enumerate(capture.monitors[1:9], 1):
            pixels = np.asarray(capture.grab(monitor))[:, :, :3]
            if max(pixels.shape[:2]) > 2200:
                factor = 2200 / max(pixels.shape[:2])
                pixels = cv2.resize(pixels, None, fx=factor, fy=factor)
            found = reader(pixels)
            lines = [str(text) for text, score in zip(found.txts or [], found.scores or []) if score >= .55]
            displays.append({"display": index, "width": monitor["width"], "height": monitor["height"],
                             "text": "\n".join(lines)[:5000], "line_count": len(lines)})
    return {"observed_at": time.time(), "method": "Local OCR of visible monitor pixels; not visual understanding",
            "windows": windows(), "displays": displays, "limitations": "Hidden/minimized content and graphics are not read. OCR may misread text."}


def audio(action, value=None):
    from pycaw.pycaw import AudioUtilities
    endpoint = AudioUtilities.GetSpeakers().EndpointVolume
    if action == "volume":
        value = int(value)
        if not 0 <= value <= 100: raise ValueError("Volume must be 0–100")
        endpoint.SetMasterVolumeLevelScalar(value / 100, None)
    elif action in ("mute", "unmute"):
        endpoint.SetMute(action == "mute", None)
    elif action != "audio-status": raise ValueError("Unknown audio action")
    return {"volume": round(endpoint.GetMasterVolumeLevelScalar() * 100), "muted": bool(endpoint.GetMute())}


def main():
    action = sys.argv[1]
    if action == "screen": return screen()
    if action == "inventory": return inventory()
    if action in ("volume", "mute", "unmute", "audio-status"):
        return audio(action, sys.argv[2] if len(sys.argv) > 2 else None)
    if action == "self-test":
        from PIL import Image, ImageDraw, ImageFont
        picture = Image.new("RGB", (850, 180), "white")
        ImageDraw.Draw(picture).text((30, 45), "YUI SCREEN TEST 391", fill="black", font=ImageFont.truetype("arial.ttf", 36))
        result = engine()(picture)
        return {"text": " ".join(result.txts or [])}
    raise ValueError("Unknown computer request")


if __name__ == "__main__":
    try:
        with contextlib.redirect_stdout(sys.stderr): result = main()
        print(json.dumps({"ok": True, "data": result}, ensure_ascii=True))
    except Exception as error:
        print(json.dumps({"ok": False, "error": type(error).__name__ + ": " + str(error)[:400]}))
        sys.exit(1)
