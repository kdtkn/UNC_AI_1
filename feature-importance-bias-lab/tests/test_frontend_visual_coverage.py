from pathlib import Path
import unittest
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]

class VisualCoverageTests(unittest.TestCase):
    def select_section(self, at, section):
        next(r for r in at.radio if r.label == "Раздел исследования").set_value(section)
        at.run()
        self.assertFalse(at.exception)
        self.assertFalse(at.error)

    def test_plotly_and_catplot(self):
        at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=180).run()
        self.assertFalse(at.exception)
        self.assertFalse(at.error)
        self.assertEqual(len(at.get("plotly_chart")), 1,
                         "Only the active quality section should render")
        for section, minimum in [
            ("Важность", 6), ("Корреляция", 5), ("Шум", 3),
            ("Ранги", 9), ("Нелинейность", 17),
            ("Тепловые карты", 6), ("Связи признаков", 3),
        ]:
            with self.subTest(section=section):
                self.select_section(at, section)
                self.assertGreaterEqual(len(at.get("plotly_chart")), minimum)
        at.sidebar.multiselect[0].set_value(["N01", "N02", "N03"])
        self.select_section(at, "Шум")
        self.assertEqual(len(at.get("plotly_chart")), 3)
        at.sidebar.multiselect[0].set_value(["U01", "U02", "U03"])
        at.sidebar.radio[0].set_value("Seaborn catplot")
        self.select_section(at, "Нелинейность")
        images = at.get("image") + at.get("imgs")
        self.assertGreaterEqual(len(images), 18, "Nonlinear Catplot section must render its boxplots")
