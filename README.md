# tree-sitter-razor-modern

[![Verify](https://github.com/alfpricot/tree-sitter-razor-modern/actions/workflows/verify.yml/badge.svg?branch=dev)](https://github.com/alfpricot/tree-sitter-razor-modern/actions/workflows/verify.yml)
[![crates.io](https://img.shields.io/crates/v/tree-sitter-razor-modern.svg)](https://crates.io/crates/tree-sitter-razor-modern)
[![npm](https://img.shields.io/npm/v/tree-sitter-razor-modern.svg)](https://www.npmjs.com/package/tree-sitter-razor-modern)
[![PyPI](https://img.shields.io/pypi/v/tree-sitter-razor-modern.svg)](https://pypi.org/project/tree-sitter-razor-modern/)

A [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for ASP.NET Core Razor markup (`.cshtml` and `.razor`), with Rust, Node, Python, and Go bindings. It is a maintained fork of [`tris203/tree-sitter-razor`](https://github.com/tris203/tree-sitter-razor), licensed under MIT. Embedded C# is parsed by the C# grammar's own rules, so node kinds inside code blocks match `tree-sitter-c-sharp`.

## Installation

Rust:

```sh
cargo add tree-sitter tree-sitter-razor-modern
```

Node:

```sh
npm install tree-sitter-razor-modern
```

A GitHub Packages copy of the npm package is also published as `@alfpricot/tree-sitter-razor-modern`. Prebuilt native addons ship for 64-bit Linux and Windows, so an install on those platforms needs no C toolchain. Other platforms compile the committed parser from source.

Python:

```sh
pip install tree-sitter-razor-modern
```

No release includes the Python binding yet. It ships from the next release, and reaches PyPI once PyPI publishing is turned on for the repository; until then, install from a checkout with `pip install .`. Install it with the `core` extra (`pip install "tree-sitter-razor-modern[core]"`) to also pull in `tree-sitter~=0.25`.

Go:

```sh
go get github.com/alfpricot/tree-sitter-razor-modern@latest
```

Go reads modules straight from the repository tags, and no release tag contains `go.mod` yet, so this works from the next release on. The package lives in `bindings/go`.

### Requirements

- Node.js 24 or later for the npm package (`engines` in `package.json`), and Node.js 26 for building and testing from a checkout (`.nvmrc`).
- Rust 1.85 or newer (`rust-version` in `Cargo.toml`).
- Python 3.11 or newer for the Python binding.
- Go 1.26 or newer and cgo for the Go binding.
- A C compiler, unless the npm install picks up a prebuilt addon. The Rust build script, `node-gyp`, the Python build, and cgo all compile `src/parser.c`.

## Usage

Rust:

```rust
let mut parser = tree_sitter::Parser::new();
parser
    .set_language(&tree_sitter_razor_modern::LANGUAGE.into())
    .expect("Error loading the Razor grammar");
let tree = parser.parse("<p>@DateTime.Now</p>", None).unwrap();
```

Node:

```js
import Parser from 'tree-sitter';
import Language from 'tree-sitter-razor-modern';

const parser = new Parser();
parser.setLanguage(Language);
const tree = parser.parse('<p>@DateTime.Now</p>');
```

Python:

```python
import tree_sitter_razor_modern as grammar
from tree_sitter import Language, Parser

parser = Parser(Language(grammar.language()))
tree = parser.parse(b"<p>@DateTime.Now</p>")
```

Go:

```go
import (
	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_razor "github.com/alfpricot/tree-sitter-razor-modern/bindings/go"
)

parser := tree_sitter.NewParser()
defer parser.Close()
parser.SetLanguage(tree_sitter.NewLanguage(tree_sitter_razor.Language()))
tree := parser.Parse([]byte("<p>@DateTime.Now</p>"), nil)
```

The Rust crate also exports `NODE_TYPES`, `HIGHLIGHTS_QUERY`, and `INJECTIONS_QUERY`. The Node package exports `nodeTypeInfo` and the same two query strings, and the Python module exports `HIGHLIGHTS_QUERY` and `INJECTIONS_QUERY` as attributes. [docs/SYNTAX.md](docs/SYNTAX.md) lists the Razor constructs the grammar covers, and [ARCHITECTURE.md](ARCHITECTURE.md) describes how the repository is laid out.

## C# node types

The C# rules come from `tree-sitter-c-sharp` 0.24.0. If you are upgrading from a release built on 0.23, these are the changes your queries may care about:

- C# 14 extension blocks parse as `extension_declaration`, holding a `receiver_parameter` and an `extension_body`.
- `..` inside a list pattern is a `slice_pattern`.
- `preproc_if`, `preproc_elif`, and `preproc_else` have a `body` field, used when the conditional supplies the block or arrow body of a member.
- Compound assignment operators such as `operator +=` can be declared, and a null-conditional access such as `a?[0]` can be assigned to.
- Untyped lambda parameters can take modifiers, as in `(ref x, out y) => 1`. Such a list has no `parameter_list` node: the `parameters` field of `lambda_expression` repeats over the modifiers, parameters, and punctuation.

No node type was removed or renamed.

## How to contribute

Branch from `dev` and open pull requests against it. After any change to `grammar.js`, regenerate the parser and commit the result, then run the corpus tests and the checks CI runs. [CONTRIBUTING.md](CONTRIBUTING.md) has the exact commands.

## License

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
