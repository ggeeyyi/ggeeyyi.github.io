<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/mark-dark.png">
    <img src="docs/assets/readme/mark-light.png" alt="The Nanolize mark: a thin green n inside a cloud of stardust" width="112" height="112">
  </picture>
</p>

<h1 align="center">Nanolize</h1>

<p align="center">
  <b>Nanolize Code with Agents</b><br>
  Nanolize rewrites a repository from scratch into a nano one.<br>
  Half the tokens, and preserve all (selected) behaviors.
</p>

<p align="center">
  <a href="https://ggeeyyi.github.io/nanolize/">Project page</a> ·
  <a href="#results">Results</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/manual.md">Manual</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="docs/assets/readme/teaser.jpg" alt="Detectron2 as a graph of its code, and the part of it that is left after Nanolize: 76,888 lines become 36,458, and all 382 behavior checks pass" width="900">
</p>

Agents write more of our code every day, and codebases bloat. Bloat is cognitive load. Agents pay for it in tokens, every time they read, change or run the code. Nanolize rewrites the code so that every one of those tasks costs less.

Nanolize is a harness, not a model. Install it once, name a repository, and the coding agent you already use (Claude Code or Codex) does the rewrite:

```text
/nanolize:nanolize path/to/repo        # in Claude Code
$nanolize path/to/repo                 # in Codex
```

- **Written again, not trimmed.** A fresh author agent starts with a new context and an empty workspace. It works from the functional contract of the capabilities you selected. It may read the original's source, lent read-only, and it copies none of it.
- **Behavior is frozen first.** Before any nano code exists, the original's checks are run and recorded. Each capability is switched off in the original to see whether a test notices, and test designers write tests for the capabilities that nothing covers.
- **The author never sees a test, and plain code decides what passes.** A verifier that is not a model runs the frozen checks on every candidate, compares the results with the original's, and installs the result in a fresh environment. Failures go back to the author as repairs.
- **You choose the scope.** The usable core is selected by default. Add optional capabilities, keep everything with `scope=all`, or keep some files as the original's with `carry=`.
- **Evidence comes with the code.** A run delivers a result branch, a standalone copy of the nano repository, and a report that says what was checked, what was not, and how much of the code repeats the original.

## Results

Smaller code, the same checks. Sizes are tokens of source and configuration, counted with one pinned tokenizer on both sides.

Eight libraries, every capability kept:

| Repository | Source tokens | Behavior checks that pass |
| --- | ---: | ---: |
| [jab/bidict](https://github.com/jab/bidict) | −58.72% | 58 / 58 |
| [pallets/click](https://github.com/pallets/click) | −42.90% | 136 / 136 |
| [more-itertools/more-itertools](https://github.com/more-itertools/more-itertools) | −62.27% | 10 / 10 |
| [pypa/packaging](https://github.com/pypa/packaging) | −41.00% | 137 / 137 |
| [theskumar/python-dotenv](https://github.com/theskumar/python-dotenv) | −48.79% | 15 / 15 |
| [psf/requests](https://github.com/psf/requests) | −50.49% | 91 / 91 |
| [hukkin/tomli](https://github.com/hukkin/tomli) | −46.55% | 18 / 18 |
| [tqdm/tqdm](https://github.com/tqdm/tqdm) | −44.80% | 84 / 84 |
| **Mean, and total** | **−49.44%** | **549 / 549** |

Six larger repositories, each also accepted on what people run it for:

| Repository | What was rewritten | Source tokens | Check groups that pass | Accepted on |
| --- | --- | ---: | ---: | --- |
| [nerfstudio-project/nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | all 14 capabilities | −54.5% | 59 / 59 | Training reaches the original's image quality: the largest gap in held-out PSNR is 0.18 dB |
| [mit-han-lab/llm-awq](https://github.com/mit-han-lab/llm-awq) | 8 of 9 capabilities, the CUDA extension kept | −48.8% | 30 / 30 | 15 of 15 quantization runs give the original's model, bit for bit |
| [NVlabs/LongLive](https://github.com/NVlabs/LongLive) | inference, three modes | −77.0% | 31 / 31 | 5,730 of 5,730 generated frames are the original's, bit for bit |
| [deepseek-ai/DeepInfer](https://github.com/deepseek-ai/DeepInfer) | 18 of 25 capabilities, 7 kept as they are | −48.1% | 58 / 59 (the original passes 56) | Serves the full model on 12 GPUs, 3.8% faster than the original |
| [facebook/react](https://github.com/facebook/react) | the `react` package | −27.9% | 47 / 47 | React's own tests and React's own build |
| [morluto/rea](https://github.com/morluto/rea) | the executable header reader | −53.9% | 5 / 5 | 26 of 26 released executables are read as the original reads them |

For llm-awq and DeepInfer the percentage is of the code that was open to rewriting. For React and rea, which were run with the core scope, it is of the part that was rewritten. The [project page](https://ggeeyyi.github.io/nanolize/) has the full verification of each repository.

## Quick start

Nanolize needs Python 3.11 or later, Git, and a coding agent that is logged in: Claude Code or Codex. It is developed and run on Linux. Claude Code runners also need `bwrap` (bubblewrap).

### 1. Install the runtime

```bash
git clone https://github.com/WeianMao/nanolize.git
python3 -m venv ~/.local/share/nanolize/venv
~/.local/share/nanolize/venv/bin/pip install ./nanolize
ln -s ~/.local/share/nanolize/venv/bin/nanolize ~/.local/bin/nanolize
nanolize --version
```

The `nanolize` command has to be on the `PATH` your agent starts with. Keep its environment somewhere a run's sessions can read, not under `/tmp`.

### 2. Add the plugin

The repository is a plugin marketplace for both agents. The plugin brings three skills and the Nanolize MCP server.

Claude Code:

```bash
claude plugin marketplace add git@github.com:WeianMao/nanolize.git
claude plugin install nanolize@nanolize
claude plugin list        # nanolize@nanolize ... Status: enabled
claude mcp list           # plugin:nanolize:nanolize ... Connected
```

Codex:

```bash
codex plugin marketplace add git@github.com:WeianMao/nanolize.git
codex plugin add nanolize@nanolize
```

Any other MCP client can start the server itself with `nanolize serve`.

### 3. Nanolize a repository

Start a conversation next to the repository and name its folder. The folder must be a Git checkout with nothing uncommitted.

```text
/nanolize:nanolize tqdm                # Claude Code
$nanolize tqdm                         # Codex
```

The agent opens a local page that shows the run as it goes, through six stages: Discover, Select scope, Freeze contract, Rewrite, Verify & repair and Deliver. You choose the capabilities to keep on that page and press Submit. To let a run go from start to end with nobody at the keyboard, name the scope and add `unattended=on`:

```text
/nanolize:nanolize tqdm scope=all unattended=on performance=on
```

A run writes nothing into your checkout and commits nothing on your branch. It works in `nanolize-runs/<repository>/` beside the repository, installs the project's test dependencies in an environment there, and keeps its own branches (`nanolize/input-<id>` for the tests it recovers, and the result branch). Nanolize never merges a result branch, and nothing is uploaded unless you ask for it.

When a run is over, `nanolize stop` ends what it left running, and `nanolize reset path/to/repo` shows what a clean start would remove (it acts only with `--yes`).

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
| `unattended=` | `off`, `on` | With `on` the agent submits the selection you named and works round errors by itself, recording each one in `issues.md` |
| `performance=` | `off`, `on` | With `on` the rewrite is also held to what the project itself declares about its performance, measured against the original |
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

## How it works

There is no script to follow. A controller reads the state of the run and calls whichever tool the repository needs next.

| Role | What it does | What it never sees |
| --- | --- | --- |
| Host agent | Your conversation. It maps the repository into capabilities and prepares the test environment | It never writes the nano code |
| Controller | Reads the state of the run and decides what runs next | The source code |
| Author | Writes the nano code from the functional contract, and repairs it | A test, or the Git history |
| Test designer | Writes tests for capabilities that no test covers | The new code |
| Verifier | Runs the frozen checks and compares with the original. Plain code, not a model | |

| Stage | What happens |
| --- | --- |
| 1. Discover | Static evidence is collected and a structure index is built (the source is parsed, not run). The agent maps the repository into a tree of capabilities and their checks |
| 2. Select scope | You choose what to keep on a local page. Submit starts the job |
| 3. Freeze contract | The original's checks are run and frozen as the baseline. Capabilities are switched off one at a time to see which tests notice, and tests are designed for the ones nothing notices |
| 4. Rewrite | Fresh authors write the selected capabilities in an empty workspace |
| 5. Verify & repair | Every candidate is checked against the frozen baseline and installed afresh. A confirmed regression is repaired where it is, and the scope never shrinks to make a size |
| 6. Deliver | The result branch, a standalone copy and the report |

Three rules hold from the first attempt to the last repair:

1. **Functionality comes before compression.** The size target is advisory: half of the original's source and configuration tokens by default. A repair may grow the code, and an unmet target never removes a capability.
2. **Everything that was selected is owed.** Established calls, supported inputs, results, validation, errors and the output people rely on are kept. What was left out is said, and it is never counted as compression.
3. **A failed check is never called a pass.** What could not be run or measured is reported as a gap.

Passing a finite set of checks is evidence that behavior was kept. It is not a proof that two programs are equivalent.

## What you get

- **A result branch** in your repository: `claude/nanolize-<job id>` or `codex/nanolize-<job id>`.
- **A local copy** of the nano repository beside the original, `<repo>-nanolized-<date>-<time>`. It is uploaded to GitHub only when you press Upload on the run page.
- **A report** bound to that code: the capability graph, sizes before and after, every check with its result on the original and on the nano code, what the delivery lacks against the original, and how much of it repeats the original line for line.
- **A status** that says how far the evidence goes: `succeeded`, `completed_with_gaps` (something could not be verified, and the report names it) or `delivered_with_failures` (repair stopped with failing tests, which are listed for you).

## What it works on

- **Python** projects are the main case.
- **Node and TypeScript** projects get a Node environment and their own test runners. See [Node and TypeScript projects](docs/node-projects.md).
- **Other languages**, such as a Go module, a Rust crate or a C library, are covered in part. See [projects in other languages](docs/other-languages.md).
- **Compiled and device code** can stay as the original's with `carry=`, and capabilities that this machine cannot verify follow `untested=`.
- **Clusters.** On a machine with a scheduler, the checks are submitted as jobs, on GPU partitions where they need GPUs.

## More tools

| Command | What it is for |
| --- | --- |
| `nanolize task-effort-measure`, `nanolize task-effort-report` | Measure what an agent spends on the same tasks on two copies of a code base, with an interval. A job does not measure this. See [task effort](docs/task-effort.md) |
| `nanolize count-tokens` | Count source and configuration tokens as a job counts them. It reads only and needs no network |
| `nanolize run-watch` | Follow a run in the terminal instead of in the browser |
| `nanolize stop`, `nanolize reset` | End what runs left behind. Start a repository again from nothing |
| `nanolize serve` | The MCP server on stdio, for any MCP client |

## Documentation

- [The manual](docs/manual.md): every stage, tool and option in full
- [Select a functional graph, then rewrite it](docs/graph-rewrite.md)
- [The run page](docs/run-page.md) and [trajectories](docs/trajectory.md): watching a run and reading it afterwards
- [The structure index](docs/structure-index.md) and the scope check
- [Private knowledge for the author](docs/agent-knowledge.md)
- [Job tools and stage-by-stage debugging](docs/job-tools.md)
- [What each agent reads](docs/prompts.md): every prompt, as its role receives it
- [Evidence, execution and delivery](docs/reliable-workflows.md) and [reports](docs/post-nanolize-reports.md)

## Development

```bash
python -m unittest discover -s tests -v      # the reference run; python scripts/run_tests.py runs it in parallel
node --test tests/*.test.cjs tests/*.test.mjs
python scripts/sync_workflow_docs.py --check
python scripts/sync_prompt_docs.py --check
```

## Citation

```bibtex
@techreport{nanolize2026,
  title  = {Nanolize Code with Agents},
  author = {{Nanolize Contributors}},
  year   = {2026}
}
```

## License

Nanolize is released under the MIT license. See [LICENSE](LICENSE).
