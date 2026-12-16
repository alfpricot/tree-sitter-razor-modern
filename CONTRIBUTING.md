# Contributing to tree-sitter-razor-modern

A tree-sitter grammar for ASP.NET Core Razor markup, written in JavaScript (`grammar.js`) with a C parser generated from it and Rust, Node, Python, and Go bindings.

## Before you start

1. Branch from **`dev`**. `main` is the production branch: a promotion pull request from `dev` lands on it, and the gala release workflow then cuts the release and fast-forwards `dev` to the release commit.
2. Read [ARCHITECTURE.md](ARCHITECTURE.md) for how the repository is laid out and [docs/SYNTAX.md](docs/SYNTAX.md) for the Razor constructs the grammar covers.

## Local setup

```sh
npm ci --ignore-scripts
npm rebuild tree-sitter-cli
npx --no-install tree-sitter generate
cargo build
```

You need Node.js 26 (`.nvmrc`; the package itself requires 24 or later) and Rust 1.90 or newer. The crate builds with 1.85, its declared `rust-version`, but `cargo test` and `cargo clippy --all-targets` also build the `tree-sitter` dev-dependency, which needs 1.90.

`--ignore-scripts` installs the development dependencies without running the package's own `node-gyp-build` install script, which needs a C toolchain. It also skips the tree-sitter CLI's binary download, which `npm rebuild tree-sitter-cli` fetches. The exact CLI version is declared in `package.json` and resolved by `package-lock.json`, which CI uses too.

`grammar.js` imports `tree-sitter-c-sharp` from `node_modules`, so install first, then generate. The generated parser (`src/parser.c`, `src/grammar.json`, and `src/node-types.json`) is committed: regenerate it and commit the diff after every `grammar.js` change. On Windows without MSVC, set `CC` and `CXX` to an installed GCC-compatible toolchain.

## Validation before a pull request

```sh
npx --no-install tree-sitter generate
node test/generate-node-kinds.mjs
npm run lint
npm run format:check
node --test tools/*.test.mjs
node tools/scanner-drift.mjs
npx --no-install tree-sitter test
TREE_SITTER="npx --no-install tree-sitter" bash test/check-examples.sh
cargo fmt --all --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo test --workspace
npm ci
npm test
go test ./bindings/go
python3 -m venv .venv && . .venv/bin/activate
pip install . pytest "tree-sitter~=0.25"
pytest bindings/python/tests
```

The `Verify` workflow runs these steps. It also scans for secrets, lints the workflows, checks the pull request title, and runs the version and package-contents checks from the shared actions in [alfpricot/tree-sitter-tools](https://github.com/alfpricot/tree-sitter-tools). After the first two commands, `git diff` should show no change to the generated parser or to `test/node-kinds.txt`; CI fails when either is out of date. `npm run lint` also type-checks `tools/` and `bindings/node/` with `tsc`. `npm test` needs a full `npm ci` so the native addon is built. The Go test needs Go 1.26 or later and cgo, and the Python tests run in a virtual environment as shown. You only need Go and Python when you touch those bindings or the parser.

CI also compiles `src/scanner.c` with `-Wall -Wextra -Wpedantic -Werror`. When the scanner or `verify.yml` changes, it fuzzes the parser with `npx --no-install tree-sitter fuzz --iterations 100`; the command exits 0 even when a case fails, so read its output for `failed fuzzing`. When a path the crate builds from changes, CI also builds the crate with Rust 1.85, its declared `rust-version`. There is no scheduled fuzz run, so after a larger scanner or grammar change run a longer one locally, such as `npx --no-install tree-sitter fuzz --iterations 1000 --edits 3`. The seed it prints at the top reproduces a failure when set as `TREE_SITTER_SEED`.

- `src/scanner.c` is a copy of the `tree-sitter-c-sharp` scanner with the Razor tokens appended, and its `// Upstream:` header names the version it was copied from. When a bump of `tree-sitter-c-sharp` makes `node tools/scanner-drift.mjs` fail, diff `node_modules/tree-sitter-c-sharp/src/scanner.c` against `src/scanner.c`, carry any upstream change into the copy (keeping the upstream token order as a prefix), and update the header. Dependabot opens that bump as its own pull request.
- `test/corpus/` holds tree assertions for each Razor construct, and `test/highlight/` holds highlight assertions. Add a corpus test for every grammar change.
- `examples/*.cshtml` and `examples/*.razor` hold sanitized pages and sample components that must parse with no `ERROR`, `MISSING`, or zero-width nodes. `test/check-examples.sh` runs the same per-file check as CI; set `TREE_SITTER` to the CLI to use.
- Run `npm run format` to apply formatting. The generated parser under `src/` is excluded.

## Pull requests

- Open pull requests against **`dev`**.
- Use a Conventional Commit title (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, and so on); CI validates it.
- Keep each pull request to one change, and link the issue it resolves in the body.
- Commit regenerated parser files and `test/node-kinds.txt` together with the grammar change that produced them.

## Copied files

Some files are shared with the other `alfpricot/tree-sitter-*` grammar repositories and differ between them only in the grammar name. Each starts with a header naming the reference copy in [`tree-sitter-snowflake`](https://github.com/alfpricot/tree-sitter-snowflake): `.github/dependabot.yml`, `.oxfmtrc.json`, `.oxlintrc.json`, `.rustfmt.toml`. When you fix one of them, carry the same fix to the reference copy and the other grammar repositories, or say in the pull request why it does not apply there.

The workflows in `.github/workflows/`, the binding scaffolding under `bindings/`, `pyproject.toml`, and `setup.py` follow the same layout in every grammar without being identical, so a fix to a part they share is ported the same way. The release, package-content, version, and CI-plan checks are not copied: Verify and Release run them from the shared actions in [`alfpricot/tree-sitter-tools`](https://github.com/alfpricot/tree-sitter-tools), pinned at `@v1`, so a fix to those goes there.

## Releases

Releases are cut by gala from the Conventional Commit history when `dev` is promoted to `main`; do not bump versions or edit `CHANGELOG.md` by hand. The version lives in `Cargo.toml`, `package.json`, `tree-sitter.json`, and `pyproject.toml`, and a release bumps all of them and regenerates the parser in the release commit. Publishing needs this repository setup, which must be in place before the next promotion to `main`:

- Two environments, `release` and `publish`.
- The `RELEASE_DEPLOY_KEY` secret moved into the `release` environment (not at repository level), with a matching write deploy key that is a bypass actor on the `main` and `dev` rulesets and the `v*` tag ruleset. The `Gala release` workflow runs in that environment and passes the key only to the step that runs gala.
- A trusted publisher on crates.io for `tree-sitter-razor-modern` and on npm for `tree-sitter-razor-modern`, each naming this repository, the workflow file `release.yml`, and the environment `publish`. The `Release` workflow exchanges the job's OIDC token for short-lived publish credentials, so the current workflow uses no `CARGO_REGISTRY_TOKEN` or `NPM_TOKEN` secret. Neither secret is set. The `release.yml` of every tag up to v1.1.0 reads both, so add them back before re-running one of those releases. GitHub Packages uses the workflow's own token.
- A pending trusted publisher on PyPI for `tree-sitter-razor-modern`, naming this repository, the workflow `release.yml`, and the environment `publish` (PyPI accepts a pending publisher for a project that does not exist yet), then the repository variable `PUBLISH_PYPI` set to `true`. Until it is `true`, a release still builds the wheels and sdist but publishes nothing to PyPI.
- Go needs no setup: Go reads the module from the repository tags.

`tools/release-policy.mjs` and `tools/package-check.mjs` are kept only for a release re-run of a tag cut before Verify and Release moved to the shared actions; that tag's `release.yml` reads them from `main`. To re-run a publish, dispatch `release.yml` for the tag: `gh workflow run release.yml --ref <tag> -f tag=<tag>`.

## Documentation

| Document | Covers |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Components, build and release flow, and where things live |
| [docs/SYNTAX.md](docs/SYNTAX.md) | Razor constructs the grammar covers |
| [SECURITY.md](SECURITY.md) | Reporting vulnerabilities, scope, and supported versions |
