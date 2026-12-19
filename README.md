# ClearError

**Cryptic error messages, translated into plain English.**

ClearError reads the problems your language tools already report in VS Code and explains each one in three parts:

1. **What's wrong** — in one sentence, no jargon.
2. **Why it happens** — the usual causes.
3. **How to fix it** — concrete things to try.

It works with **every programming language**: it builds on VS Code's diagnostics (which every language extension produces) and its pattern catalog covers the common errors of the major ecosystems, with a smart fallback for everything else. The original message is always kept, so you can double-check the explanation.

```text
Before:  TypeError: Cannot read properties of undefined (reading 'map')
After:   Reading 'map' from undefined
         The code tried to read '.map' of a value that is undefined.
         Fix: guard it (`if (!value) return;`, `value?.map(...)`) or find where the value should have been set.
```

## Features

- **Plain-English explanations** for diagnostics across every language, shown in:
  - a dedicated **ClearError panel** in the activity bar (grouped by file, with details),
  - **hover cards** on the offending line,
  - **inline hints** at the end of the line (optional),
  - a **quick fix** ("ClearError: Explain this problem in plain English").
- **Explain any error message** with `ClearError: Explain an Error Message…` — paste a stack trace or compiler output, even from a language VS Code doesn't know.
- **Works with all languages** by consuming standard VS Code diagnostics: TypeScript/JavaScript, Python, Java, C/C++, C#, Rust, Go, Ruby, PHP, SQL, shell, HTML/CSS, JSON/YAML/XML and anything else with a language extension.
- **190+ built-in patterns** covering the errors people actually hit, with specific fixes (not just "check your code").
- **Zero runtime dependencies** and no telemetry. Nothing leaves your machine.
- **Settings** to turn hints, hovers or the status bar off.

## Install

Grab the latest `.vsix` from the [Releases page](https://github.com/UsualGothubGeek92735/clearerror/releases) and either:

```bash
code --install-extension clearerror-0.1.0.vsix
```

or open VS Code → Extensions → `…` → **Install from VSIX…**

> Not on the Marketplace yet. Every release ships the packaged VSIX.

## Usage

Just code. When a problem appears:

- open the **ClearError** icon in the activity bar,
- or hover the squiggly line,
- or press `Ctrl+.` (`Cmd+.` on macOS) on the problem and pick **ClearError: Explain this problem in plain English**.

To explain a message that isn't in the editor, run **ClearError: Explain an Error Message…** from the Command Palette and paste it in. You can also select any error text (a stack trace in a log file, compiler output in a terminal dump) and choose **ClearError: Explain Selected Error Text**.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `clearerror.enabled` | `true` | Turn the extension on or off. |
| `clearerror.inlineHints.enabled` | `true` | Show a short hint after lines with problems. |
| `clearerror.inlineHints.maxLength` | `60` | Maximum hint length. |
| `clearerror.hover.enabled` | `true` | Add explanations to hover cards. |
| `clearerror.statusBar.enabled` | `true` | Show the explained-problem count in the status bar. |
| `clearerror.showWarnings` | `true` | Include warnings, not just errors. |

## How it works

```
VS Code diagnostics (any language)
        │
        ▼
  normalize the message ── strip ANSI, paths, stack frames
        │
        ▼
  match the pattern catalog ── 190+ language-specific explanations
        │
        ▼
  no match? → generic heuristics + cleaned-up message
        │
        ▼
  tree view · hover · inline hint · quick fix · explain command
```

The catalog lives in [`src/catalog.js`](src/catalog.js) and the engine in [`src/explain.js`](src/explain.js). Adding an explanation is just adding an entry:

```js
entry('py.my-error', /MyError: something bad with '([^']+)'/, {
  title: "Something bad happened with '{1}'",
  plain: 'A sentence saying what is wrong.',
  why: 'The usual causes.',
  fix: 'Concrete steps to fix it.',
}),
```

## Development

Requirements: Node.js 20+ and VS Code 1.85+.

```bash
npm test              # run the test suite (node:test, no dependencies)
npm run package       # build dist/clearerror-<version>.vsix
code --extensionDevelopmentPath=.   # or press F5 in VS Code
```

The tests check every explanation and validate the whole catalog (unique ids, complete fields, no template referencing a capture group the regex doesn't have).

## Releases

Every push to `main` automatically creates a **new GitHub release** with:

- a version derived from the latest tag (`v0.1.1` → `v0.1.2`, …),
- the packaged `.vsix` attached,
- detailed notes generated from the commits since the previous tag.

That behavior lives in [`.github/workflows/auto-release.yml`](.github/workflows/auto-release.yml). Add `[skip release]` to a commit message to opt out, or run `scripts/release.sh` to release manually.

## License

[MIT](LICENSE)
