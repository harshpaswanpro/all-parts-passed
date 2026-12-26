"""Five workshops make one part each. Every part passes on the gauge of its own workshop."""

from __future__ import annotations

import math
from itertools import combinations

RULES = ["trust", "tight", "again", "master"]


class Luck:
    """The same small random generator as in web/model.js."""

    def __init__(self, seed: int):
        self.s = (seed * 2654435761) & 0xFFFFFFFF

    def u(self) -> float:
        self.s = (self.s + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.s
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ (t + ((t ^ (t >> 7)) * (t | 61) & 0xFFFFFFFF))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def n(self) -> float:
        a, b = self.u(), self.u()
        return math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b)


def lane(c: dict, seed: int) -> dict:
    """What nobody sees at first: how far the gauge of each workshop is off."""
    r, out = Luck(seed), {}
    for k, p in c["parts"].items():
        lo, hi = c["months"]
        months = math.floor(lo + (hi - lo + 1) * r.u())
        warm = math.floor(c["warm"][0] + (c["warm"][1] + 1) * r.u())
        gauge = c["drift"] * math.sqrt(months) * r.n()
        out[k] = {"months": months, "warm": warm, "gauge": gauge, "off": gauge - c["grow"] * p["mm"] * warm, "rest": c["left"] * r.n()}
    return out


def guess(c: dict, k: str, shop: dict) -> float:
    """Size of the error to expect from what can be seen: age of the last check and warmth."""
    return math.hypot(c["drift"] * math.sqrt(shop["months"]), c["grow"] * c["parts"][k]["mm"] * shop["warm"])


def make(c: dict, r: Luck, k: str, off: float, limit: float, again: bool) -> tuple[float, int]:
    """One part that passed, and how many were thrown away before it."""
    lost = 0
    while True:
        read = c["parts"][k]["sd"] * r.n()  # what the workshop reads
        true = read + off
        ok = abs(read) <= limit
        if ok and again:
            ok = abs(true + c["again"]["error"] * r.n()) <= c["drawing"]
        if ok or lost >= 30:
            return true, lost
        lost += 1


def batch(c: dict, seed: int, rule: str, visited=()) -> dict:
    """One batch. With rule 'visit' only the workshops in visited got the master piece."""
    shops = lane(c, seed)
    seen = set(c["parts"]) if rule == "master" else set(visited)
    r = Luck(seed + 50000)
    gaps, lost, money = [], 0, len(seen) * c["trip"]
    for _ in range(c["batch"]):
        g = float(c["gap"])
        for k, p in c["parts"].items():
            off = shops[k]["rest"] if k in seen else shops[k]["off"]
            x, bad = make(c, r, k, off, c["drawing"] / (2 if rule == "tight" else 1), rule == "again")
            g += p["sign"] * x
            lost += bad
            money += bad * p["cost"]
            if rule == "again":
                money += (bad + 1) * c["again"]["price"]
        gaps.append(g)
    fit = sum(abs(g - c["gap"]) <= c["play"] for g in gaps)
    return {"fit": fit * 100 / c["batch"], "lost": lost, "money": money + (c["batch"] - fit) * c["open"], "gaps": gaps}


def average(c: dict, rule: str, seeds) -> dict:
    rows = [batch(c, i, rule) for i in seeds]
    out = {k: sum(r[k] for r in rows) / len(rows) for k in ("fit", "lost", "money")}
    out["bad"] = 100 * sum(r["fit"] < 80 for r in rows) / len(rows)  # share of batches with trouble
    return out


def pick(c: dict, seed: int, n: int) -> list[str]:
    """The workshops with the largest error to expect."""
    s = lane(c, seed)
    return sorted(c["parts"], key=lambda k: -guess(c, k, s[k]))[:n]


def best(c: dict, seed: int, n: int) -> tuple[list[str], float]:
    """The best n workshops, known only afterwards."""
    return max(((list(q), batch(c, seed, "visit", q)["fit"]) for q in combinations(c["parts"], n)), key=lambda x: x[1])
