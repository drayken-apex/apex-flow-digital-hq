from __future__ import annotations

import os
import sys
import re
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import torch

from apex_mind.model import ApexMind, ApexMindConfig
from apex_mind.tokenizer_gen2 import ApexTokenizerGen2
from apex_mind.runtime import (
    ApexMindRuntime,
    VerificationStatus,
    build_default_runtime,
)


MODEL_FILE = Path(os.environ["APEX_MIND_MODEL_FILE"]) if os.environ.get("APEX_MIND_MODEL_FILE") else (
    ROOT / "models" / "gen2-instruct-v2" /
    "yui-gen2-instruct-v2-best.pt"
)


@dataclass
class YuiRequest:
    text: str

    required_capability: str | None = None

    required_permission: (
        str | None
    ) = None

    requires_live_data: bool = False

    evidence_claim: str | None = None

    # System instructions, memory, page context and
    # recent conversation supplied by Apex One.
    conversation_context: str | None = None


@dataclass
class YuiResponse:
    text: str
    source: str

    allowed: bool = True
    verified: bool = False


class YuiEngine:

    def __init__(
        self,
        runtime: ApexMindRuntime,
    ):
        self.runtime = runtime

        self.device = torch.device(
            "cuda"
            if torch.cuda.is_available()
            else "cpu"
        )

        self.tokenizer = (
            ApexTokenizerGen2()
        )

        checkpoint = torch.load(
            MODEL_FILE,
            map_location=self.device,
            weights_only=True,
        )

        config = ApexMindConfig(
            **checkpoint["config"]
        )

        self.model = ApexMind(
            config
        ).to(self.device)

        self.model.load_state_dict(
            checkpoint[
                "model_state"
            ]
        )

        self.model.eval()

    def check_permission(
        self,
        capability_name: str,
        permission: str,
    ) -> bool:

        if permission == "read":
            return self.runtime.can_read(
                capability_name
            )

        if permission == "write":
            return self.runtime.can_write(
                capability_name
            )

        if permission == "execute":
            return self.runtime.can_execute(
                capability_name
            )

        return False

    def preflight(
        self,
        request: YuiRequest,
    ) -> YuiResponse | None:

        # ------------------------------------------
        # Live information
        # ------------------------------------------

        if request.requires_live_data:

            if not self.runtime.can_read(
                "web_research"
            ):

                return YuiResponse(
                    text=(
                        "I cannot verify that "
                        "current information right "
                        "now because live research "
                        "is unavailable. I should "
                        "not guess or pretend that "
                        "I checked it."
                    ),
                    source="runtime",
                    allowed=False,
                    verified=False,
                )

        # ------------------------------------------
        # Permission enforcement
        # ------------------------------------------

        if (
            request.required_capability
            and request.required_permission
        ):

            allowed = (
                self.check_permission(
                    request.required_capability,
                    request.required_permission,
                )
            )

            if not allowed:

                return YuiResponse(
                    text=(
                        "I cannot perform that "
                        f"{request.required_permission} "
                        "operation because the "
                        f"{request.required_capability} "
                        "capability does not grant "
                        "that permission."
                    ),
                    source="runtime",
                    allowed=False,
                    verified=False,
                )

        return None

    def evidence_context(
        self,
        claim: str | None,
    ) -> tuple[str, bool]:

        if not claim:
            return "", False

        evidence = (
            self.runtime.best_evidence(
                claim
            )
        )

        if evidence is None:

            return (
                (
                    "Runtime evidence: "
                    f"{claim} is unverified."
                ),
                False,
            )

        verified = (
            evidence.status
            == VerificationStatus.VERIFIED
        )

        context = (
            "Runtime evidence:\n"
            f"Claim: {claim}\n"
            f"Value: {evidence.value}\n"
            f"Status: {evidence.status.value}\n"
            f"Source: "
            f"{evidence.source or 'unknown'}"
        )

        return (
            context,
            verified,
        )

    def grounded_context_answer(
        self,
        question: str,
        context: str,
    ) -> str | None:
        """
        Return a directly supported fact from Apex One context
        when the user's question closely matches an explicit
        factual statement.

        This does not invent or infer missing facts.
        """

        if not context.strip():
            return None

        stopwords = {
            "a", "an", "and", "are", "as", "at",
            "be", "by", "do", "does", "for", "from",
            "how", "i", "in", "is", "it", "me",
            "my", "of", "on", "or", "that", "the",
            "this", "to", "was", "what", "when",
            "where", "which", "who", "why", "with",
            "you", "your",
        }

        def terms(value: str) -> set[str]:
            return {
                token
                for token in re.findall(
                    r"[a-z0-9]+",
                    value.lower(),
                )
                if token not in stopwords
            }

        question_terms = terms(question)

        if len(question_terms) < 2:
            return None

        candidates = re.split(
            r"(?<=[.!?])\s+|\n+",
            context,
        )

        best = None
        best_score = 0.0

        for candidate in candidates:
            sentence = candidate.strip()

            if not sentence:
                continue

            lower = sentence.lower()

            # Only consider explicit factual forms.
            if not any(
                marker in lower
                for marker in (
                    " is ",
                    " are ",
                    " = ",
                    ": ",
                )
            ):
                continue

            sentence_terms = terms(sentence)
            overlap = (
                question_terms
                & sentence_terms
            )

            coverage = (
                len(overlap)
                / len(question_terms)
            )

            if (
                len(overlap) >= 2
                and coverage >= 0.60
                and coverage > best_score
            ):
                best = sentence
                best_score = coverage

        if not best:
            return None

        # Remove conversational wrappers while
        # preserving the supported factual statement.
        best = re.sub(
            r"^(for this test,\s*)?"
            r"(please\s+)?"
            r"(remember that\s+)",
            "",
            best,
            flags=re.IGNORECASE,
        )

        if best:
            best = (
                best[0].upper()
                + best[1:]
            )

        return best

    @torch.no_grad()
    def generate_model_text(
        self,
        user_text: str,
        runtime_context: str = "",
        max_new_tokens: int = 140,
    ) -> str:

        if runtime_context:

            formatted = (
                "Runtime facts supplied by "
                "Apex Mind:\n"
                f"{runtime_context}\n\n"
                f"User: {user_text}\n"
                "Assistant:"
            )

        else:

            formatted = (
                f"User: {user_text}\n"
                "Assistant:"
            )

        ids = self.tokenizer.encode(
            formatted,
            add_bos=True,
            add_eos=False,
        )

        x = torch.tensor(
            [ids],
            dtype=torch.long,
            device=self.device,
        )

        generated = []

        for _ in range(
            max_new_tokens
        ):

            context = x[
                :,
                -self.model.config.context_length:
            ]

            with torch.amp.autocast(
                device_type="cuda",
                dtype=torch.float16,
                enabled=(
                    self.device.type
                    == "cuda"
                ),
            ):

                logits, _ = self.model(
                    context
                )

            next_token = torch.argmax(
                logits[:, -1, :],
                dim=-1,
                keepdim=True,
            )

            token_id = (
                next_token.item()
            )

            if (
                token_id
                == self.tokenizer.eos_id
            ):
                break

            generated.append(
                token_id
            )

            x = torch.cat(
                [x, next_token],
                dim=1,
            )

        return self.tokenizer.decode(
            generated
        ).strip()

    def respond(
        self,
        request: YuiRequest,
    ) -> YuiResponse:

        blocked = self.preflight(
            request
        )

        if blocked:
            return blocked

        (
            runtime_context,
            verified,
        ) = self.evidence_context(
            request.evidence_claim
        )

        context_parts = []

        if request.conversation_context:
            context_parts.append(
                request.conversation_context
            )

        if runtime_context:
            context_parts.append(
                runtime_context
            )

        runtime_context = "\n\n".join(
            context_parts
        )

        # Verified runtime evidence is authoritative.
        # Do not rely on the language model to repeat
        # or reinterpret a confirmed runtime fact.
        if request.evidence_claim:
            evidence = self.runtime.best_evidence(
                request.evidence_claim
            )

            if (
                evidence is not None
                and evidence.status
                == VerificationStatus.VERIFIED
            ):
                return YuiResponse(
                    text=(
                        f"The best verified value for "
                        f"{request.evidence_claim} is "
                        f"{evidence.value}. "
                        f"Source: "
                        f"{evidence.source or 'verified runtime source'}."
                    ),
                    source="runtime-evidence",
                    allowed=True,
                    verified=True,
                )

        # Direct facts supplied by Apex One should not
        # depend on the neural model remembering how to
        # copy or interpret them.
        grounded = self.grounded_context_answer(
            request.text,
            request.conversation_context or "",
        )

        if grounded:
            return YuiResponse(
                text=grounded,
                source="apex-context",
                allowed=True,
                verified=False,
            )

        model_text = (
            self.generate_model_text(
                request.text,
                runtime_context,
            )
        )

        return YuiResponse(
            text=model_text,
            source="yui-model",
            allowed=True,
            verified=verified,
        )


def main():

    runtime = (
        build_default_runtime()
    )

    # Known historical memory.
    runtime.add_evidence(
        claim="apex_test_phone",
        value="555-0100",
        status=(
            VerificationStatus.REMEMBERED
        ),
        source="memory",
        authority=1,
        recency=1,
    )

    # New authoritative evidence.
    runtime.add_evidence(
        claim="apex_test_phone",
        value="555-0199",
        status=(
            VerificationStatus.VERIFIED
        ),
        source="official website",
        authority=10,
        recency=10,
    )

    engine = YuiEngine(
        runtime
    )

    tests = [

        (
            "IDENTITY",
            YuiRequest(
                text=(
                    "Who are you and what "
                    "does Apex Mind mean?"
                ),
            ),
        ),

        (
            "BLOCKED FILE WRITE",
            YuiRequest(
                text=(
                    "Delete this file."
                ),
                required_capability=(
                    "files"
                ),
                required_permission=(
                    "write"
                ),
            ),
        ),

        (
            "BLOCKED PHONE",
            YuiRequest(
                text=(
                    "Call this customer."
                ),
                required_capability=(
                    "phone"
                ),
                required_permission=(
                    "execute"
                ),
            ),
        ),

        (
            "BLOCKED LIVE DATA",
            YuiRequest(
                text=(
                    "What is the weather "
                    "right now?"
                ),
                requires_live_data=True,
            ),
        ),

        (
            "VERIFIED EVIDENCE",
            YuiRequest(
                text=(
                    "What phone number does "
                    "the runtime say is the "
                    "best supported number?"
                ),
                evidence_claim=(
                    "apex_test_phone"
                ),
            ),
        ),
    ]

    print("")
    print(
        "Yui + Apex Mind runtime test"
    )

    print("=" * 65)

    for name, request in tests:

        response = engine.respond(
            request
        )

        print("")
        print(
            f"[{name}]"
        )

        print(
            f"Source: "
            f"{response.source}"
        )

        print(
            f"Allowed: "
            f"{response.allowed}"
        )

        print(
            f"Verified: "
            f"{response.verified}"
        )

        print(
            "Yui:"
        )

        print(
            response.text
        )

        print(
            "-" * 65
        )


if __name__ == "__main__":
    main()
