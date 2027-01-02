#!/usr/bin/env python3
"""
Script to update version across all packages in the npdatetime project.

Usage:
    python update_version.py <version>
    python update_version.py 0.2.0
    python update_version.py 0.2.11p0
"""

import io
import re
import sys
from pathlib import Path

VERSION_PATTERN = re.compile(
    r"^(?P<base>\d+\.\d+\.\d+)(?:p(?P<post>\d+)|-(?P<suffix>[a-zA-Z0-9.]+))?$"
)

# A version in an address such as cdn.jsdelivr.net/npm/@4mritgiri/npdatetime@1.2.3/picker.js
CDN_VERSION = r"@4mritgiri/npdatetime@\d[\w.-]*"

# Force UTF-8 encoding for stdout to avoid issues on Windows CI
if sys.stdout.encoding != "utf-8":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")


def format_versions(version: str) -> tuple[str, str, str]:
    """Return (SemVer, PEP 440, maturin Cargo) versions for a release version.

    ``X.Y.ZpN`` is a post-release. SemVer has no post-release concept, so
    crates.io/npm get ``X.Y.Z-pN`` while PyPI gets ``X.Y.Z.postN``. Crates
    built by maturin must carry a Cargo version maturin can convert to
    PEP 440, so they get ``X.Y.Z-postN`` (maturin rejects ``-pN``).
    """
    match = VERSION_PATTERN.fullmatch(version)
    if not match:
        raise ValueError(f"Invalid version format: {version}")

    post = match.group("post")
    if post is not None:
        base = match.group("base")
        return f"{base}-p{post}", f"{base}.post{post}", f"{base}-post{post}"

    return version, version, version


def update_file(file_path: Path, pattern: str, replacement: str, description: str):
    """Update version in a single file."""
    if not file_path.exists():
        print(f"   ⚠ Warning: {file_path} not found, skipping")
        return False

    content = file_path.read_text(encoding="utf-8")
    new_content = re.sub(pattern, replacement, content, flags=re.MULTILINE)

    if content != new_content:
        file_path.write_text(new_content, encoding="utf-8")
        print(f"   ✓ Updated {description}")
        return True
    else:
        print(f"   ℹ No changes needed in {description}")
        return False


def update_version(version: str):
    """Update version across all package files."""
    semver_version, python_version, maturin_version = format_versions(version)
    print(f"📦 Updating version to {version} across all packages...\n")

    root = Path(__file__).parent

    updates = [
        # Rust crate
        (
            root / "Cargo.toml",
            r'^version = ".*"',
            f'version = "{semver_version}"',
            "Cargo.toml",
        ),
        # Python bindings
        (
            root / "bindings/python/Cargo.toml",
            r'^version = ".*"',
            f'version = "{maturin_version}"',
            "Python Cargo.toml",
        ),
        (
            root / "bindings/python/pyproject.toml",
            r'version = ".*"',
            f'version = "{python_version}"',
            "Python pyproject.toml",
        ),
        # JavaScript/WASM
        (
            root / "bindings/javascript/Cargo.toml",
            r'^version = ".*"',
            f'version = "{semver_version}"',
            "JavaScript/WASM Cargo.toml",
        ),
        (
            root / "bindings/javascript/package.json",
            r'"version": ".*"',
            f'"version": "{semver_version}"',
            "JavaScript package.json",
        ),
        # Django package
        (
            root / "bindings/django/setup.py",
            r"""^(\s*)version=["'].*["']""",
            rf'\g<1>version="{python_version}"',
            "Django setup.py",
        ),
        (
            root / "bindings/django/pyproject.toml",
            r'version = ".*"',
            f'version = "{python_version}"',
            "Django pyproject.toml",
        ),
        # The picker and the server must share one calendar table, so they are released together.
        (
            root / "bindings/django/setup.py",
            r'"npdatetime>=.*"',
            f'"npdatetime>={python_version}"',
            "Django setup.py dependency",
        ),
        (
            root / "bindings/django/pyproject.toml",
            r'"npdatetime>=.*"',
            f'"npdatetime>={python_version}"',
            "Django pyproject.toml dependency",
        ),
        (
            root / "bindings/django/npdt/__init__.py",
            r"""^__version__ = ["'].*["']""",
            f'__version__ = "{python_version}"',
            "Django __init__.py",
        ),
        # PHP extension
        (
            root / "bindings/php/Cargo.toml",
            r'^version = ".*"',
            f'version = "{semver_version}"',
            "PHP Cargo.toml",
        ),
        # The C library, and Java, .NET and Dart. Go takes its version from the tag.
        (
            root / "bindings/c/Cargo.toml",
            r'^version = ".*"',
            f'version = "{semver_version}"',
            "C Cargo.toml",
        ),
        (
            root / "bindings/java/pom.xml",
            r"<version>.*</version><!-- npdatetime -->",
            f"<version>{semver_version}</version><!-- npdatetime -->",
            "Java pom.xml",
        ),
        (
            root / "bindings/csharp/src/Npdatetime.csproj",
            r"<Version>.*</Version>",
            f"<Version>{semver_version}</Version>",
            ".NET Npdatetime.csproj",
        ),
        (
            root / "bindings/dart/pubspec.yaml",
            r"^version: .*",
            f"version: {semver_version}",
            "Dart pubspec.yaml",
        ),
        (
            root / "docs/java.md",
            r"<version>.*</version>",
            f"<version>{semver_version}</version>",
            "docs/java.md",
        ),
        (
            root / "docs/java.md",
            r"npdatetime:\d[\w.-]*",
            f"npdatetime:{semver_version}",
            "docs/java.md Gradle",
        ),
        # The WASM package kept in the repository, and the lock file of the Python bindings
        (
            root / "bindings/django/npdt/static/npdt/js/pkg/package.json",
            r'"version": ".*"',
            f'"version": "{semver_version}"',
            "Django WASM package.json",
        ),
        (
            root / "bindings/python/uv.lock",
            r'(name = "npdatetime"\nversion = )".*"',
            rf'\g<1>"{python_version}"',
            "Python uv.lock",
        ),
        # Documentation and website. The website itself reads package.json.
        (
            root / "README.md",
            r'^npdatetime = ".*"',
            f'npdatetime = "{semver_version}"',
            "README.md",
        ),
        (
            root / "bindings/django/README.md",
            r"^- npdatetime >= .*",
            f"- npdatetime >= {python_version}",
            "Django README.md",
        ),
        (
            root / "bindings/javascript/README.md",
            r"badge/version-.*?-green",
            f"badge/version-{semver_version.replace('-', '--')}-green",
            "JavaScript README.md badge",
        ),
        (
            root / "bindings/javascript/README.md",
            CDN_VERSION,
            f"@4mritgiri/npdatetime@{semver_version}",
            "JavaScript README.md CDN",
        ),
        (
            root / "docs/picker.md",
            CDN_VERSION,
            f"@4mritgiri/npdatetime@{semver_version}",
            "docs/picker.md",
        ),
        # What was not released yet belongs to this version.
        (root / "CHANGELOG.md", r"^## Unreleased$", f"## {version}", "CHANGELOG.md"),
        (
            root / "bindings/django/CHANGELOG.md",
            r"^## Unreleased$",
            f"## {version}",
            "Django CHANGELOG.md",
        ),
    ]

    success_count = 0
    for file_path, pattern, replacement, desc in updates:
        if update_file(file_path, pattern, replacement, desc):
            success_count += 1

    print(f"\n✅ Version updated to {version} in {success_count} file(s)!")
    print("\nNext steps:")
    print("1. Read the CHANGELOG.md files: 'Unreleased' has become this version")
    print("2. Run: cd bindings/django && python3 build_assets.py")
    print("3. Test all packages")
    print(f"4. Commit: git add . && git commit -m 'chore: bump version to {version}'")
    print(f"5. Tag: git tag v{version}")
    print("6. Push: git push && git push --tags")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python update_version.py <version>")
        print("Example: python update_version.py 0.2.0")
        sys.exit(1)

    version = sys.argv[1]

    try:
        update_version(version)
    except ValueError:
        print(f"Error: Invalid version format: {version}")
        print(
            "Expected format: X.Y.Z, X.Y.Z-suffix, or X.Y.ZpN "
            "(e.g., 1.0.0, 1.0.0-beta.1, or 1.0.0p0)"
        )
        sys.exit(1)
