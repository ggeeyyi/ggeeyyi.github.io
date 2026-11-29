<p align="center" style="border-radius: 10px">
  <img src="docs/assets/readme/nanolize-logo.png" width="100%" alt="Nanolize"/>
</p>

# ✨ Nanolize: Nanolize Code with Agents

[![Project Page](https://img.shields.io/badge/Project-Page-76B900)](https://ggeeyyi.github.io/nanolize/)
[![Paper](https://img.shields.io/badge/Technical%20Report-Coming%20Soon-brown)](#citation)
[![Code](https://img.shields.io/badge/GitHub-Nanolize-blue)](https://github.com/WeianMao/nanolize)
[![Agents](https://img.shields.io/badge/Agents-Claude%20Code%20%7C%20Codex%20%7C%20MCP-black)](#quick-start)
[![License](https://img.shields.io/badge/License-Apache%202.0-green)](LICENSE)

<p align="center" style="border-radius: 10px">
  <img src="docs/assets/readme/teaser.jpg" width="100%" alt="A repository as a graph of its code, with the part that Nanolize keeps and writes again lit in green"/>
</p>

## 💡 TLDR: Nanolize rewrites a repository from scratch into a nano one. Half the tokens, and preserve all (selected) behaviors.

**Nanolize Code with Agents [[Project Page](https://ggeeyyi.github.io/nanolize/)]** <br />
Nanolize Contributors

Agents write more of our code every day, and codebases bloat. Bloat is cognitive load. Agents pay for it in tokens, every time they read, change or run the code. Nanolize rewrites the code so that every one of those tasks costs less.

Nanolize is a harness, not a model. Install it once, name a repository, and the coding agent you already use does the rewrite.

## TABLE OF CONTENTS
1. [Highlights](#highlights)
2. [Introduction](#introduction)
3. [Quick Start](#quick-start)
4. [Options](#options)
5. [Documentation](#documentation)
6. [How to contribute](#how-to-contribute)
7. [Citation](#citation)
8. [License](#license)
9. [Acknowledgement](#acknowledgement)

## Highlights
1. **Written again, not trimmed**: a fresh author agent starts with a new context and an empty workspace, and writes the selected capabilities from their functional contract. It may read the original's source, and it copies none of it.
2. **Behavior is frozen first**: before any nano code exists, the original's checks are run and recorded, and tests are designed for the capabilities that no test covers. The author never sees a test, and plain code decides what passes.
3. **A flexible pipeline for various kinds of repos**: there is no script to follow. A controller reads the state of the run and calls whichever tool the repository needs next.
4. **Any agent, any area**: plugins for Codex and Claude Code ship with the repository, and any agent that speaks MCP connects the same way. Nanolize has been run on 3D reconstruction, LLM quantization, video generation, LLM serving, web UI and reverse engineering.
5. **Saving tokens**: shorter agent trajectory, fewer token cost. A nano repository takes an agent less to read, change and run.

## Introduction
<p align="center" style="border-radius: 10px">
  <img src="docs/assets/readme/pipeline.jpg" width="100%" alt="The roles of a run and the tools the controller calls"/>
<strong>There is no script to follow. A controller reads the state of the run and calls whichever tool the repository needs next.</strong>
</p>

A run has four roles, and each is kept from what would let it cheat:

| Role | What it does |
| --- | --- |
| Controller | Decides what runs next |
| Author | Writes the nano code. Never sees a test |
| Test designer | Writes tests for what no test covers. Never sees new code |
| Verifier | Runs the frozen checks and compares with the original. Plain code, not a model |

It goes through three steps:

1. **Review**: you choose what to keep on the capability graph. The usable core is selected by default, and `scope=all` keeps everything.
2. **Run**: the checks are frozen, the code is rewritten and verified. A confirmed regression is repaired where it is, and the scope never shrinks to make a size.
3. **Report**: every check, the size, the repairs. The nano code is delivered as a result branch and as a standalone copy beside the original.

## Quick Start

### Installation

Nanolize needs Python 3.11 or later, Git, and a coding agent that is logged in. Claude Code runners also need `bwrap` (bubblewrap).

1. Install the runtime, and put the `nanolize` command on the `PATH` your agent starts with:

```bash
git clone https://github.com/WeianMao/nanolize.git
python3 -m venv ~/.local/share/nanolize/venv
~/.local/share/nanolize/venv/bin/pip install ./nanolize
ln -s ~/.local/share/nanolize/venv/bin/nanolize ~/.local/bin/nanolize
nanolize --version
```

2. Add the plugin to your agent. It brings three skills and the Nanolize MCP server.

```bash
# Claude Code
claude plugin marketplace add git@github.com:WeianMao/nanolize.git
claude plugin install nanolize@nanolize

# Codex
codex plugin marketplace add git@github.com:WeianMao/nanolize.git
codex plugin add nanolize@nanolize
```

Any other agent that speaks MCP can start the server itself with `nanolize serve`.

### Nanolize your repo in one line

Start a conversation next to the repository and name its folder. The folder must be a Git checkout with nothing uncommitted.

```text
/nanolize:nanolize path/to/repo        # Claude Code
$nanolize path/to/repo                 # Codex
```

The agent opens a local page that shows the run as it goes. You choose the capabilities to keep there and press Submit. To let a run go from start to end with nobody at the keyboard, name the scope and add `unattended=on`:

```text
/nanolize:nanolize path/to/repo scope=all unattended=on
```

A run writes nothing into your checkout and commits nothing on your branch. It works in `nanolize-runs/<repository>/` beside the repository and keeps its own branches. Nanolize never merges a result branch, and nothing is uploaded unless you ask for it.

When a run is over, `nanolize stop` ends what it left running.

### Try it without a model

Five demos run offline, with no model, GPU or network:

```bash
cd nanolize && python3 -m venv .venv && . .venv/bin/activate && python -m pip install -e .
python examples/run_capability_demo.py              # choose a scope, verify it, catch a regression that was put in
python examples/run_demo.py                         # a simplification that keeps every behavior
python examples/run_understanding_demo.py           # bind a capability map to a structure index
python examples/run_understanding_delivery_demo.py  # frozen output comparisons and a real wheel
python examples/run_graph_rewrite_demo.py           # the live rewriting pipeline, with a fixed offline writer
```

## Options

Options follow the folder as `key=value`. Every one has a default, so the folder alone is enough.

| Option | Values (default first) | What it does |
| --- | --- | --- |
| `scope=` | `core`, `all` | The preset the selection starts from: the usable core with what it depends on, or every capability |
| `unattended=` | `off`, `on` | With `on` the agent submits the selection you named and works round errors by itself |
| `performance=` | `off`, `on` | With `on` the rewrite is also held to what the project itself declares about its performance |
| `parallel=` | `off`, `on` | With `on` up to four authors write at once, and more checks run at a time |
| `pair=` | `off`, `on` | With `on` the run is two jobs: one freezes the contract and verifies, the other writes the first implementation meanwhile |
| `agent=` | the agent you started from, `codex`, `claude` | Which agent the job's runners are |
| `model=` | the agent's default | The model the job's runners use |
| `effort=` | `high`, `low`, `medium`, `xhigh`, `max` | How hard the runners reason (Claude Code runners only) |
| `carry=` | nothing, `auto`, paths | Files that stay as the original's, byte for byte. `auto` keeps device kernel code |
| `untested=` | `drop`, `keep`, `rewrite` | What becomes of a capability that cannot be verified on this machine |
| `index=` | `on`, `off`, `require` | Whether a structure index of the code is built before the capabilities are mapped |
| `public=` | `off`, `on` | With `on` the selection page gets a public link instead of one on this machine only |
| `account=`, `partition=`, `qos=`, `gpu_partition=`, `gpu_qos=` | found by the agent | Where the job's checks are submitted on a machine with a scheduler |
| `--cn` | | The progress page in Chinese |

## Documentation

- [The manual](docs/manual.md): every stage, tool and option in full
- [Select a functional graph, then rewrite it](docs/graph-rewrite.md)
- [The run page](docs/run-page.md) and [trajectories](docs/trajectory.md)
- [Node and TypeScript projects](docs/node-projects.md) and [projects in other languages](docs/other-languages.md)
- [Measuring what an agent spends on two copies of a code base](docs/task-effort.md)
- [What each agent reads](docs/prompts.md): every prompt, as its role receives it

## How to contribute
- Make sure to have git installed.
- Create your own [fork](https://github.com/WeianMao/nanolize/fork) of the project.
- Clone the repository on your local machine, using git clone and pasting the url of this project.
- Read the `Quick Start` section above, and run the tests before you push: `python -m unittest discover -s tests -v` and `node --test tests/*.test.cjs tests/*.test.mjs`.
- Commit and push your changes.
- Make a pull request when finished modifying the project.

## Citation
Please consider to cite our technical report and this framework, if they are helpful in your research.
```bibtex
@techreport{nanolize2026,
  title  = {Nanolize Code with Agents},
  author = {{Nanolize Contributors}},
  year   = {2026}
}
```

## License
- Nanolize is released under the Apache 2.0 license.

## Acknowledgement
- [REA](https://github.com/morluto/rea): the plugin structure takes inspiration from REA.
- [codegraph](https://github.com/colbymchenry/codegraph): the structure index of a repository is built by codegraph.
