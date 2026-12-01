<p>
<picture><img src="docs/assets/readme/hero/top.gif" width="100%" align="top"
  alt="nanolize Code with Agents. One line in a terminal: an agent (claude, codex, gemini, deepseek), nanolize, a repository."></picture><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/row-left.png"><img src="docs/assets/readme/hero/row-left.png" width="6.77%" align="top"
  alt=""></picture><a href="https://ggeeyyi.github.io/nanolize/"><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/project-page.png"><img src="docs/assets/readme/hero/project-page.png" width="14.27%" align="top"
  alt="Project page"></picture></a><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/gap-1.png"><img src="docs/assets/readme/hero/gap-1.png" width="1.041%" align="top"
  alt=""></picture><a href="https://ggeeyyi.github.io/nanolize-docs/"><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/document.png"><img src="docs/assets/readme/hero/document.png" width="12.5%" align="top"
  alt="Document"></picture></a><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/gap-2.png"><img src="docs/assets/readme/hero/gap-2.png" width="1.041%" align="top"
  alt=""></picture><a href="#quick-start"><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/quick-start.png"><img src="docs/assets/readme/hero/quick-start.png" width="13.02%" align="top"
  alt="Quick start"></picture></a><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/gap-3.png"><img src="docs/assets/readme/hero/gap-3.png" width="1.041%" align="top"
  alt=""></picture><a href="#citation"><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/tech-report.png"><img src="docs/assets/readme/hero/tech-report.png" width="13.75%" align="top"
  alt="Tech Report"></picture></a><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/row-right.png"><img src="docs/assets/readme/hero/row-right.png" width="36.547%" align="top"
  alt=""></picture><picture><source media="(max-width: 1011px)" srcset="docs/assets/readme/hero/narrow/bottom.png"><img src="docs/assets/readme/hero/bottom.png" width="100%" align="top"
  alt=""></picture>
</p>

## 💡 TLDR: *nanolize* rewrites a repository from scratch into a nano one. Half the tokens, and preserve all (selected) behaviors.

Agents write more of our code every day, and codebases bloat. Bloat is cognitive load. Agents pay for it in tokens, every time they read, change or run the code. *nanolize* rewrites the code so that every one of those tasks costs less.

*nanolize* is a harness, not a model. Install it once, name a repository, and the coding agent you already use does the rewrite.

## Quick Start

### Installation

*nanolize* needs Python 3.11 or later, Git, and a coding agent that is logged in. Claude Code runners also need `bwrap` (bubblewrap).

1. Install the runtime, and put the `nanolize` command on the `PATH` your agent starts with:

```bash
git clone https://github.com/WeianMao/nanolize.git
python3 -m venv ~/.local/share/nanolize/venv
~/.local/share/nanolize/venv/bin/pip install ./nanolize
ln -s ~/.local/share/nanolize/venv/bin/nanolize ~/.local/bin/nanolize
nanolize --version
```

2. Add the plugin to your agent. It brings three skills and the *nanolize* MCP server.

```bash
# Claude Code
claude plugin marketplace add git@github.com:WeianMao/nanolize.git
claude plugin install nanolize@nanolize

# Codex
codex plugin marketplace add git@github.com:WeianMao/nanolize.git
codex plugin add nanolize@nanolize
```

Any other agent that speaks MCP can start the server itself with `nanolize serve`.

### *nanolize* your repo in one line

Start a conversation next to the repository and name its folder. The folder must be a Git checkout with nothing uncommitted.

```text
/nanolize:nanolize path/to/repo        # Claude Code
$nanolize path/to/repo                 # Codex
```

The agent opens a local page that shows the run as it goes. You choose the capabilities to keep there and press Submit. To let a run go from start to end with nobody at the keyboard, name the scope and add `unattended=on`:

```text
/nanolize:nanolize path/to/repo scope=all unattended=on
```

A run writes nothing into your checkout and commits nothing on your branch. It works in `nanolize-runs/<repository>/` beside the repository and keeps its own branches. *nanolize* never merges a result branch, and nothing is uploaded unless you ask for it.

When a run is over, `nanolize stop` ends what it left running.

📖 How a run works, every option, the run page and the command line are in the **[documentation](https://ggeeyyi.github.io/nanolize-docs/)**.

## Examples

Repositories that *nanolize* has rewritten, across areas and languages. The [project page](https://ggeeyyi.github.io/nanolize/) shows several of them running beside their originals.

| Repository | Area | Language | Tokens | Scope |
|---|---|---|---|---|
| [nerfstudio-project/nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | 3D reconstruction | Python | −54.5% | All |
| [mit-han-lab/llm-awq](https://github.com/mit-han-lab/llm-awq) | LLM quantization | Python | −27.1% | All |
| [NVlabs/LongLive](https://github.com/NVlabs/LongLive) | Video generation | Python | −77.0% | Core |
| [deepseek-ai/DeepInfer](https://github.com/deepseek-ai/DeepInfer) | LLM serving | Python | −23.8% | All |
| [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) | LLM inference | C++ | −68.2% | Selected |
| [facebook/react](https://github.com/facebook/react) | Web UI | JavaScript | −52.9% | Core |
| [morluto/rea](https://github.com/morluto/rea) | Reverse engineering | TypeScript | −96.9% | Core |
| [lz4/lz4](https://github.com/lz4/lz4) | Compression | C | −47.0% | Core |
| [seanmonstar/httparse](https://github.com/seanmonstar/httparse) | HTTP parsing | Rust | −46.1% | All |
| [google/uuid](https://github.com/google/uuid) | Identifiers | Go | −60.5% | All |
| [ai/nanoid](https://github.com/ai/nanoid) | ID generation | JavaScript | −57.6% | Core |
| [flightcontrolhq/superjson](https://github.com/flightcontrolhq/superjson) | Serialization | TypeScript | −35.4% | All |
| [antfu/utils](https://github.com/antfu/utils) | Utilities | TypeScript | −56.1% | Core |
| [psf/requests](https://github.com/psf/requests) | HTTP client | Python | −50.5% | All |
| [pallets/click](https://github.com/pallets/click) | Command-line interfaces | Python | −42.9% | All |
| [pypa/packaging](https://github.com/pypa/packaging) | Python packaging | Python | −41.0% | All |
| [tqdm/tqdm](https://github.com/tqdm/tqdm) | Progress bars | Python | −44.8% | All |
| [more-itertools/more-itertools](https://github.com/more-itertools/more-itertools) | Iterator tools | Python | −62.3% | All |
| [jab/bidict](https://github.com/jab/bidict) | Data structures | Python | −58.7% | All |
| [hukkin/tomli](https://github.com/hukkin/tomli) | TOML parsing | Python | −46.6% | All |
| [theskumar/python-dotenv](https://github.com/theskumar/python-dotenv) | Configuration | Python | −48.8% | All |

**Tokens**: how much smaller the nano repository is than the original, 1 − (tokens of the nano repository) / (tokens of the original repository). **Scope**: what the nano repository keeps of the original. All: every capability. Core: the core capabilities. Selected: capabilities picked by hand or from a whitelist.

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
  title  = {nanolize Code with Agents},
  author = {{nanolize Contributors}},
  year   = {2026}
}
```

## License
- *nanolize* is released under the Apache 2.0 license.

## Acknowledgement
- [REA](https://github.com/morluto/rea): the plugin structure takes inspiration from REA.
- [codegraph](https://github.com/colbymchenry/codegraph): the structure index of a repository is built by codegraph.
