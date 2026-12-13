from pathlib import Path
import unittest
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]

class VisualCoverageTests(unittest.TestCase):
    def test_plotly_and_catplot(self):
        at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=180).run()
        self.assertFalse(at.exception)
        self.assertFalse(at.error)
        self.assertGreater(len(at.get("plotly_chart")), 10)
        at.sidebar.multiselect[0].set_value(["N01", "N02", "N03"]).run()
        self.assertFalse(at.exception)
        self.assertGreater(len(at.get("plotly_chart")), 3)
        at.sidebar.multiselect[0].set_value(["U01", "U02", "U03"])
        at.sidebar.radio[0].set_value("Seaborn catplot")
        at.run()
        self.assertFalse(at.exception)
        self.assertFalse(at.error)
        images = at.get("image") + at.get("imgs")
        self.assertGreater(len(images), 0, "Catplot must emit image elements")
