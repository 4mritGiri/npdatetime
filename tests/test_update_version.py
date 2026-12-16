import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

from update_version import format_versions, update_version


class FormatVersionsTests(unittest.TestCase):
    def test_post_release_shorthand_is_formatted_for_each_ecosystem(self):
        self.assertEqual(format_versions("0.2.11p0"), ("0.2.11-p0", "0.2.11.post0"))

    def test_post_release_number_is_preserved(self):
        self.assertEqual(format_versions("1.2.3p12"), ("1.2.3-p12", "1.2.3.post12"))

    def test_semver_suffix_is_unchanged(self):
        self.assertEqual(format_versions("1.2.3-beta.1"), ("1.2.3-beta.1", "1.2.3-beta.1"))

    def test_invalid_version_is_rejected(self):
        with self.assertRaises(ValueError):
            format_versions("1.2.3p")

    def test_update_uses_ecosystem_compatible_versions(self):
        with patch("update_version.update_file", return_value=True) as update_file:
            with redirect_stdout(io.StringIO()):
                update_version("0.2.11p0")

        replacements = {
            call.args[3]: call.args[2]
            for call in update_file.call_args_list
        }
        self.assertEqual(replacements["Cargo.toml"], 'version = "0.2.11-p0"')
        self.assertEqual(replacements["Python pyproject.toml"], 'version = "0.2.11.post0"')
        self.assertEqual(replacements["JavaScript package.json"], '"version": "0.2.11-p0"')
        self.assertEqual(replacements["Django setup.py"], "version='0.2.11.post0'")


if __name__ == "__main__":
    unittest.main()