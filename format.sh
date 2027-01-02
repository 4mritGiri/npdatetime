#!/bin/sh
# One format for the code, whatever the editor:
#   ./format.sh                   formats the code
#   ./format.sh --check           changes nothing, and fails if something is not formatted
#   ./format.sh --check rust js   only these: rust, python, js
# make format, the git hooks and CI all use this script. The rules are in ruff.toml, .prettierrc.json and .prettierignore.

# Another version can format a little differently, so everybody uses the same one
RUFF=0.16.1
PRETTIER=3.10.3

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
    command -v npx >/dev/null 2>&1 || { missing "npx not found" JavaScript; return; }
    if [ -z "$check" ]; then
        npx --yes "prettier@$PRETTIER" --log-level warn --write "**/*.{js,mjs}" || failed=1
    elif ! npx --yes "prettier@$PRETTIER" --list-different "**/*.{js,mjs}" >"$output" 2>&1; then
        unformatted JavaScript
    fi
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
