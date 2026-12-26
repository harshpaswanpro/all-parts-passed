"""python -m lane : writes reports/, assets/gaps.png and web/data.json"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import yaml

from .model import RULES, average, batch, pick

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"trust": "Trust every workshop", "tight": "Drawings twice as strict", "again": "Measure every part again", "master": "One master piece for all"}


def main() -> None:
    c = yaml.safe_load((ROOT / "config.yml").read_text())
    seeds = range(1, c["runs"] + 1)
    table = {r: average(c, r, seeds) for r in RULES}
    for r in RULES:
        print(f"{NAMES[r]:26}", {k: round(v, 1) for k, v in table[r].items()})
    visits = [sum(batch(c, i, "visit", pick(c, i, n))["fit"] for i in seeds) / c["runs"] for n in range(6)]
    print("fit after 0 to 5 visits, chosen by the clues:", [round(v, 1) for v in visits])
    cool = average({**c, "warm": [0, 0]}, "trust", seeds)["fit"]
    print("only the warm parts cured:", round(cool, 1), " only the gauges cured:", round(average({**c, "drift": 0}, "trust", seeds)["fit"], 1))
    (ROOT / "reports/results.json").write_text(json.dumps({"table": table, "visits": visits, "cool": cool}, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": c, "table": table, "visits": visits}))
    fig, axes = plt.subplots(4, 1, figsize=(8.8, 5.6), sharex=True)
    for ax, r in zip(axes, RULES):
        g = [x for i in range(1, 121) for x in batch(c, i, r)["gaps"]]
        ax.axvspan(c["gap"] - c["play"], c["gap"] + c["play"], color="#cfe3d2")
        ax.hist(g, bins=range(-60, 181, 4), color="#2d5f7c")
        ax.set_yticks([])
        ax.spines[["top", "right", "left"]].set_visible(False)
        ax.text(-58, ax.get_ylim()[1] * 0.62, f"{NAMES[r]}\n{table[r]['fit']:.0f} of 100 fit", va="center")
    axes[0].set_title("The gap in 12,000 units. Green: the unit works", loc="left")
    axes[-1].set_xlabel("Gap in micrometres (a hair is about 70)")
    fig.tight_layout()
    fig.savefig(ROOT / "assets/gaps.png", dpi=130)


if __name__ == "__main__":
    main()
