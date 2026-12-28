import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("collector", Path(__file__).parents[1] / "collect-references.py")
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)

def cell(text):
    return {"value": text}

class CollectorTests(unittest.TestCase):
    def test_checkpoint_resume_and_chinese_image_metadata(self):
        queries = []
        def request(query):
            queries.append(query)
            if "SELECT DISTINCT" in query:
                if 'http://www.wikidata.org/entity/Q1"' in query:
                    return []
                return [{"item": cell("http://www.wikidata.org/entity/Q1")}]
            return [{"item": cell("http://www.wikidata.org/entity/Q1"),
                     "zh": cell("中文测试作品"), "en": cell("Test work"),
                     "image": cell("http://commons.wikimedia.org/wiki/Special:FilePath/Test.png"),
                     "lang": cell("http://www.wikidata.org/entity/Q7850")}]
        with tempfile.TemporaryDirectory() as directory, patch.object(collector, "request", request), patch.object(collector.time, "sleep"):
            root = Path(directory)
            state = collector.collect("screen", 10000, root, "zh", True)
            self.assertTrue(state["finished"])
            self.assertEqual(len(state["ids"]), 1)
            rows = collector.json.loads(next(file for file in root.glob("*.json") if not file.name.endswith("-state.json")).read_text())
            self.assertEqual(rows[0]["language"], "中文")
            self.assertEqual(rows[0]["generationStatus"], "needs_reference")
            self.assertEqual(rows[0]["imageStatus"], "linked_work_image_unverified")
            count = len(queries)
            collector.collect("screen", 10000, root, "zh", True)
            self.assertEqual(len(queries), count)
            self.assertIn("wdt:P18", queries[0])
            self.assertIn("wd:Q7850", queries[0])

    def test_failed_detail_does_not_advance_checkpoint(self):
        calls = 0
        def request(query):
            nonlocal calls
            calls += 1
            if calls == 1:
                return [{"item": cell("http://www.wikidata.org/entity/Q2")}]
            raise RuntimeError("network interrupted")
        with tempfile.TemporaryDirectory() as directory, patch.object(collector, "request", request):
            with self.assertRaises(RuntimeError):
                collector.collect("album", 10000, Path(directory))
            self.assertFalse(list(Path(directory).glob("*-state.json")))

if __name__ == "__main__":
    unittest.main()
