#!/bin/sh
# One format for the code, whatever the editor:
#   ./format.sh                   formats the code
#   ./format.sh --check           changes nothing, and fails if something is not formatted
#   ./format.sh --check rust js   only these: rust, python, js
# make format, the git hooks and CI all use this script. The rules are in
# ruff.toml, .prettierrc.json, .prettierignore and eslint.config.mjs (the blank lines between JavaScript statements).

# Another version can format a little differently, so everybody uses the same one. Those for JavaScript are in package.json.
RUFF=0.16.1

cd "$(dirname "$0")" || exit 1
check=
[ "$1" = --check ] && check=1 && shift
[ $# -gt 0 ] || set -- rust python js
failed=0
output=$(mktemp)
trap 'rm -f "$output"' EXIT

# Without the tool the code is not checked. That is fine on a computer, as CI checks it again.
missing() {
    echo "format: $1, so the $2 code was skipped" >&2
    [ -z "$CI" ] || failed=1
}

unformatted() {
    echo "format: this $1 code is not formatted:" >&2
    sort -u "$output" | sed 's/^/  /' >&2
    failed=1
}

rust() {
    cargo fmt --version >/dev/null 2>&1 || { missing "cargo fmt not found" Rust; return; }
    # The bindings are crates of their own, some with an older edition
    for crate in Cargo.toml bindings/*/Cargo.toml; do
        if [ -z "$check" ]; then
            cargo fmt --manifest-path "$crate" || failed=1
        elif ! cargo fmt --manifest-path "$crate" -- --check -l >>"$output" 2>&1; then
            bad=1
        fi
    done
    [ -z "$bad" ] && return
    sed "s|^$(pwd -P)/||" "$output" >"$output.short" && mv "$output.short" "$output"
    unformatted Rust
}

python() {
    if [ "$(ruff --version 2>/dev/null)" = "ruff $RUFF" ]; then
        ruff=ruff
    elif command -v uvx >/dev/null 2>&1; then
        ruff="uvx --quiet ruff@$RUFF"
    else
        missing "uv or ruff $RUFF not found" Python
        return
    fi
    if [ -z "$check" ]; then
        $ruff format --quiet . || failed=1
    elif ! $ruff format --no-cache --check --output-format concise . >"$output" 2>&1; then
        # Only the names: path:line:column: unformatted: ..., and a last line with the count
        sed -e 's/:[0-9]*:[0-9]*: unformatted.*//' -e '/files\{0,1\} would be reformatted/d' "$output" >"$output.short"
        mv "$output.short" "$output"
        unformatted Python
    fi
}

js() {
    command -v npm >/dev/null 2>&1 || { missing "npm not found" JavaScript; return; }
    # The first time, and when a version has changed. The hooks check a copy, with a link to the tools.
    if [ ! -L node_modules ] && [ -z "$(find node_modules/.package-lock.json -newer package-lock.json 2>/dev/null)" ]; then
        npm ci --ignore-scripts --no-audit --no-fund --loglevel=error >&2 && touch node_modules/.package-lock.json
    fi
    bin=node_modules/.bin
    [ -x $bin/eslint ] && [ -x $bin/prettier ] || { missing "ESLint and Prettier are not installed (make format does it)" JavaScript; return; }

    if [ -z "$check" ]; then
        $bin/eslint --fix . && $bin/prettier --log-level warn --write "**/*.{js,mjs}" || failed=1
        return
    fi
    $bin/prettier --list-different "**/*.{js,mjs}" >"$output" 2>&1 || bad_js=1
    if ! $bin/eslint . >"$output.eslint" 2>&1; then
        bad_js=1
        # Only the names, or everything when ESLint itself has a problem
        sed -n "s|^$(pwd -P)/||p" "$output.eslint" | grep . >>"$output" || cat "$output.eslint" >>"$output"
    fi
    rm -f "$output.eslint"
    [ -z "$bad_js" ] || unformatted JavaScript
}

for language in "$@"; do
    case $language in
        rust | python | js) : >"$output"; "$language" ;;
        *) echo "format: unknown language $language" >&2; exit 2 ;;
    esac
done

[ $failed -eq 0 ] && exit 0
[ -n "$check" ] && echo "Run: make format" >&2
exit 1
