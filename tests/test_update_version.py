import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

from update_version import format_versions, update_version


class FormatVersionsTests(unittest.TestCase):
    def test_post_release_shorthand_is_formatted_for_each_ecosystem(self):
        self.assertEqual(
            format_versions("0.2.11p0"), ("0.2.11-p0", "0.2.11.post0", "0.2.11-post0")
        )

    def test_post_release_number_is_preserved(self):
        self.assertEqual(
            format_versions("1.2.3p12"), ("1.2.3-p12", "1.2.3.post12", "1.2.3-post12")
        )

    def test_semver_suffix_is_unchanged(self):
        self.assertEqual(
            format_versions("1.2.3-beta.1"),
            ("1.2.3-beta.1", "1.2.3-beta.1", "1.2.3-beta.1"),
        )

    def test_invalid_version_is_rejected(self):
        with self.assertRaises(ValueError):
            format_versions("1.2.3p")

    def test_update_uses_ecosystem_compatible_versions(self):
        with patch("update_version.update_file", return_value=True) as update_file:
            with redirect_stdout(io.StringIO()):
                update_version("0.2.11p0")

        replacements = {
            call.args[3]: call.args[2] for call in update_file.call_args_list
        }
        self.assertEqual(replacements["Cargo.toml"], 'version = "0.2.11-p0"')
        self.assertEqual(
            replacements["Python pyproject.toml"], 'version = "0.2.11.post0"'
        )
        self.assertEqual(
            replacements["JavaScript package.json"], '"version": "0.2.11-p0"'
        )
        self.assertEqual(replacements["Python Cargo.toml"], 'version = "0.2.11-post0"')
        self.assertEqual(
            replacements["Django __init__.py"], '__version__ = "0.2.11.post0"'
        )
        self.assertEqual(
            replacements["Django pyproject.toml dependency"],
            '"npdatetime>=0.2.11.post0"',
        )
        self.assertEqual(
            replacements["Django setup.py dependency"], '"npdatetime>=0.2.11.post0"'
        )

    def test_django_version_patterns_match_real_files(self):
        """setup.py / __init__.py use double quotes; the patterns must still match."""
        import tempfile
        from pathlib import Path

        from update_version import update_file

        with tempfile.TemporaryDirectory() as tmp:
            setup = Path(tmp, "setup.py")
            setup.write_text('setup(\n    name="x",\n    version="0.2.11-beta",\n)\n')
            init = Path(tmp, "__init__.py")
            init.write_text('__version__ = "0.2.4"\n')
            with redirect_stdout(io.StringIO()):
                self.assertTrue(
                    update_file(
                        setup,
                        r"""^(\s*)version=["'].*["']""",
                        r'\g<1>version="0.2.11.post0"',
                        "setup",
                    )
                )
                self.assertTrue(
                    update_file(
                        init,
                        r"""^__version__ = ["'].*["']""",
                        '__version__ = "0.2.11.post0"',
                        "init",
                    )
                )
            self.assertIn('    version="0.2.11.post0",', setup.read_text())
            self.assertEqual(init.read_text(), '__version__ = "0.2.11.post0"\n')

    def test_every_place_that_names_the_version_is_found(self):
        """A pattern that no longer matches would leave an old version behind in silence."""
        import re

        with patch("update_version.update_file", return_value=True) as update_file:
            with redirect_stdout(io.StringIO()):
                update_version("9.8.7")
        for path, pattern, _, name in (
            call.args for call in update_file.call_args_list
        ):
            if "CHANGELOG" not in name:  # has "Unreleased" only between releases
                with self.subTest(name):
                    self.assertRegex(
                        path.read_text(encoding="utf-8"),
                        re.compile(pattern, re.MULTILINE),
                    )


if __name__ == "__main__":
    unittest.main()
