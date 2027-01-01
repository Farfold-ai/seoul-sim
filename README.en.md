<div align="center">

[한국어](README.md) &nbsp; / &nbsp; **English**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.jpg">
  <img alt="SEOUL SIM — 10,000 virtual residents, 100 years in Seoul" src="docs/banner-light.jpg" width="100%">
</picture>

<br/>

[![Node.js 22.12.0](https://img.shields.io/badge/Node.js-22.12.0-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![No dependencies](https://img.shields.io/badge/npm_dependencies-0-1f2937?style=flat-square)](#quick-start)
[![No API key required](https://img.shields.io/badge/API_key-none-1f2937?style=flat-square)](#quick-start)
[![MIT](https://img.shields.io/badge/license-MIT-d9a23b?style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Farfold-ai/seoul-sim?style=flat-square&logo=github&color=d9a23b)](https://github.com/Farfold-ai/seoul-sim/stargazers)

[![Instagram @farfold.lab](https://img.shields.io/badge/Instagram-@farfold.lab-e4405f?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/farfold.lab/)

[Quick start](#quick-start) · [Agents](#how-the-agents-work) · [Experiments](#run-an-experiment) · [Results](#a-century-in-seoul) · [Code](#repository-layout) · [Help](#troubleshooting)

</div>

# Seoul Sim

**Which would come first in a simulated Seoul, a lunar base or a flying car?**

Start with 10,000 virtual residents across Seoul’s 25 districts. Follow them month by month from January 2026 through December 2125 as they meet, move, raise families and propose research projects. Click a resident on the map to explore their history, or follow a proposal through its design changes and independent review.

<img src="docs/seoul-play.gif" alt="A time-lapse of Seoul showing resident movements, population and research milestones across 100 simulated years" width="100%">

<div align="center">

**10,000 → 20,418 residents** · **5,253 marriages** · **15,228,078 decisions** · **63 projects approved**

[Research timeline](motion/RESULTS.md) · [All 66 projects (CSV)](motion/technologies.csv) · [Model details](motion/README.md)

</div>

The map and the linked research records are in Korean. This guide includes the Korean labels you’ll see on screen.

## Quick start

Install [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/en/download). We verified the reference run with Node.js 22.12.0. Everything runs locally on the CPU. You don’t need a GPU, an API key or an `npm install` step.

### 01 · Get the code

```bash
git clone https://github.com/Farfold-ai/seoul-sim.git
cd seoul-sim
```

Already cloned the repository? Open a terminal in `seoul-sim` and run `git pull --ff-only`.

### 02 · Create the residents and simulate 100 years

Run these commands in order. Let each one finish before starting the next.

```bash
node motion/run.mjs
node motion/run.mjs --trace
node motion/verify.mjs
```

The first run creates the residents and advances the city by 1,200 months. The second repeats the same run and traces the first meeting of each pair who dated. The verifier checks movement records, population totals and research decisions, then compares nine output files with the reference checksums.

The last command should print the following line with the default settings.

```text
PASS { alive: 20418, decisions: 15228078, approved: 63, files: 9 }
```

### 03 · Open the map

```bash
node motion/serve.mjs
```

When the terminal displays the address, open **[the Seoul map](http://127.0.0.1:8765/)** in your browser. Keep the terminal open while exploring.

| What to explore | Where to click |
|---|---|
| Watch a century in 30 seconds | Select **30초 요약** and watch the date and population change. |
| Follow a resident | Open **주민 기록**, enter a resident ID and select **조회**. Compare their initial and final action weights. |
| Trace an invention | Open **AI 제안** and search for `242`. Compare the proposal date for the lunar rock furnace with the approval date. |
| Investigate a delay | Under **연구 기록**, look for **하늘을 나는 자동차** (flying car) and inspect the two redesigns. |

The server listens only on your computer. Press Ctrl+C in its terminal to stop it.

## How the agents work

Each resident is an agent with **24 individual action weights**. A single program updates those weights as residents gain experience. It makes no calls to language models.

```mermaid
flowchart LR
  A["8 personal inputs"] --> B{"Monthly choice"}
  B --> C["Rest"]
  B --> D["Socialize"]
  B --> E["Research"]
  C --> F["Mood change and research reward"]
  D --> F
  E --> F
  F --> G["Update individual weights"]
  G --> A
```

| Setting | Reference value |
|---|---|
| Initial residents | 10,000 people aged 18–72 across 25 districts |
| Time step | Monthly, January 2026 to December 2125 |
| Random seeds | City 7, action learning 991 |
| Decision model | 8 inputs × 3 actions = 24 weights per resident |
| Research eligibility | Ages 20–64 |
| Research resource multiplier | 1.6 |

The inputs are age, stress, loneliness, openness, extraversion, neuroticism, joy and a constant bias. Starting at age seven, each resident samples an action from the probabilities calculated for that month. Residents outside the research age range choose between rest and socializing.

<details>
<summary><b>What happens during a month?</b></summary>

1. **Choose an action.** Each resident scores the available actions using their inputs and weights. The model converts those scores to probabilities and draws an action.
2. **Move.** Residents who socialize may visit a nearby district. Researchers with an assigned project travel to its field hub.
3. **Build relationships.** Residents active in the same district can meet. After a year of dating, a couple may marry and move in together depending on their closeness and a random draw.
4. **Learn.** When the change in mood plus any research bonus exceeds the resident’s usual reward, the model adjusts their weights to favor that action in similar circumstances.

[Learning loop](motion/run.mjs) · [Life and relationships](motion/agents/mass.mjs) · [Travel and project assignments](motion/agents/travel.mjs)

</details>

## Run an experiment

1. Leave the original map open. Open a second terminal in the `seoul-sim` folder and run one experiment from the table.
2. When the terminal prints `http://127.0.0.1:8766/`, open [the experiment map](http://127.0.0.1:8766/) in a new browser tab. Compare it with the original tab.
3. To try a different condition, press Ctrl+C in the second terminal and run the next command. Once the address appears again, refresh the experiment tab.

| Scenario | Command | Final population | Projects approved |
|---|---|---:|---:|
| Start with 18 research projects | Follow the quick start above | 20,418 | 63 |
| Start with no assigned projects | `node motion/experiment.mjs --no-initial` | 18,676 | 48 |
| Reduce research resources from 1.6× to 1.0× | `node motion/experiment.mjs --tech=1.0` | 14,148 | 44 |

With `--no-initial`, residents can propose projects from the first month. They combine 90 predefined application ideas with traits from different fields. The model starts without assigned projects, but the design vocabulary and combination rules still come from the code.

To explore chance, run `node motion/experiment.mjs --seed=8`. To reopen a saved experiment without recalculating it, append `--open` to the same command. Use `--check-only` to run and verify an experiment without opening a server.

[Experiment notes in Korean](docs/experiments.md) · [Scenario settings](motion/config/scenario.mjs)

## A century in Seoul

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/residents-dark.en.svg">
  <img src="docs/residents-light.en.svg" alt="Year-end population increased from 10,157 in 2045 to 20,418 in 2125" width="100%">
</picture>

The population more than doubled, largely because of migration. The city began with 10,000 residents and recorded 3,479 births, 30,590 arrivals and 23,651 deaths. That left **20,418 residents** at the end of 2125.

The reference run began with 18 predefined projects and accepted 48 resident proposals for study. All 18 initial projects and 45 resident proposals passed the simulated review. Three were still awaiting assignment or verification when the simulation ended.

| Approval date | Milestone in the model |
|---|---|
| July 2028 | An AI primary care assistant organizes symptoms and records before appointments. |
| April 2035 | Fusion power passes review, unlocking follow-up research. |
| May and June 2042 | The lunar base passes first. The flying car follows one month later after two redesigns. |
| March 2047 | The lunar rock furnace proposed by resident 242 in January 2038 passes its final review. |

Projects go through proposal, feasibility assessment, virtual testing, design review and possible redesign, independent verification, and a commercialization decision. The model uses abstract load and cost scores. These dates describe a fictional scenario. They cannot establish technical feasibility or predict Seoul’s future.

## Repository layout

| Directory | Purpose | Start here |
|---|---|---|
| [motion/](motion/) | Simulation and experiments | [Main loop](motion/run.mjs) · [Experiment runner](motion/experiment.mjs) |
| [config/](motion/config/) | Seeds, population and resources | [scenario.mjs](motion/config/scenario.mjs) |
| [agents/](motion/agents/) | Residents, relationships and travel | [mass.mjs](motion/agents/mass.mjs) · [travel.mjs](motion/agents/travel.mjs) |
| [research/](motion/research/) | Initial projects, proposals and review | [seeds.mjs](motion/research/seeds.mjs) · [tech.mjs](motion/research/tech.mjs) · [review.mjs](motion/research/review.mjs) |
| [map/](motion/map/) | Map interface and local server | [Map](motion/map/index.html) · [Server](motion/serve.mjs) |
| [verification/](motion/verification/) | Reference values and checks | [Reference](motion/verification/reference.json) · [Verifier](motion/verify.mjs) |
| [docs/](docs/) | Experiment notes and visual assets | [Experiments](docs/experiments.md) |

<details>
<summary><b>Where are the results saved?</b></summary>

The first run creates `motion/output/`. Experiments are stored in separate folders under `motion/output/experiments/`. Repeating the same settings overwrites the corresponding results.

| File | Contents |
|---|---|
| `settings.json` | Applied settings and model inputs |
| `initial.json` · `agents.json` | Initial and final resident states and action weights |
| `months.json` · `travel.bin` | Monthly activities and travel between districts |
| `journal.json` · `first.json` | Life events and first meetings |
| `proposals.json` · `results.json` | Proposals, annual population and research decisions |

</details>

## Troubleshooting

| Symptom | What to check |
|---|---|
| The terminal cannot find `node` | Install Node.js, reopen the terminal and run `node --version`. |
| The program cannot find `journal.json` | Run `node motion/run.mjs` before using `--trace`. |
| The map will not open | Keep the server terminal open. Copy the full address printed after the run finishes into the browser’s address bar. |
| Verification differs from the example | Check the default settings and Node.js 22.12.0. Experiments validate their own records and skip the nine reference checksum comparisons, so `files: 0` is expected. |

[MIT License](LICENSE) · [FARFOLD](https://www.instagram.com/farfold.lab/)
