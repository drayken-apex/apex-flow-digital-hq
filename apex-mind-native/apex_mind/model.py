from __future__ import annotations

from dataclasses import dataclass
import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class ApexMindConfig:
    vocab_size: int = 260
    context_length: int = 1024
    d_model: int = 384
    n_layers: int = 8
    n_heads: int = 6
    ff_mult: float = 8 / 3
    rope_base: float = 10000.0

    @property
    def head_dim(self) -> int:
        return self.d_model // self.n_heads

    @property
    def ff_hidden(self) -> int:
        value = int(self.d_model * self.ff_mult)
        return ((value + 63) // 64) * 64


class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.weight = nn.Parameter(torch.ones(dim))
        self.eps = eps

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.weight * x * torch.rsqrt(
            x.pow(2).mean(dim=-1, keepdim=True) + self.eps
        )


def apply_rope(q, k, base):
    _, _, seq_len, head_dim = q.shape
    half = head_dim // 2

    inv_freq = 1.0 / (
        base ** (
            torch.arange(half, device=q.device, dtype=torch.float32) / half
        )
    )

    positions = torch.arange(seq_len, device=q.device, dtype=torch.float32)
    angles = torch.outer(positions, inv_freq)

    cos = angles.cos().to(q.dtype)[None, None, :, :]
    sin = angles.sin().to(q.dtype)[None, None, :, :]

    def rotate(x):
        x1 = x[..., :half]
        x2 = x[..., half:]
        return torch.cat(
            (x1 * cos - x2 * sin, x1 * sin + x2 * cos),
            dim=-1,
        )

    return rotate(q), rotate(k)


class ApexAttention(nn.Module):
    def __init__(self, config):
        super().__init__()
        self.n_heads = config.n_heads
        self.head_dim = config.head_dim
        self.rope_base = config.rope_base

        self.qkv = nn.Linear(
            config.d_model,
            config.d_model * 3,
            bias=False,
        )

        self.out = nn.Linear(
            config.d_model,
            config.d_model,
            bias=False,
        )

    def forward(self, x):
        batch, seq_len, width = x.shape

        q, k, v = self.qkv(x).chunk(3, dim=-1)

        q = q.view(
            batch, seq_len, self.n_heads, self.head_dim
        ).transpose(1, 2)

        k = k.view(
            batch, seq_len, self.n_heads, self.head_dim
        ).transpose(1, 2)

        v = v.view(
            batch, seq_len, self.n_heads, self.head_dim
        ).transpose(1, 2)

        q, k = apply_rope(q, k, self.rope_base)

        y = F.scaled_dot_product_attention(
            q,
            k,
            v,
            is_causal=True,
        )

        y = y.transpose(1, 2).contiguous().view(
            batch,
            seq_len,
            width,
        )

        return self.out(y)


class ApexSwiGLU(nn.Module):
    def __init__(self, config):
        super().__init__()
        hidden = config.ff_hidden

        self.gate = nn.Linear(config.d_model, hidden, bias=False)
        self.up = nn.Linear(config.d_model, hidden, bias=False)
        self.down = nn.Linear(hidden, config.d_model, bias=False)

    def forward(self, x):
        return self.down(F.silu(self.gate(x)) * self.up(x))


class ApexBlock(nn.Module):
    def __init__(self, config):
        super().__init__()
        self.attn_norm = RMSNorm(config.d_model)
        self.ff_norm = RMSNorm(config.d_model)
        self.attention = ApexAttention(config)
        self.feed_forward = ApexSwiGLU(config)

    def forward(self, x):
        x = x + self.attention(self.attn_norm(x))
        x = x + self.feed_forward(self.ff_norm(x))
        return x


class ApexMind(nn.Module):
    def __init__(self, config):
        super().__init__()
        self.config = config

        self.token_embedding = nn.Embedding(
            config.vocab_size,
            config.d_model,
        )

        self.layers = nn.ModuleList(
            ApexBlock(config)
            for _ in range(config.n_layers)
        )

        self.final_norm = RMSNorm(config.d_model)

        self.lm_head = nn.Linear(
            config.d_model,
            config.vocab_size,
            bias=False,
        )

        self.lm_head.weight = self.token_embedding.weight
        self.apply(self._init_weights)

    def _init_weights(self, module):
        if isinstance(module, (nn.Linear, nn.Embedding)):
            nn.init.normal_(module.weight, mean=0.0, std=0.02)

    def forward(self, input_ids, targets=None):
        if input_ids.size(1) > self.config.context_length:
            raise ValueError("Sequence exceeds Apex Mind context length.")

        x = self.token_embedding(input_ids)

        for layer in self.layers:
            x = layer(x)

        x = self.final_norm(x)
        logits = self.lm_head(x)

        loss = None

        if targets is not None:
            loss = F.cross_entropy(
                logits.reshape(-1, logits.size(-1)),
                targets.reshape(-1),
            )

        return logits, loss

    def parameter_count(self):
        return sum(p.numel() for p in self.parameters())


if __name__ == "__main__":
    config = ApexMindConfig()
    model = ApexMind(config)

    params = model.parameter_count()

    print("Apex Mind native transformer initialized.")
    print(f"Parameters: {params:,}")
    print(f"FP32 weights: {params * 4 / 1024**2:.1f} MB")
    print(f"FP16 weights: {params * 2 / 1024**2:.1f} MB")
    print(f"CUDA available: {torch.cuda.is_available()}")

    if torch.cuda.is_available():
        print(f"GPU: {torch.cuda.get_device_name(0)}")
