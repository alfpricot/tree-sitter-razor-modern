# Security policy

## Reporting a vulnerability

Do not open a public issue. Report it privately through [GitHub's private vulnerability reporting](https://github.com/alfpricot/tree-sitter-razor-modern/security/advisories/new), and include what you found, how to reproduce it, and the impact you expect.

## Scope

This policy covers the grammar, the generated parser, the external scanner, and the packages built from them: the `tree-sitter-razor-modern` crate on crates.io, the `tree-sitter-razor-modern` npm package and its `@alfpricot/tree-sitter-razor-modern` copy on GitHub Packages, the WASM build attached to each GitHub Release, and the Python package and Go module from the first release that ships them. Memory-safety bugs in the parser, the scanner, or a binding, and hangs or runaway memory use on untrusted input, are in scope.

Problems in `tree-sitter` itself or in `tree-sitter-c-sharp` belong in those projects.

## Supported versions

Only the latest release receives fixes. A fix ships as a new release cut from `main`.

## Practices

- Keep credentials out of the repository; CI scans the working tree and history for secrets.
- Example pages under `examples/` are sanitized; do not add real customer data.
- Keep dependencies current; Dependabot opens updates weekly.
