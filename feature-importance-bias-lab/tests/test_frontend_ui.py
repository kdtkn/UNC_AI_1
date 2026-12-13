from pathlib import Path
import unittest
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]

class DashboardTests(unittest.TestCase):
    def test_filters(self):
        at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=120).run()
        self.assertFalse(at.exception)
        at.sidebar.multiselect[0].set_value(["U01"])
        at.sidebar.multiselect[1].set_value([1])
        at.sidebar.multiselect[2].set_value(["PI"])
        at.run()
        self.assertFalse(at.exception)
        self.assertTrue(any("Выбрано запусков: 1." in c.value for c in at.caption))
        self.assertFalse(at.error)
        at.sidebar.multiselect[0].set_value([]).run()
        self.assertFalse(at.exception)
        self.assertTrue(at.warning)
