# All parts passed

> **Every part passed its check. Why does the unit not fit?** The gauges disagree. One master piece for all five workshops lifts good units from 74% to 99%.

A small gear unit is made of five parts from five workshops. Every part passes the check of its own workshop. Then the units are put together, and a quarter of them do not fit. Who is wrong?

**[Walk down the lane](https://harshpaswanpro.github.io/all-parts-passed/)**

![A lane of small workshops in the monsoon rain](assets/lane.jpg)

**Play one morning.** Yesterday's batch does not fit, although every part passed. You carry one master piece of known size and have time for three workshops. Read the clues, choose where to go, watch the needle, and put a new batch together.

![The master piece on a gauge in the spacer workshop](assets/gauge.jpg)
![A hundred units on the table, sorted into two trays](assets/table.jpg)

## Why I made it

In October 2026 I read about a Bengaluru company that [turns scattered small machine shops into one supply chain](https://thedeeptechin.substack.com/p/venttup-raises-3-million-from-rainmatter) for precision parts. When parts from several shops have to fit together, each shop can only check its own. I wanted to see how much can go wrong when nobody makes a visible mistake. I do not know how any real company checks its gauges.

## What it found

100 units a batch, five parts, a gap that must be right within 32 micrometres, average of 400 simulated batches:

| How the lane is run | Units that fit | Extra cost for a batch | Batches with more than 20 bad units |
|---|---|---|---|
| Trust every workshop | 74 | ₹48,200 | 37% |
| Drawings twice as strict | 76 | ₹85,300 | 33% |
| Measure every part again in one room | 82 | ₹5,56,300 | 26% |
| Take one master piece to all five gauges | 99 | ₹7,900 | 0% |

- **Stricter drawings almost double the extra cost and hardly help.** They remove parts that differ from the others of the same workshop. They cannot see an error that all of them share.
- **Measuring again finds bad parts too late.** They are already made, and about 740 go back for 100 units.
- **Drifting gauges matter much more than warm parts.** Curing only the gauges gives 98 of 100, curing only the warm parts 76.
- **If only three workshops can be visited, the clues help.** Choosing by the age of the last check and by long, warm parts gives 92 on average.

![The gap in 12,000 units for four ways to run the lane](assets/gaps.png)

## How it works

- `src/lane/model.py` gives each gauge an error that grows with the time since its last check. A part that is measured warm shrinks later, by 0.0117 micrometres for each millimetre and kelvin.
- A part passes if its own workshop reads it within 18 micrometres of the drawing. The five errors then add up in the stack.
- A visit with the master piece sets the gauge right, except for a small rest, and the parts cool down before they are measured.
- `web/` runs the same model in the browser. A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m lane        # writes reports/, assets/gaps.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

All sizes, errors and prices are my guesses (`config.yml`), and the result depends most on how far gauges drift. If they are checked every month, trusting the workshops is almost good enough. People who measure in different ways, tools that wear during a batch, and parts that can be repaired instead of thrown away are left out. A first real check would be cheap: send one piece around five workshops, let each write down its size, and compare.

A practice project by Harsh Paswan. Not connected to any company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
