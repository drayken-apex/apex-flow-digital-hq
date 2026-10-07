"""Yui's minimal, local-only adapter around the pinned Hermes response contract.

This deliberately does not instantiate Hermes' CLI/AIAgent construction path:
that path loads Hermes dotenv, provider, session, memory, and execution surfaces.
"""
from __future__ import annotations

import json
from typing import Any, Callable
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

try:
    from .hermes_types import NormalizedResponse, Usage
except ImportError:  # direct module import in the focused stdlib test
    from hermes_types import NormalizedResponse, Usage

LOCAL_ENDPOINT = "http://127.0.0.1:8741/v1"
YUI_SYSTEM_PROMPT = (
    "You are Yui, Apex Mind: direct, calm, and conversational. Be honest about what you "
    "observed, inferred, or could not verify. Never invent capabilities or claim an action "
    "succeeded without evidence. Business context and authorized READ or DRAFT tools come "
    "from Apex Core; execution, external communication, and durable memory writes are not "
    "available through this adapter."
)


class InferenceUnavailable(RuntimeError):
    """The pinned local model endpoint could not return a response."""


class ToolCallsDisabled(RuntimeError):
    """No Core-authorized tool dispatch is wired into this adapter yet."""


Transport = Callable[[str, dict[str, Any], float], dict[str, Any]]


def _validate_endpoint(endpoint: str) -> str:
    parts = urlsplit(endpoint)
    if (
        parts.scheme != "http"
        or parts.hostname != "127.0.0.1"
        or parts.port != 8741
        or parts.path.rstrip("/") != "/v1"
        or parts.username
        or parts.password
        or parts.query
        or parts.fragment
    ):
        raise ValueError("Yui inference must use the pinned local llama.cpp endpoint")
    return endpoint.rstrip("/")


def _post_json(url: str, body: dict[str, Any], timeout: float) -> dict[str, Any]:
    request = Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(request, timeout=timeout) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict):
        raise ValueError("local inference response must be an object")
    return payload


class YuiHermesAdapter:
    """One-turn local chat adapter; no provider discovery or tool executor is present."""

    def __init__(
        self,
        model: str,
        *,
        endpoint: str = LOCAL_ENDPOINT,
        timeout: float = 30.0,
        transport: Transport | None = None,
    ) -> None:
        self.endpoint = _validate_endpoint(endpoint)
        if not model.strip():
            raise ValueError("a local Yui model name is required")
        self.model = model.strip()
        self.timeout = timeout
        self._transport = transport or _post_json

    def complete(self, messages: list[dict[str, str]]) -> NormalizedResponse:
        if not messages or any(message.get("role") not in {"system", "user", "assistant"} for message in messages):
            raise ValueError("messages must contain only system, user, or assistant turns")
        request_messages = [{"role": "system", "content": YUI_SYSTEM_PROMPT}, *messages]
        body = {"model": self.model, "messages": request_messages, "stream": False}
        try:
            response = self._transport(self.endpoint + "/chat/completions", body, self.timeout)
        except Exception as exc:
            raise InferenceUnavailable("local Yui inference is unavailable; no fallback was attempted") from exc
        try:
            choice = response["choices"][0]
            message = choice["message"]
            if message.get("tool_calls"):
                raise ToolCallsDisabled("Core READ/DRAFT tools are not connected; tool execution is disabled")
            content = message.get("content")
            if content is not None and not isinstance(content, str):
                raise ValueError("assistant content must be text")
            usage_data = response.get("usage", {})
            usage = Usage(
                prompt_tokens=int(usage_data.get("prompt_tokens") or 0),
                completion_tokens=int(usage_data.get("completion_tokens") or 0),
                total_tokens=int(usage_data.get("total_tokens") or 0),
            )
            return NormalizedResponse(
                content=content,
                tool_calls=None,
                finish_reason=choice.get("finish_reason") or "stop",
                usage=usage,
            )
        except ToolCallsDisabled:
            raise
        except Exception as exc:
            raise ValueError("local inference returned an invalid chat-completions response") from exc
