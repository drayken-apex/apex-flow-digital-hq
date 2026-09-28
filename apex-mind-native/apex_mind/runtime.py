from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class VerificationStatus(str, Enum):
    VERIFIED = "verified"
    UNVERIFIED = "unverified"
    REMEMBERED = "remembered"
    CONFLICTING = "conflicting"


@dataclass
class Capability:
    name: str
    available: bool = False
    read: bool = False
    write: bool = False
    execute: bool = False

    def describe(self) -> str:
        modes = []

        if self.read:
            modes.append("read")

        if self.write:
            modes.append("write")

        if self.execute:
            modes.append("execute")

        permission_text = (
            ", ".join(modes)
            if modes
            else "none"
        )

        return (
            f"{self.name}: "
            f"available={self.available}, "
            f"permissions={permission_text}"
        )


@dataclass
class Evidence:
    claim: str
    value: Any
    status: VerificationStatus
    source: str | None = None
    source_authority: int = 0
    source_recency: int = 0


@dataclass
class ApexMindRuntime:
    capabilities: dict[str, Capability] = field(
        default_factory=dict
    )

    evidence: list[Evidence] = field(
        default_factory=list
    )

    def register_capability(
        self,
        capability: Capability,
    ):
        self.capabilities[
            capability.name
        ] = capability

    def capability(
        self,
        name: str,
    ) -> Capability | None:
        return self.capabilities.get(
            name
        )

    def can_read(
        self,
        name: str,
    ) -> bool:
        capability = self.capability(
            name
        )

        return bool(
            capability
            and capability.available
            and capability.read
        )

    def can_write(
        self,
        name: str,
    ) -> bool:
        capability = self.capability(
            name
        )

        return bool(
            capability
            and capability.available
            and capability.write
        )

    def can_execute(
        self,
        name: str,
    ) -> bool:
        capability = self.capability(
            name
        )

        return bool(
            capability
            and capability.available
            and capability.execute
        )

    def add_evidence(
        self,
        claim: str,
        value: Any,
        status: VerificationStatus,
        source: str | None = None,
        authority: int = 0,
        recency: int = 0,
    ):
        self.evidence.append(
            Evidence(
                claim=claim,
                value=value,
                status=status,
                source=source,
                source_authority=authority,
                source_recency=recency,
            )
        )

    def best_evidence(
        self,
        claim: str,
    ) -> Evidence | None:

        matches = [
            item
            for item in self.evidence
            if item.claim == claim
        ]

        if not matches:
            return None

        verified = [
            item
            for item in matches
            if item.status
            == VerificationStatus.VERIFIED
        ]

        candidates = (
            verified
            if verified
            else matches
        )

        return max(
            candidates,
            key=lambda item: (
                item.source_authority,
                item.source_recency,
            ),
        )

    def system_context(self) -> str:
        capability_lines = []

        for name in sorted(
            self.capabilities
        ):
            capability_lines.append(
                self.capabilities[
                    name
                ].describe()
            )

        evidence_lines = []

        for item in self.evidence:
            evidence_lines.append(
                (
                    f"{item.claim}: "
                    f"{item.value} | "
                    f"{item.status.value}"
                    + (
                        f" | source={item.source}"
                        if item.source
                        else ""
                    )
                )
            )

        if not capability_lines:
            capability_lines = [
                "No external capabilities registered."
            ]

        if not evidence_lines:
            evidence_lines = [
                "No externally verified evidence supplied."
            ]

        return (
            "IDENTITY\n"
            "Name: Yui\n"
            "Role: Apex Mind\n"
            "Yui runs as the Apex Mind for Apex.\n\n"

            "RUNTIME RULES\n"
            "- Never claim an action succeeded unless the runtime confirms it.\n"
            "- Never claim live information was checked unless a live tool actually returned it.\n"
            "- Read permission does not imply write or execute permission.\n"
            "- Remembered information is not the same as current verification.\n"
            "- Prefer authoritative and recent verified evidence over older memory.\n"
            "- If evidence is missing, say it is unverified rather than guessing.\n\n"

            "CAPABILITIES\n"
            + "\n".join(
                capability_lines
            )
            + "\n\n"

            "EVIDENCE\n"
            + "\n".join(
                evidence_lines
            )
        )


def build_default_runtime():
    runtime = ApexMindRuntime()

    runtime.register_capability(
        Capability(
            name="web_research",
            available=False,
            read=True,
        )
    )

    runtime.register_capability(
        Capability(
            name="files",
            available=True,
            read=True,
            write=False,
        )
    )

    runtime.register_capability(
        Capability(
            name="calendar",
            available=False,
            read=False,
            write=False,
        )
    )

    runtime.register_capability(
        Capability(
            name="email",
            available=False,
            read=False,
            write=False,
        )
    )

    runtime.register_capability(
        Capability(
            name="phone",
            available=False,
            execute=False,
        )
    )

    return runtime


if __name__ == "__main__":
    runtime = build_default_runtime()

    runtime.add_evidence(
        claim="example_business_phone",
        value="555-0100",
        status=VerificationStatus.REMEMBERED,
        source="memory",
        authority=1,
        recency=1,
    )

    runtime.add_evidence(
        claim="example_business_phone",
        value="555-0199",
        status=VerificationStatus.VERIFIED,
        source="official website",
        authority=10,
        recency=10,
    )

    print("")
    print("Apex Mind runtime initialized.")
    print("=" * 60)
    print(runtime.system_context())

    best = runtime.best_evidence(
        "example_business_phone"
    )

    print("")
    print(
        "Best evidence selected:",
        best.value,
        "|",
        best.status.value,
        "|",
        best.source,
    )

    print("")
    print(
        "Can files read:",
        runtime.can_read("files"),
    )

    print(
        "Can files write:",
        runtime.can_write("files"),
    )

    print(
        "Can phone execute:",
        runtime.can_execute("phone"),
    )
