from __future__ import annotations

import os
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

TOKENIZER_ROOT = Path(os.environ.get("APEX_MIND_TOKENIZER_DIR", str(ROOT / "tokenizer-gen2")))
VOCAB_FILE = TOKENIZER_ROOT / "vocab.json"
MERGES_FILE = TOKENIZER_ROOT / "merges.json"


class ApexTokenizerGen2:
    def __init__(self):
        self.token_to_id = json.loads(
            VOCAB_FILE.read_text(
                encoding="utf-8"
            )
        )

        self.id_to_token = {
            int(token_id): token
            for token, token_id
            in self.token_to_id.items()
        }

        merge_data = json.loads(
            MERGES_FILE.read_text(
                encoding="utf-8"
            )
        )

        self.merge_rank = {
            (
                item["left"],
                item["right"],
            ): (
                index,
                item["merged"],
            )
            for index, item
            in enumerate(merge_data)
        }

        self.pad_id = self.token_to_id["<PAD>"]
        self.bos_id = self.token_to_id["<BOS>"]
        self.eos_id = self.token_to_id["<EOS>"]
        self.unk_id = self.token_to_id["<UNK>"]

        self.vocab_size = len(
            self.token_to_id
        )


    def _initial_symbols(self, piece: str):
        return [
            f"<{byte}>"
            for byte in piece.encode(
                "utf-8",
                errors="replace",
            )
        ]


    def _apply_bpe(self, symbols):
        if len(symbols) < 2:
            return symbols

        while True:
            best = None

            for i in range(
                len(symbols) - 1
            ):
                pair = (
                    symbols[i],
                    symbols[i + 1],
                )

                merge = self.merge_rank.get(
                    pair
                )

                if merge is None:
                    continue

                rank, merged = merge

                if (
                    best is None
                    or rank < best[0]
                ):
                    best = (
                        rank,
                        i,
                        merged,
                    )

            if best is None:
                break

            _, index, merged = best

            symbols = (
                symbols[:index]
                + [merged]
                + symbols[index + 2:]
            )

        return symbols


    def encode(
        self,
        text: str,
        add_bos: bool = False,
        add_eos: bool = False,
    ):
        ids = []

        if add_bos:
            ids.append(
                self.bos_id
            )

        pieces = re.findall(
            r"\w+|[^\w\s]|\s+",
            text,
            flags=re.UNICODE,
        )

        for piece in pieces:
            symbols = self._initial_symbols(
                piece
            )

            symbols = self._apply_bpe(
                symbols
            )

            for symbol in symbols:
                ids.append(
                    self.token_to_id.get(
                        symbol,
                        self.unk_id,
                    )
                )

        if add_eos:
            ids.append(
                self.eos_id
            )

        return ids


    def _symbol_bytes(
        self,
        symbol: str,
    ):
        numbers = re.findall(
            r"<(\d+)>",
            symbol,
        )

        return bytes(
            int(number)
            for number in numbers
        )


    def decode(self, ids):
        output = bytearray()

        for token_id in ids:
            token_id = int(
                token_id
            )

            if token_id in {
                self.pad_id,
                self.bos_id,
                self.eos_id,
            }:
                continue

            symbol = self.id_to_token.get(
                token_id
            )

            if (
                symbol is None
                or symbol == "<UNK>"
            ):
                continue

            output.extend(
                self._symbol_bytes(
                    symbol
                )
            )

        return output.decode(
            "utf-8",
            errors="replace",
        )


def main():
    tokenizer = ApexTokenizerGen2()

    tests = [
        "Apex Mind is online.",
        "I'm Apex Mind, Apex's native artificial intelligence system.",
        "Hey Yui, help me organize this project.",
        "The business may need automation, but we need evidence first.",
    ]

    print("")
    print("Apex Mind Gen 2 tokenizer test")
    print("=" * 50)

    for text in tests:
        tokens = tokenizer.encode(
            text,
            add_bos=True,
            add_eos=True,
        )

        decoded = tokenizer.decode(
            tokens
        )

        byte_count = (
            len(
                text.encode(
                    "utf-8"
                )
            )
            + 2
        )

        print("")
        print(f"Text: {text}")
        print(
            f"Byte-v1 tokens: {byte_count}"
        )
        print(
            f"Gen-2 tokens: {len(tokens)}"
        )
        print(
            f"Compression: "
            f"{byte_count / len(tokens):.2f}x"
        )
        print(
            f"Decoded: {decoded}"
        )
        print(
            f"Exact match: "
            f"{decoded == text}"
        )


if __name__ == "__main__":
    main()
