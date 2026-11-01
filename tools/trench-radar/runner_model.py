"""Phase 2: tiny logistic model from your labels (stdlib only)."""

from __future__ import annotations

import json
import math
import random
import time
from pathlib import Path
from typing import Any

FEATURE_KEYS = ("velocity", "acceleration", "uniqueness", "clean_ratio")
MODEL_VERSION = 1


def _sigmoid(z: float) -> float:
    if z >= 0:
        e = math.exp(-z)
        return 1.0 / (1.0 + e)
    e = math.exp(z)
    return e / (1.0 + e)


def feature_vector(features: dict[str, float]) -> list[float]:
    return [float(features.get(k, 0.0)) for k in FEATURE_KEYS]


def predict_proba(model: dict[str, Any], features: dict[str, float]) -> float:
    w = model["weights"]
    b = float(model["bias"])
    x = feature_vector(features)
    z = sum(wi * xi for wi, xi in zip(w, x)) + b
    return _sigmoid(z)


def load_model(path: Path) -> dict[str, Any] | None:
    if not path.is_file():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    if data.get("version") != MODEL_VERSION:
        return None
    if len(data.get("weights", [])) != len(FEATURE_KEYS):
        return None
    return data


def save_model(path: Path, model: dict[str, Any]) -> None:
    path.write_text(json.dumps(model, indent=2) + "\n", encoding="utf-8")


def _accuracy(model: dict[str, Any], rows: list[tuple[list[float], int]]) -> float:
    if not rows:
        return 0.0
    ok = 0
    for x, y in rows:
        feats = dict(zip(FEATURE_KEYS, x))
        p = predict_proba(model, feats)
        pred = 1 if p >= 0.5 else 0
        if pred == y:
            ok += 1
    return ok / len(rows)


def train_logistic(
    samples: list[tuple[dict[str, float], int]],
    *,
    epochs: int = 800,
    lr: float = 0.15,
    l2: float = 0.01,
    seed: int = 42,
) -> dict[str, Any]:
    """samples: (features dict, label 0|1)."""
    if len(samples) < 8:
        raise ValueError("Need at least 8 labeled samples linked to signals.")

    rng = random.Random(seed)
    shuffled = samples[:]
    rng.shuffle(shuffled)
    split = max(1, int(len(shuffled) * 0.8))
    train = shuffled[:split]
    holdout = shuffled[split:]

    w = [0.0] * len(FEATURE_KEYS)
    b = 0.0

    for _ in range(epochs):
        for feats, y in train:
            x = feature_vector(feats)
            z = sum(wi * xi for wi, xi in zip(w, x)) + b
            p = _sigmoid(z)
            err = p - y
            for i in range(len(w)):
                w[i] -= lr * (err * x[i] + l2 * w[i])
            b -= lr * err

    model = {
        "version": MODEL_VERSION,
        "feature_keys": list(FEATURE_KEYS),
        "weights": [round(v, 6) for v in w],
        "bias": round(b, 6),
        "trained_at": time.time(),
        "metrics": {
            "n_train": len(train),
            "n_holdout": len(holdout),
            "train_accuracy": round(
                _accuracy(
                    {"weights": w, "bias": b},
                    [(feature_vector(f), y) for f, y in train],
                ),
                3,
            ),
            "holdout_accuracy": round(
                _accuracy(
                    {"weights": w, "bias": b},
                    [(feature_vector(f), y) for f, y in holdout],
                )
                if holdout
                else 0.0,
                3,
            ),
        },
    }
    return model
