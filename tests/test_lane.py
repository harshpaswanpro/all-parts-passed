import json
import subprocess
from pathlib import Path

import pytest
import yaml

from lane.model import RULES, average, batch, best, lane, pick

ROOT = Path(__file__).resolve().parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())
R = {r: average(C, r, range(1, 81)) for r in RULES}


def test_units_fail_although_every_part_passed():
    assert R["trust"]["fit"] < 85


def test_stricter_drawings_cost_more_and_hardly_help():
    assert R["tight"]["fit"] - R["trust"]["fit"] < 6
    assert R["tight"]["money"] > 1.5 * R["trust"]["money"]


def test_the_master_piece_wins_and_is_cheapest():
    assert R["master"]["fit"] > 97
    assert min(R, key=lambda k: R[k]["money"]) == "master"


def test_with_true_gauges_the_drawings_are_good_enough():
    c = {**C, "drift": 0, "warm": [0, 0]}
    assert average(c, "trust", range(1, 41))["fit"] > 97


def test_three_visits_by_the_clues_get_most_of_the_gain():
    fit = [sum(batch(C, i, "visit", pick(C, i, n))["fit"] for i in range(1, 201)) / 200 for n in (0, 3, 5)]
    assert fit[1] - fit[0] > 0.6 * (fit[2] - fit[0])
    assert best(C, 39, 3)[1] >= batch(C, 39, "visit", pick(C, 39, 3))["fit"]


def test_web_page_gives_the_same_batches():
    js = """import{batch,lane,pick,best,RULES}from'./web/model.js';const c=JSON.parse(process.argv[1]);
    console.log(JSON.stringify([2,39,77].map(s=>({b:RULES.map(r=>{const x=batch(c,s,r);return[x.fit,x.lost,x.money,...x.gaps]}),l:Object.values(lane(c,s)).map(q=>q.off),p:pick(c,s,3),q:best(c,s,3)}))))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps(C)],
                                    cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for s, g in zip((2, 39, 77), got):
        for r, row in zip(RULES, g["b"]):
            x = batch(C, s, r)
            assert row == pytest.approx([x["fit"], x["lost"], x["money"], *x["gaps"]], rel=1e-9)
        assert g["l"] == pytest.approx([q["off"] for q in lane(C, s).values()], rel=1e-9)
        assert g["p"] == pick(C, s, 3)
        assert g["q"][1] == best(C, s, 3)[1]
