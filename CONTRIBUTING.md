# Contributing to NPDateTime

Thank you for your interest in contributing to NPDateTime! We welcome contributions from the community to help make this the best Nepali datetime library for Rust.

## 📚 Documentation

Before you start, please familiarize yourself with the project documentation located in the `docs/` directory:

- **[Roadmap](docs/ROADMAP.md)**: See the project's current status and future plans. This is the best place to find tasks to work on.
- **[Development Guide](docs/DEVELOPMENT_GUIDE.md)**: Detailed technical guidelines, architecture principles, and coding standards. **Read this before writing code.**
- **[Implementation Guide](docs/IMPLEMENTATION_GUIDE.md)**: specific step-by-step guide for implementing features, particularly the astronomical calculator.
- **[Project Structure](docs/PROJECT_STRUCTURE.md)**: Overview of the codebase layout.

## 🛠 Getting Started

1.  **Fork the repository** on GitHub.
2.  **Clone your fork** locally. Then run `make hooks` once, so a commit or a push with unformatted code is refused before CI refuses it.
3.  **Install Rust**: Ensure you have the latest stable Rust toolchain installed.
4.  **Run Tests**: Make sure everything is working.
    ```bash
    cargo test
    ```

## 🎨 One code format

The code looks the same whatever editor you use. `make format` formats all of it, and `make format-check` only checks it, like CI.

| Code | Formatter | Rules |
| --- | --- | --- |
| Rust, with the bindings | `cargo fmt` | its defaults |
| Python | `ruff format` | `ruff.toml` |
| JavaScript | Prettier, and ESLint for the blank lines | `.prettierrc.json`, `.prettierignore`, `eslint.config.mjs` |
| Everything else | your editor | indentation from `.editorconfig` |

- Run `make format` once after cloning. It also installs ESLint and Prettier, which the editors use.
- **Zed** is ready after that. If it asks whether you trust the project, say yes, as ESLint runs from it.
- **VS Code** offers the extensions it needs when you open the folder. It formats JavaScript when you save.
- **JetBrains** needs Prettier, ESLint and Ruff switched on in the settings.
- The versions are fixed in `package.json` and `format.sh`, as another version can format a little differently. You need
  [uv](https://docs.astral.sh/uv/) and Node for them. A missing tool is only a message, CI still checks that code.
- JavaScript gets a blank line after the comment of the file and after the imports, and around functions, blocks and every
  statement of more than one line. Short statements that belong together stay together.
- CSS, HTML, JSON and Markdown have no formatter, please keep the layout that is there.

## 🤝 How to Contribute

1.  **Pick a Task**: Check `docs/ROADMAP.md` for open tasks.
2.  **Create a Branch**: Use a descriptive name (e.g., `feat/astronomical-calc` or `fix/leap-month`).
3.  **Follow the Style**: Adhere to the `docs/DEVELOPMENT_GUIDE.md`.
4.  **Write Tests**: Ensure your changes are covered by tests.
5.  **Submit a Pull Request**: Describe your changes clearly.

## 📅 The yearly calendar update

Nepal publishes the calendar of the next BS year around the end of January (Magh). Once a year somebody has to tell
npdatetime that this year is final. It takes a few minutes, and **you do not have to be a developer**: all of it can be done on
GitHub's website. An AI assistant can do it too, see [below](#let-an-ai-assistant-do-it).

The example is for BS 2084. Next year, read 2085 for 2084, and so on.

### 1. Compare the months

Open the published calendar and the row of 2084 in [`data/calendar_bs.csv`](data/calendar_bs.csv). The twelve numbers are the
days of Baisakh, Jestha, Ashadh, Shrawan, Bhadra, Ashwin, Kartik, Mangsir, Poush, Magh, Falgun and Chaitra:

```text
2084,31,31,32,31,31,30,30,30,29,30,30,30
```

Use a calendar that the Nepal Panchanga Nirnayak Bikas Samiti has approved. Other websites and apps may still show the
expected months, as we do. If the calendar is not published yet, stop here: nothing has to change.

- **All twelve are the same:** go on with step 2. This is the usual case.
- **Some are different:** do [this](#when-a-month-is-different) first.

### 2. Change the year in three places

Change only the year, `2083` to `2084`, and nothing else on the line:

| File | Line to change |
|---|---|
| [`src/lookup/mod.rs`](src/lookup/mod.rs) | `pub const CONFIRMED_YEAR: i32 = 2083;` |
| [`bindings/javascript/picker.js`](bindings/javascript/picker.js) | `const CONFIRMED_YEAR = 2083;` |
| [`docs/accuracy.md`](docs/accuracy.md) | `the calendar is published up to **BS 2083**` |

On GitHub, open <https://github.dev/4mritGiri/npdatetime>, change the three files and commit them to a new branch. Then open a
pull request, and write in it where the calendar was published.

In `docs/accuracy.md`, also remove or renew the sentence after it, about when the next calendar is expected.

The checks of the pull request fail when one of the three was forgotten or differs. On your own computer, `cargo test` runs the
same check.

### 3. Release a new version

This part is for the maintainer: see [RELEASE.md](RELEASE.md). The release also builds the WASM library and the files of the Django
package, so do not change those by hand.

### When a month is different

The months are in two places, which must agree:

1. **`data/calendar_bs.csv`**: correct the numbers in the row of the year.
2. **`BUILT_IN_MONTHS` in `bindings/javascript/picker.js`**: each year is a group of twelve digits, one for each month:
   `9` is 29 days, `0` is 30, `1` is 31 and `2` is 32. The row of 2084 above is `112110009000`. Each line has eight years and the
   first one is 1975, so 2084 is the 6th group on the 14th line.

**Add up the twelve months before and after.** If the year has become longer or shorter, every later date moves by a day. The next year
then usually makes up for it. Do not guess: [open an issue](https://github.com/4mritGiri/npdatetime/issues) with a photo or a link of the
published calendar.

### Let an AI assistant do it

Give this to an assistant that can change the files of this repository, with the published calendar or a link to it:

```text
In the npdatetime repository, follow "The yearly calendar update" in CONTRIBUTING.md for BS year 2084.

- First find proof that the Nepal Panchanga Nirnayak Bikas Samiti has approved and published the calendar of that year. Other
  websites, apps and libraries can show expected months, so they are no proof. Without proof, change nothing and tell me.
- Compare all twelve months with the row in data/calendar_bs.csv, and show me both.
- If they are the same, change only the year in the three places of step 2.
- If a month differs, follow "When a month is different". If the total of the year changes, stop and ask me.
- Do not edit generated files: picker.min.js and the pkg folder of Django are made by the release.
- Run cargo test, and npm test in bindings/javascript if Node is there. Show me the result, the sources and the diff.
- Do not release a version.
```

## 📄 License

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).
