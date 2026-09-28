from __future__ import annotations

import os
import hmac
import threading
import argparse
import json
import re
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from apex_mind.engine import (
    YuiEngine,
    YuiRequest,
)
from apex_mind.runtime import (
    build_default_runtime,
)


HOST = "127.0.0.1"
PORT = int(os.environ.get("APEX_MIND_PORT", "8741"))
API_KEY = os.environ.get("APEX_INFERENCE_API_KEY", "")
INFERENCE_LOCK = threading.Lock()

MODEL_NAME = "yui-apex-mind-gen2"


def build_engine():
    runtime = build_default_runtime()

    return YuiEngine(
        runtime
    )


ENGINE = None


def get_engine():
    global ENGINE

    if ENGINE is None:
        print(
            "Loading Yui into Apex Mind..."
        )

        ENGINE = build_engine()

        print(
            "Yui model loaded."
        )

    return ENGINE


def latest_user_message(
    messages,
):
    for message in reversed(messages):

        if (
            message.get("role")
            == "user"
        ):
            return str(
                message.get(
                    "content",
                    "",
                )
            )

    return ""



def apex_one_context(messages):
    latest_user_index = -1

    for index, message in enumerate(messages):
        if message.get("role") == "user":
            latest_user_index = index

    if latest_user_index < 0:
        return ""

    system_parts = []

    for message in messages:
        if message.get("role") != "system":
            continue

        content = str(
            message.get(
                "content",
                "",
            )
            or ""
        ).strip()

        if content:
            system_parts.append(content)

    system_text = "\n".join(
        system_parts
    )

    # Yui Gen 2 currently has a 1024-token context.
    # Preserve both the beginning and end of Apex's
    # system instructions rather than overflowing it.
    if len(system_text) > 1200:
        system_text = (
            system_text[:400]
            + "\n...[system context shortened]...\n"
            + system_text[-800:]
        )

    history_parts = []

    start = max(
        0,
        latest_user_index - 8,
    )

    for message in messages[
        start:latest_user_index
    ]:
        role = str(
            message.get(
                "role",
                "",
            )
        )

        if role == "system":
            continue

        content = str(
            message.get(
                "content",
                "",
            )
            or ""
        ).strip()

        if content:
            history_parts.append(
                f"{role.upper()}: {content}"
            )

    history_text = "\n".join(
        history_parts
    )

    if len(history_text) > 900:
        history_text = (
            history_text[-900:]
        )

    parts = []

    if system_text:
        parts.append(
            "APEX ONE SYSTEM CONTEXT:\n"
            + system_text
        )

    if history_text:
        parts.append(
            "RECENT CONVERSATION:\n"
            + history_text
        )

    return "\n\n".join(parts)


def available_tool_names(body):
    names = set()

    for tool in body.get("tools", []) or []:
        if not isinstance(tool, dict):
            continue

        function = tool.get("function", {}) or {}
        name = function.get("name")

        if isinstance(name, str) and name:
            names.add(name)

    return names


def clean_action_title(value):
    """
    Keep action arguments limited to the user's intended title.

    This prevents prior assistant text, permission messages,
    newlines, or other conversation material from becoming part
    of a database record.
    """
    title = str(value or "").strip()

    stop_phrases = (
        "\n",
        "\r",
        "i can't make that change because",
        "actions are off for this message",
        "turn on 'let apex act'",
        'turn on "let apex act"',
    )

    lower = title.lower()

    for phrase in stop_phrases:
        index = lower.find(phrase.lower())

        if index >= 0:
            title = title[:index]
            lower = title.lower()

    title = re.sub(
        r"\s+",
        " ",
        title,
    ).strip(" .:-\"'")

    return title[:160]


def looks_like_gibberish(value):
    """
    Reject obviously corrupted Gen2 output rather than showing
    nonsense to the person using Yui.
    """
    text = str(value or "").strip()

    if not text:
        return True

    compact = re.sub(
        r"[^A-Za-z]",
        "",
        text,
    ).upper()

    if (
        "IMIMIMIM" in compact
        or "CACACACA" in compact
        or "SISISISI" in compact
    ):
        return True

    words = re.findall(
        r"[A-Za-z]+",
        text.lower(),
    )

    if len(words) >= 12:
        unique_ratio = (
            len(set(words))
            / len(words)
        )

        short_ratio = (
            sum(
                len(word) <= 3
                for word in words
            )
            / len(words)
        )

        if (
            unique_ratio < 0.35
            and short_ratio > 0.65
        ):
            return True

    return False


def select_apex_tool(
    user_text,
    available,
):
    """
    Deterministic first-stage tool selection.

    Apex One remains responsible for authorization,
    RLS and actual execution.
    """

    text = user_text.lower()

    def allowed(name):
        return name in available

    # Demand comes before generic prospect matching.
    if (
        allowed("list_demand_requests")
        and (
            "demand request" in text
            or "demand signal" in text
            or "detected demand" in text
        )
    ):
        return (
            "list_demand_requests",
            {},
        )

    if (
        allowed("pipeline_snapshot")
        and (
            "where do we stand" in text
            or "pipeline snapshot" in text
            or "pipeline status" in text
            or "business snapshot" in text
            or "what needs my attention" in text
            or "needs my attention" in text
            or "what should i focus on" in text
            or "what should we focus on" in text
            or "what should i do next" in text
            or "what should we do next" in text
            or "top priorities" in text
            or "current priorities" in text
            or "priorities right now" in text
        )
    ):
        return (
            "pipeline_snapshot",
            {},
        )

    if (
        allowed("revenue_summary")
        and (
            "revenue" in text
            or "how much have we made" in text
            or "money have we made" in text
            or "sales total" in text
        )
    ):
        args = {}

        match = re.search(
            r"(?:last|past)\s+(\d+)\s+days?",
            text,
        )

        if match:
            args["days"] = int(
                match.group(1)
            )

        return (
            "revenue_summary",
            args,
        )

    if (
        allowed("search_leads")
        and (
            "lead" in text
            or "leads" in text
        )
    ):
        args = {}

        for status in (
            "new",
            "contacted",
            "qualified",
            "converted",
            "lost",
            "consultation_scheduled",
        ):
            if status.replace("_", " ") in text:
                args["status"] = status
                break

        return (
            "search_leads",
            args,
        )

    if (
        allowed("search_prospects")
        and (
            "prospect" in text
            or "prospects" in text
        )
    ):
        return (
            "search_prospects",
            {},
        )

    if (
        allowed("list_projects")
        and (
            "project" in text
            or "projects" in text
        )
    ):
        return (
            "list_projects",
            {},
        )

    if (
        allowed("list_invoices")
        and (
            "invoice" in text
            or "invoices" in text
        )
    ):
        return (
            "list_invoices",
            {},
        )

    if (
        allowed("list_notifications")
        and (
            "notification" in text
            or "notifications" in text
        )
    ):
        return (
            "list_notifications",
            {},
        )

    if (
        allowed("remember")
        and (
            "remember that" in text
            or "remember this" in text
        )
    ):
        content = user_text

        for prefix in (
            "remember that",
            "remember this",
        ):
            index = text.find(prefix)

            if index >= 0:
                content = user_text[
                    index + len(prefix):
                ].strip(" .:-")
                break

        if content:
            words = content.split()

            subject = " ".join(
                words[:8]
            )

            return (
                "remember",
                {
                    "kind": "fact",
                    "subject": subject,
                    "content": content[:500],
                    "importance": 60,
                    "pinned": False,
                },
            )

    if (
        allowed("create_initiative")
        and (
            "create an initiative" in text
            or "add an initiative" in text
        )
    ):
        title = user_text

        for prefix in (
            "create an initiative called",
            "create an initiative named",
            "create an initiative",
            "add an initiative called",
            "add an initiative named",
            "add an initiative",
        ):
            index = text.find(prefix)

            if index >= 0:
                title = user_text[
                    index + len(prefix):
                ].strip(" .:-\"'")
                break

        title = clean_action_title(
            title
        )

        if title:
            return (
                "create_initiative",
                {
                    "title": title,
                    "status": "idea",
                },
            )

    if (
        allowed("recall_memory")
        and (
            "recall" in text
            or "remember what" in text
            or "memory" in text
        )
    ):
        # Convert a natural question into a concise
        # substring suitable for Apex One's memory search.
        query = re.sub(
            r"[^a-zA-Z0-9 _-]+",
            " ",
            user_text,
        )

        query = re.sub(
            r"\b("
            r"what|who|where|when|why|how|"
            r"is|are|was|were|do|does|did|"
            r"can|could|would|should|"
            r"you|your|my|me|"
            r"remember|recall|"
            r"the|a|an"
            r")\b",
            " ",
            query,
            flags=re.IGNORECASE,
        )

        query = re.sub(
            r"\s+",
            " ",
            query,
        ).strip()

        # If stripping went too far, fall back to
        # the original text.
        if len(query) < 3:
            query = user_text[:120]

        return (
            "recall_memory",
            {
                "query": query[:120]
            },
        )

    return None


def latest_tool_result(
    messages,
):
    latest_user_index = -1

    for index, message in enumerate(messages):
        if message.get("role") == "user":
            latest_user_index = index

    if latest_user_index < 0:
        return None

    call_names = {}

    for message in messages[
        latest_user_index + 1:
    ]:
        if message.get("role") == "assistant":

            for call in (
                message.get("tool_calls", [])
                or []
            ):
                call_id = call.get("id")

                function = (
                    call.get("function", {})
                    or {}
                )

                name = function.get("name")

                if call_id and name:
                    call_names[call_id] = name

    results = []

    for message in messages[
        latest_user_index + 1:
    ]:
        if message.get("role") != "tool":
            continue

        call_id = message.get(
            "tool_call_id"
        )

        name = call_names.get(
            call_id,
            "tool",
        )

        raw = str(
            message.get(
                "content",
                "",
            )
            or ""
        )

        try:
            data = json.loads(raw)
        except Exception:
            data = raw

        results.append(
            (
                name,
                data,
            )
        )

    if not results:
        return None

    return results[-1]


def format_tool_result(
    name,
    data,
):
    label = name.replace(
        "_",
        " ",
    )

    if (
        name == "create_initiative"
        and isinstance(data, dict)
    ):
        if data.get("error"):
            return (
                "I couldn't create that initiative: "
                + str(data.get("error"))
            )

        title = str(
            data.get(
                "title",
                "the initiative",
            )
        )

        return (
            f'Done — I created the initiative "{title}".'
        )

    if (
        name == "pipeline_snapshot"
        and isinstance(data, dict)
    ):
        def describe_counts(value):
            if not isinstance(value, dict):
                return str(value)

            parts = []

            for status, count in value.items():
                readable = status.replace(
                    "_",
                    " ",
                )

                parts.append(
                    f"{count} {readable}"
                )

            return ", ".join(parts) if parts else "none"

        leads = describe_counts(
            data.get(
                "leads_by_status",
                {},
            )
        )

        demand = describe_counts(
            data.get(
                "demand_by_status",
                {},
            )
        )

        prospects = describe_counts(
            data.get(
                "prospects_by_call_status",
                {},
            )
        )

        projects = describe_counts(
            data.get(
                "projects_by_status",
                {},
            )
        )

        invoices = describe_counts(
            data.get(
                "invoices_by_status",
                {},
            )
        )

        high = data.get(
            "high_confidence_open",
            0,
        )

        outstanding = data.get(
            "outstanding_invoice_total",
            "$0",
        )

        return (
            "Here's where Apex currently stands:\n\n"
            f"Leads: {leads}.\n"
            f"Demand: {demand}, including "
            f"{high} high-confidence open opportunities.\n"
            f"Prospects: {prospects}.\n"
            f"Projects: {projects}.\n"
            f"Invoices: {invoices}.\n"
            f"Outstanding invoice balance: {outstanding}."
        )

    if (
        name == "revenue_summary"
        and isinstance(data, dict)
    ):
        days = data.get(
            "window_days",
            90,
        )

        entries = data.get(
            "entries",
            0,
        )

        total = data.get(
            "total",
            "$0",
        )

        by_source = data.get(
            "by_source",
            {},
        )

        recent = data.get(
            "recent",
            [],
        )

        if not entries:
            return (
                f"Apex has recorded no revenue "
                f"in the last {days} days. "
                f"Recorded total: {total}."
            )

        source_parts = []

        if isinstance(by_source, dict):
            for source, amount in by_source.items():
                source_parts.append(
                    f"{source.replace('_', ' ')}: {amount}"
                )

        source_text = (
            ", ".join(source_parts)
            if source_parts
            else "No source breakdown is available."
        )

        return (
            f"Apex has recorded {total} in revenue "
            f"over the last {days} days across "
            f"{entries} revenue entr"
            f"{'y' if entries == 1 else 'ies'}. "
            f"By source: {source_text}"
        )

    if (
        name == "recall_memory"
        and isinstance(data, list)
    ):
        if not data:
            return (
                "I couldn't find a matching memory."
            )

        if len(data) == 1:
            memory = data[0]

            if isinstance(memory, dict):
                content = str(
                    memory.get(
                        "content",
                        "",
                    )
                    or ""
                ).strip()

                if content:
                    return content[0].upper() + content[1:]

        memories = []

        for item in data[:10]:
            if not isinstance(item, dict):
                continue

            content = str(
                item.get(
                    "content",
                    "",
                )
                or ""
            ).strip()

            if content:
                memories.append(
                    f"- {content}"
                )

        if memories:
            return (
                "Here's what I remember:\n"
                + "\n".join(memories)
            )

        return (
            "I found matching memory records, "
            "but they don't contain usable content."
        )

    if isinstance(data, list):
        shown = data[:10]

        return (
            f"{label} returned "
            f"{len(data)} record(s).\n\n"
            + json.dumps(
                shown,
                indent=2,
                ensure_ascii=False,
            )
        )

    if isinstance(data, dict):
        lines = []

        for key, value in data.items():

            title = key.replace(
                "_",
                " ",
            )

            if isinstance(
                value,
                (dict, list),
            ):
                rendered = json.dumps(
                    value,
                    ensure_ascii=False,
                )
            else:
                rendered = str(value)

            lines.append(
                f"{title}: {rendered}"
            )

        return (
            f"{label}:\n"
            + "\n".join(lines)
        )

    return (
        f"{label}: {data}"
    )


def tool_call_completion(
    name,
    arguments,
):
    completion_id = (
        "chatcmpl-"
        + uuid.uuid4().hex
    )

    call_id = (
        "call_"
        + uuid.uuid4().hex
    )

    return {
        "id": completion_id,
        "object": "chat.completion",
        "created": int(
            time.time()
        ),
        "model": MODEL_NAME,

        "choices": [
            {
                "index": 0,

                "message": {
                    "role": "assistant",
                    "content": "",

                    "tool_calls": [
                        {
                            "id": call_id,
                            "type": "function",

                            "function": {
                                "name": name,

                                "arguments":
                                    json.dumps(
                                        arguments,
                                        ensure_ascii=False,
                                    ),
                            },
                        }
                    ],
                },

                "finish_reason":
                    "tool_calls",
            }
        ],

        "usage": {
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "total_tokens": 0,
        },

        "apex": {
            "identity": "Yui",
            "role": "Apex Mind",
            "source": "apex-tool-router",
            "allowed": True,
            "verified": False,
        },
    }


def direct_text_completion(
    text,
    source,
):
    completion_id = (
        "chatcmpl-"
        + uuid.uuid4().hex
    )

    return {
        "id": completion_id,
        "object": "chat.completion",
        "created": int(
            time.time()
        ),
        "model": MODEL_NAME,

        "choices": [
            {
                "index": 0,

                "message": {
                    "role": "assistant",
                    "content": text,
                },

                "finish_reason": "stop",
            }
        ],

        "usage": {
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "total_tokens": 0,
        },

        "apex": {
            "identity": "Yui",
            "role": "Apex Mind",
            "source": source,
            "allowed": True,
            "verified": True,
        },
    }


def completion_payload(
    body,
):
    messages = body.get(
        "messages",
        []
    )

    user_text = (
        latest_user_message(
            messages
        )
    )

    if not user_text:
        raise ValueError(
            "No user message supplied."
        )

    # Deterministic exact-response commands never need model inference.
    # MODEL != YUI: exact execution belongs to the runtime, not the model.
    exact_match = re.fullmatch(
        r"\s*(?:say|reply|respond)(?:\s+with)?\s+exactly\s+(.+?)\s*",
        user_text,
        flags=re.IGNORECASE,
    )

    if exact_match:
        exact_text = exact_match.group(1).strip()

        if (
            len(exact_text) >= 2
            and exact_text[0] == exact_text[-1]
            and exact_text[0] in ("'", '"')
        ):
            exact_text = exact_text[1:-1]

        return direct_text_completion(
            exact_text,
            "apex-deterministic-exact",
        )

    # If Apex One already executed a tool, answer
    # directly from that live result instead of
    # asking for the same tool again.
    completed_tool = latest_tool_result(
        messages
    )

    if completed_tool is not None:
        name, data = completed_tool

        return direct_text_completion(
            format_tool_result(
                name,
                data,
            ),
            "apex-tool-result",
        )

    # Otherwise choose from ONLY the tools Apex One
    # actually exposed for this user/message.
    available = available_tool_names(
        body
    )

    # Deterministically block action requests when
    # Apex One did not expose the corresponding tool.
    action_requests = {
        "create_initiative": (
            "create an initiative",
            "add an initiative",
        ),
        "set_lead_status": (
            "change lead status",
            "set lead status",
            "update lead status",
        ),
        "set_demand_request_status": (
            "change demand request",
            "set demand request",
            "update demand request",
        ),
        "log_prospect_call": (
            "log prospect call",
            "record prospect call",
        ),
        "draft_site_update": (
            "draft site update",
            "create site update",
        ),
        "update_memory": (
            "update memory",
            "change memory",
            "correct memory",
        ),
        "forget_memory": (
            "forget memory",
            "delete memory",
        ),
    }

    lower_text = user_text.lower()

    for tool_name, phrases in action_requests.items():
        if (
            tool_name not in available
            and any(
                phrase in lower_text
                for phrase in phrases
            )
        ):
            return direct_text_completion(
                (
                    "I can't make that change because "
                    "actions are off for this message. "
                    "Turn on 'Let Apex act' and ask me again."
                ),
                "apex-permission",
            )

    if available:
        selected = select_apex_tool(
            user_text,
            available,
        )

        if selected is not None:
            name, arguments = selected

            return tool_call_completion(
                name,
                arguments,
            )

    # Apex-specific optional runtime metadata.
    apex = body.get(
        "apex_context",
        {}
    ) or {}

    request = YuiRequest(
        text=user_text,

        required_capability=(
            apex.get(
                "required_capability"
            )
        ),

        required_permission=(
            apex.get(
                "required_permission"
            )
        ),

        requires_live_data=bool(
            apex.get(
                "requires_live_data",
                False,
            )
        ),

        evidence_claim=(
            apex.get(
                "evidence_claim"
            )
        ),

        conversation_context=(
            apex_one_context(
                messages
            )
        ),
    )

    response = get_engine().respond(
        request
    )

    if looks_like_gibberish(
        response.text
    ):
        return direct_text_completion(
            (
                "I don't have a reliable answer for that yet, "
                "and I won't guess. I can still use my live "
                "Apex tools, memory, and enabled actions when "
                "your request maps to one of those capabilities."
            ),
            "apex-quality-guard",
        )

    completion_id = (
        "chatcmpl-"
        + uuid.uuid4().hex
    )

    return {
        "id": completion_id,
        "object": "chat.completion",
        "created": int(
            time.time()
        ),
        "model": MODEL_NAME,

        "choices": [
            {
                "index": 0,

                "message": {
                    "role": "assistant",
                    "content": response.text,
                },

                "finish_reason": "stop",
            }
        ],

        "usage": {
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "total_tokens": 0,
        },

        "apex": {
            "identity": "Yui",
            "role": "Apex Mind",
            "source": response.source,
            "allowed": response.allowed,
            "verified": response.verified,
        },
    }


class Handler(
    BaseHTTPRequestHandler
):

    server_version = (
        "ApexMind/0.1"
    )

    def send_json(
        self,
        status,
        payload,
    ):
        encoded = json.dumps(
            payload,
            ensure_ascii=False,
        ).encode("utf-8")

        self.send_response(
            status
        )

        self.send_header(
            "Content-Type",
            "application/json; charset=utf-8",
        )

        self.send_header(
            "Content-Length",
            str(len(encoded)),
        )


        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization",
        )

        self.send_header(
            "Access-Control-Allow-Methods",
            "GET, POST, OPTIONS",
        )

        self.end_headers()

        self.wfile.write(
            encoded
        )

    def do_OPTIONS(self):
        self.send_json(
            200,
            {"ok": True},
        )

    def do_GET(self):

        if self.path == "/health":

            self.send_json(
                200,
                {
                    "status": "ok",
                    "service": "Apex Mind",
                    "assistant": "Yui",
                    "model": MODEL_NAME,
                },
            )

            return

        if self.path == "/v1/models":

            self.send_json(
                200,
                {
                    "object": "list",

                    "data": [
                        {
                            "id": MODEL_NAME,
                            "object": "model",
                            "owned_by": "apex",
                        }
                    ],
                },
            )

            return

        self.send_json(
            404,
            {
                "error": {
                    "message":
                        "Endpoint not found."
                }
            },
        )

    def do_POST(self):
        if not API_KEY or not hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + API_KEY):
            self.send_json(401, {"error": {"message": "Unauthorized"}})
            return
        if not INFERENCE_LOCK.acquire(blocking=False):
            self.send_json(503, {"error": {"message": "Yui is busy; retry later"}})
            return
        try:
            self.handle_completion()
        finally:
            INFERENCE_LOCK.release()

    def handle_completion(self):

        if (
            self.path
            != "/v1/chat/completions"
        ):
            self.send_json(
                404,
                {
                    "error": {
                        "message":
                            "Endpoint not found."
                    }
                },
            )

            return

        try:

            length = int(
                self.headers.get(
                    "Content-Length",
                    "0",
                )
            )

            if length <= 0 or length > 1048576:
                self.send_json(413, {"error": {"message": "Request body must be between 1 byte and 1 MiB"}})
                return
            self.connection.settimeout(30)
            raw = self.rfile.read(
                length
            )

            body = json.loads(
                raw.decode(
                    "utf-8"
                )
            )

            payload = (
                completion_payload(
                    body
                )
            )

            self.send_json(
                200,
                payload,
            )

        except Exception as error:

            self.send_json(
                500,
                {
                    "error": {
                        "message":
                            str(error),
                        "type":
                            "apex_mind_error",
                    }
                },
            )

    def log_message(
        self,
        format,
        *args,
    ):
        print(
            "[Apex Mind API]",
            format % args,
        )


def self_test():

    print("")
    print(
        "Yui / Apex Mind API self-test"
    )

    print("=" * 60)

    payload = completion_payload({
        "model": MODEL_NAME,

        "messages": [
            {
                "role": "user",
                "content":
                    "Who are you and what does Apex Mind mean?",
            }
        ],
    })

    print(
        json.dumps(
            payload,
            indent=2,
            ensure_ascii=False,
        )
    )


def serve():
    if len(API_KEY) < 32:
        raise RuntimeError("Set APEX_INFERENCE_API_KEY to a private value of at least 32 characters")

    print("")
    print(
        "Yui is running as the Apex Mind."
    )

    print(
        f"API: http://{HOST}:{PORT}/v1"
    )

    print(
        f"Health: http://{HOST}:{PORT}/health"
    )

    print(
        f"Model: {MODEL_NAME}"
    )

    print("")
    print(
        "Press Ctrl+C to stop."
    )
    print("")

    get_engine()

    server = ThreadingHTTPServer(
        (HOST, PORT),
        Handler,
    )

    try:
        server.serve_forever()

    except KeyboardInterrupt:
        print("")
        print(
            "Apex Mind API stopped."
        )

    finally:
        server.server_close()


def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--self-test",
        action="store_true",
    )

    args = parser.parse_args()

    if args.self_test:
        self_test()
    else:
        serve()


if __name__ == "__main__":
    main()
