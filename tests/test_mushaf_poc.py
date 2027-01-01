import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]


def load_script(name: str, filename: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / filename)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


extractor = load_script("mushaf_extractor", "extract-mushaf-page.py")
validator = load_script("mushaf_validator", "validate-mushaf-poc.py")


class MushafPocTests(unittest.TestCase):
    def test_font_without_space_extracts_and_validates_without_relaxing_cmap_checks(self):
        page_number = 565
        font_path = ROOT / "assets/quran/mushaf-poc/fonts/p565.ttf"
        cmap, _ = validator.font_character_map(font_path)
        self.assertNotIn(0x20, cmap)

        with tempfile.TemporaryDirectory(dir=ROOT, prefix="mushaf-poc-test-") as temp:
            base = Path(temp)
            (base / "fonts").mkdir()
            shutil.copyfile(font_path, base / "fonts/p565.ttf")
            source_glyphs = extractor.read_source_glyphs()

            with patch.object(extractor, "BASE", base), patch.object(
                validator, "BASE", base
            ):
                extractor.extract_page(page_number, source_glyphs)
                validator.validate_page(page_number, source_glyphs)

                metrics_path = base / "font-metrics-p565.json"
                metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
                self.assertEqual(metrics["unitsPerEm"], 2048)
                self.assertEqual(metrics["spaceAdvance"], 2048 // 25)
                self.assertNotIn("0020", metrics["advances"])

                used_codepoints = {
                    ord(char)
                    for line in json.loads(
                        (base / "page-565.json").read_text(encoding="utf-8")
                    )["lines"]
                    for glyph in line["glyphs"]
                    for char in glyph["text"]
                }
                metrics["advances"].pop(f"{min(used_codepoints):04X}")
                metrics_path.write_text(json.dumps(metrics), encoding="utf-8")
                with self.assertRaisesRegex(
                    SystemExit, "advance keys do not exactly match page codepoints"
                ):
                    validator.validate_page(page_number, source_glyphs)


if __name__ == "__main__":
    unittest.main()
